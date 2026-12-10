import "./song-picker.js";
import { aimAt, putt } from "./putting.js";

const $ = selector => document.querySelector(selector);
// Older public links opened the card on Home. Only forward public IDs.
const incoming = new URLSearchParams(location.search);
if (location.hash === "#postcard" && /^frame-\d+$/.test(incoming.get("print"))) {
  const editor = new URL("./archive.html", location.href);
  editor.searchParams.set("postcard", incoming.get("print"));
  if (incoming.has("song")) editor.searchParams.set("song", incoming.get("song"));
  editor.hash = "postcard";
  location.replace(editor);
}
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
if (!reduceMotion.matches && "IntersectionObserver" in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("waiting");
      reveal.unobserve(entry.target);
    }
  });
  for (const section of document.querySelectorAll(".directory, .after-hours")) {
    if (section.getBoundingClientRect().top < innerHeight) continue;
    section.classList.add("waiting");
    section.addEventListener("focusin", () => section.classList.remove("waiting"), { once: true });
    reveal.observe(section);
  }
}
const cover = $(".exposures");
const art = $(".exposure-art");
const caption = $("[data-caption]");
const counter = $("[data-counter]");
const error = $(".cover-error");
const frames = [
  ["66", "Lifeguard tower", "A turquoise lifeguard tower on an empty beach beside breaking waves", 30],
  ["24", "Mountain lake", "A small boat crossing a deep blue mountain lake", 80],
  ["15", "Hong Kong harbour", "A red-sailed boat crossing Hong Kong harbour", 50],
  ["05", "Los Angeles", "Downtown Los Angeles under a pink and blue sky", 50],
  ["49", "wave to earth, live", "Confetti above the stage and audience at a wave to earth concert", 35],
  ["09", "Moonlit shoreline", "Long-exposure figures standing along a moonlit shoreline", 50],
];
let current = 0;
let requested = 0;
let revision = 0;
let transition;
let captionTransition;
const strip = $(".cover-strip");
const choices = frames.map(([id, title], index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.cover = id;
  button.setAttribute("aria-label", title);
  const preview = new Image(60, 40);
  preview.src = "./assets/photos/small/frame-" + id + ".webp";
  preview.alt = "";
  preview.draggable = false;
  button.append(preview);
  button.addEventListener("click", () => showFrame(index, Math.sign(index - current)));
  strip.append(button);
  return button;
});
function markCover() {
  choices.forEach((button, index) => {
    button.setAttribute("aria-pressed", String(index === current));
    button.tabIndex = index === current ? 0 : -1;
    const distance = (index - current + frames.length) % frames.length;
    if (distance === 1) button.dataset.step = "1";
    else if (distance === frames.length - 1) button.dataset.step = "-1";
    else delete button.dataset.step;
  });
}
markCover();
strip.hidden = false;
function writeCoverLink() {
  const link = new URL(location.href);
  if (current === 0) link.searchParams.delete("cover");
  else link.searchParams.set("cover", frames[current][0]);
  if (link.href !== location.href) history.replaceState(history.state, "", link);
}
function restoreCover() {
  const key = new URLSearchParams(location.search).get("cover");
  const index = frames.findIndex(([id]) => id === key);
  if (index < 0 && key !== null) writeCoverLink();
  if (requested !== Math.max(index, 0)) showFrame(Math.max(index, 0));
}
function advance(direction) {
  showFrame((requested + direction + frames.length) % frames.length, direction);
}
async function showFrame(index, direction = 0) {
  requested = index;
  const request = ++revision;
  const [id, title, alt, x] = frames[index];
  error.textContent = "";
  if (index === current) {
    writeCoverLink();
    return;
  }
  const next = id === "49" ? new Image(1280, 853) : new Image(1800, 1200);
  next.className = "developed";
  next.alt = alt;
  next.style.objectPosition = x + "% 50%";
  next.src = "./assets/photos/frame-" + id + ".webp";
  try {
    await next.decode();
  } catch {
    if (revision === request) {
      error.textContent = "Photo unavailable. Try another frame.";
      writeCoverLink();
    }
    return;
  }
  if (revision !== request) return;
  transition?.finish();
  captionTransition?.finish();
  const previous = art.lastElementChild;
  previous.setAttribute("aria-hidden", "true");
  art.dataset.frame = id;
  art.append(next);
  current = index;
  markCover();
  counter.textContent = String(index + 1).padStart(2, "0") + " / " + String(frames.length).padStart(2, "0");
  caption.textContent = title;
  caption.href = "./archive.html#frame-" + id;
  writeCoverLink();
  if (pair.open) pairPhoto();
  if (!direction || reduceMotion.matches || !next.animate) {
    previous.remove();
    transition = null;
    return;
  }
  transition = next.animate([
    { opacity: 0, transform: "scale(1.035) translateX(" + direction * 1.2 + "%)" },
    { opacity: 1, transform: "none" },
  ], { duration: 650, easing: "cubic-bezier(.2,.64,.24,1)" });
  // The new caption comes into view once the new frame dominates the dissolve.
  captionTransition = caption.parentElement.animate([
    { opacity: 0 }, { opacity: 0, offset: .38 }, { opacity: 1 },
  ], { duration: 480 });
  transition.onfinish = () => previous.remove();
}
counter.hidden = false;
caption.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  history.replaceState({ ...history.state, selectedPrint: caption.hash }, "");
});
window.addEventListener("pageshow", () => {
  if (!history.state?.selectedPrint) return;
  caption.focus({ preventScroll: true });
  history.replaceState({ ...history.state, selectedPrint: null }, "");
});
window.addEventListener("popstate", restoreCover);
document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || $("dialog[open], .masthead.expanded")) return;
  if (cover.getBoundingClientRect().bottom < innerHeight / 2) return;
  const inStrip = strip.contains(event.target);
  if (inStrip && (event.key === "Home" || event.key === "End")) {
    event.preventDefault();
    const index = event.key === "Home" ? 0 : choices.length - 1;
    choices[index].focus({ preventScroll: true });
    showFrame(index, Math.sign(index - current));
  } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    advance(event.key === "ArrowRight" ? 1 : -1);
    if (inStrip) choices[requested].focus({ preventScroll: true });
  }
});
let touch;
cover.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest("a, button")) return;
  touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
  cover.setPointerCapture(event.pointerId);
});
cover.addEventListener("pointercancel", () => { touch = null; });
cover.addEventListener("pointerup", event => {
  if (touch?.id !== event.pointerId) return;
  const dx = event.clientX - touch.x;
  const dy = event.clientY - touch.y;
  touch = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(dx < 0 ? 1 : -1);
});

for (const btn of document.querySelectorAll("[data-dismiss]")) {
  const dialog = btn.closest("dialog");
  btn.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

const pair = $("#pairing");
const postcard = $("[data-send-frame]");
let songId;
function updatePostcard() {
  const link = new URL("./archive.html", document.baseURI);
  link.searchParams.set("postcard", "frame-" + pair.dataset.frame);
  if (songId) link.searchParams.set("song", songId);
  link.hash = "postcard";
  postcard.href = link;
}
$("[data-song-picker]").addEventListener("song:draw", event => {
  songId = event.detail.url.split("/").at(-1);
  updatePostcard();
});
function pairPhoto() {
  const [id, title, alt] = frames[current];
  const changed = pair.dataset.frame !== id;
  pair.dataset.frame = id;
  const image = $(".pair-photo img");
  image.src = art.lastElementChild.src;
  image.alt = alt;
  $(".pair-photo figcaption").textContent = title;
  if (changed) {
    songId = null;
    $("[data-song-result]").replaceChildren();
  }
  updatePostcard();
  if (!songId) $("[data-pick-song]").click();
}
function openPair() {
  pair.showModal();
  pairPhoto();
}
restoreCover();
$("[data-pair]").hidden = false;
$("[data-pair]").addEventListener("click", openPair);

const green = $(".green");
const ball = $("[data-ball]");
const line = $("[data-aim]");
const target = $("[data-target]");
const score = $("[data-score]");
const [angle, power] = document.querySelectorAll(".sliders input");
const shoot = $("[data-putt]");
const hole = { x: 423, y: 75 };
$("[data-cup]").setAttribute("transform", "translate(" + hole.x + " " + hole.y + ")");
let position, strokes, rolling;
function place(element, point) {
  element.setAttribute("cx", point.x);
  element.setAttribute("cy", point.y);
}
function aim() {
  const end = putt(position, hole, { angle: +angle.value, power: +power.value });
  $("[data-degrees]").textContent = angle.value + "°";
  $("[data-power]").textContent = power.value + "%";
  line.setAttribute("x1", position.x);
  line.setAttribute("y1", position.y);
  line.setAttribute("x2", end.x);
  line.setAttribute("y2", end.y);
  place(target, end);
  const distance = Math.round(Math.hypot(hole.x - end.x, hole.y - end.y) / 5);
  const horizontal = Math.abs(end.x - hole.x) < 10 ? "" : (end.x < hole.x ? "left" : "right");
  const vertical = Math.abs(end.y - hole.y) < 10 ? "" : (end.y < hole.y ? "above" : "below");
  const direction = [vertical, horizontal].filter(Boolean).join(" and ");
  score.textContent = strokes + (strokes === 1 ? " stroke" : " strokes") + " · " +
    (end.sunk ? "On target" : "Aim ends " + distance + " ft " + direction + " of the cup.");
  return end;
}
function restart() {
  rolling?.cancel();
  rolling = null;
  strokes = 0;
  position = { x: 70, y: 175 };
  angle.value = "-10";
  power.value = "48";
  angle.disabled = power.disabled = false;
  shoot.removeAttribute("aria-disabled");
  shoot.textContent = "Putt";
  green.classList.remove("sunk", "rolling");
  place(ball, position);
  aim();
}
green.addEventListener("click", event => {
  if (position.sunk || rolling) return;
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(green.getScreenCTM().inverse());
  const shot = aimAt(position, point);
  angle.value = shot.angle;
  power.value = shot.power;
  aim();
});
angle.addEventListener("input", aim);
power.addEventListener("input", aim);
shoot.addEventListener("click", async () => {
  if (rolling) return;
  if (position.sunk) return restart();
  const end = aim();
  strokes++;
  green.classList.add("rolling");
  angle.disabled = power.disabled = true;
  shoot.setAttribute("aria-disabled", "true");
  if (!reduceMotion.matches && ball.animate) {
    const dx = end.x - position.x, dy = end.y - position.y;
    rolling = ball.animate([{ transform: "translate(0,0)" },
      { transform: "translate(" + dx + "px," + dy + "px)" }],
      { duration: 320 + Math.hypot(dx, dy), easing: "cubic-bezier(.15,.56,.23,1)" });
    try { await rolling.finished; } catch { return; }
    rolling = null;
  }
  position = end;
  place(ball, position);
  green.classList.remove("rolling");
  shoot.removeAttribute("aria-disabled");
  if (position.sunk) {
    green.classList.add("sunk");
    score.textContent = strokes === 1 ? "Hole in one!" : "In the cup in " + strokes + " strokes.";
    shoot.textContent = "Play again";
  } else {
    angle.disabled = power.disabled = false;
    const next = aimAt(position, hole);
    angle.value = next.angle;
    power.value = Math.max(1, Math.round(next.power * .7));
    aim();
  }
});
$("[data-reset]").addEventListener("click", restart);
$("[data-play]").hidden = false;
$("[data-play]").addEventListener("click", () => {
  if (!position) restart();
  $("#golf").showModal();
});
