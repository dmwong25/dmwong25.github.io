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
// All three prints and their links are usable as ordinary sections without JS.
const interests = $("#interests");
const tablist = interests.querySelector('[role="tablist"]');
const tabs = [...tablist.querySelectorAll("button")];
const prints = tabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));
const panelForHash = () => {
  const target = document.getElementById(location.hash.slice(1));
  return target ? prints.findIndex(print => print.contains(target)) : -1;
};
function selectInterest(index, remember = false) {
  const panel = prints[index];
  if (!panel) return;
  prints.forEach((print, i) => {
    print.hidden = i !== index;
    tabs[i].tabIndex = i === index ? 0 : -1;
    tabs[i].setAttribute("aria-selected", String(i === index));
  });
  if (remember) {
    const url = new URL(location.href);
    if (panelForHash() !== -1) url.hash = panel.id;
    history.replaceState({ ...history.state, interest: panel.id }, "", url);
  }
}
tabs.forEach((tab, i) => {
  const panel = prints[i];
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  tab.addEventListener("click", () => selectInterest(i, true));
  tab.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const next = {
      ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length,
      Home: 0, End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectInterest(next, true);
    tabs[next].focus({ preventScroll: true });
  });
});
function restoreInterest() {
  const target = panelForHash();
  const saved = prints.findIndex(panel => panel.id === history.state?.interest);
  selectInterest(target < 0 ? Math.max(0, saved) : target);
  // Older links can point at a control that was hidden during fragment navigation.
  if (target >= 0) {
    const destination = document.getElementById(location.hash.slice(1));
    interests.scrollIntoView({ block: "start", behavior: "instant" });
    if (destination.matches("a,button")) {
      destination.focus({ preventScroll: true });
      destination.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }
}
tablist.hidden = false;
const cover = $(".exposures");
const art = $(".exposure-art");
const caption = $("[data-caption]");
const counter = $("[data-counter]");
const error = $(".cover-error");
const signature = $("#cover-signature");
const viewfinder = $("[data-viewfinder]");
const easeOut = getComputedStyle(cover).getPropertyValue("--ease-out").trim() || "ease-out";
function setViewfinder(active) {
  cover.classList.toggle("is-viewfinder", active);
  signature.inert = active;
  viewfinder.setAttribute("aria-expanded", String(!active));
  viewfinder.setAttribute("aria-label", active ? "Show title" : "Hide title");
}
viewfinder.hidden = false;
viewfinder.addEventListener("click", () => setViewfinder(!signature.inert));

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
let drag;
let preview;
const strip = $(".cover-strip");
const choices = frames.map(([id, title], index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.cover = id;
  button.setAttribute("aria-label", title);
  const thumb = new Image(60, 40);
  thumb.src = "./assets/photos/small/frame-" + id + ".webp";
  thumb.alt = "";
  thumb.draggable = false;
  thumb.addEventListener("error", () => {
    thumb.hidden = true;
    button.append(String(index + 1).padStart(2, "0"));
  }, { once: true });
  button.append(thumb);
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
const opening = art.lastElementChild;
opening.decode().catch(async () => {
  if (!opening.isConnected) return;
  opening.src = choices[0].firstElementChild.src;
  try {
    await opening.decode();
  } catch {
    if (opening.isConnected && !current) error.textContent = "Photo unavailable. Try another frame.";
  }
});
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
function neighbor(index, direction) {
  return (index + direction + frames.length) % frames.length;
}
function advance(direction) {
  showFrame(neighbor(requested, direction), direction);
}
function develop(index) {
  const [id, , alt, x] = frames[index];
  const next = id === "49" ? new Image(1280, 853) : new Image(1800, 1200);
  next.className = "developed";
  next.alt = alt;
  next.style.objectPosition = x + "% 50%";
  next.src = "./assets/photos/frame-" + id + ".webp";
  return next;
}
async function showFrame(index, direction = 0, swipe = null) {
  if (!swipe) cancelDrag(false);
  requested = index;
  const request = ++revision;
  const [id, title] = frames[index];
  error.textContent = "";
  if (index === current && art.lastElementChild.naturalWidth) {
    writeCoverLink();
    return;
  }
  const next = swipe?.photo ?? develop(index);
  try {
    await next.decode();
  } catch {
    if (revision === request) {
      dismissPreview(true);
      requested = current;
      if (strip.contains(document.activeElement)) choices[current].focus({ preventScroll: true });
      error.textContent = "Photo unavailable. Try another frame.";
      writeCoverLink();
    }
    return;
  }
  if (revision !== request) return;
  dismissPreview();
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
  const start = swipe ? { transform: swipe.layer.style.transform } :
    { opacity: 0, transform: "scale(1.035) translateX(" + direction * 1.2 + "%)" };
  transition = next.animate([start, { opacity: 1, transform: "none" }],
    { duration: swipe ? 340 : 580, easing: easeOut });
  transition.onfinish = () => previous.remove();
  if (document.activeElement !== caption) {
    captionTransition = caption.parentElement.animate([
      { opacity: .45, transform: "translateY(4px)" }, { opacity: 1, transform: "none" },
    ], { duration: 360, easing: easeOut });
  }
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
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || $("dialog[open], .masthead.expanded")) return;
  if (event.key === "Escape" && drag) {
    cancelDrag();
    return;
  }
  if (cover.getBoundingClientRect().bottom < innerHeight / 2) return;
  if (event.key === "Escape" && signature.inert) {
    setViewfinder(false);
    if (cover.contains(document.activeElement)) viewfinder.focus({ preventScroll: true });
    return;
  }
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

// Keep the last image and its link committed until the incoming file decodes.
// The strip's small copy can follow a finger while the larger one loads.
function previewFrame(direction, distance) {
  if (preview?.direction !== direction) {
    dismissPreview();
    const index = neighbor(current, direction);
    const choice = choices[index];
    const layer = choice.firstElementChild.cloneNode();
    const photo = develop(index);
    layer.dataset.preview = frames[index][0];
    layer.setAttribute("aria-hidden", "true");
    layer.style.objectPosition = photo.style.objectPosition;
    photo.addEventListener("load", () => {
      if (layer.isConnected) {
        layer.src = photo.src;
        layer.hidden = false;
      }
    }, { once: true });
    choice.dataset.peeking = "";
    art.prepend(layer);
    preview = { direction, index, choice, layer, photo };
  }
  const remaining = Math.max(0, drag.width - distance);
  preview.layer.style.transform = "translateX(" + direction * remaining + "px)";
}
function dismissPreview(rewind = false) {
  if (!preview) return;
  const { layer, direction, choice } = preview;
  preview = null;
  delete choice.dataset.peeking;
  if (!rewind || reduceMotion.matches || !layer.animate) {
    layer.remove();
    return;
  }
  const retreat = layer.animate([
    { transform: layer.style.transform }, { transform: "translateX(" + direction * 100 + "%)" },
  ], { duration: 240, easing: easeOut });
  retreat.onfinish = () => layer.remove();
}
function cancelDrag(resume = true) {
  const pending = drag?.pending;
  drag = null;
  cover.classList.remove("is-dragging");
  dismissPreview(true);
  if (resume && pending !== undefined) showFrame(pending);
}
cover.addEventListener("pointerdown", event => {
  if (!event.isPrimary) return cancelDrag();
  if (event.button !== 0 || event.target.closest("a, button")) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: cover.clientWidth };
  cover.setPointerCapture(event.pointerId);
});
cover.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.horizontal) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
    if (Math.abs(dx) <= Math.abs(dy) * 1.5) return cancelDrag();
    drag.horizontal = true;
    // Suspend a slow selection or deep link until this gesture commits or cancels.
    if (requested !== current) drag.pending = requested;
    revision++;
    requested = current;
    dismissPreview();
    transition?.finish();
    captionTransition?.finish();
    cover.classList.add("is-dragging");
  }
  if (!reduceMotion.matches) previewFrame(dx < 0 ? 1 : -1, Math.abs(dx));
});
for (const type of ["pointercancel", "lostpointercapture"]) {
  cover.addEventListener(type, event => {
    if (drag?.id === event.pointerId) cancelDrag();
  });
}
window.addEventListener("blur", () => cancelDrag());
cover.addEventListener("pointerup", event => {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (Math.abs(dx) <= 45 || Math.abs(dx) <= Math.abs(dy) * 1.5) return cancelDrag();
  drag = null;
  cover.classList.remove("is-dragging");
  const direction = dx < 0 ? 1 : -1;
  if (preview?.direction === direction) showFrame(preview.index, direction, preview);
  else advance(direction);
});
reduceMotion.addEventListener("change", () => {
  if (!reduceMotion.matches) return;
  transition?.finish();
  captionTransition?.finish();
  dismissPreview();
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
restoreInterest();
window.addEventListener("hashchange", restoreInterest);
