import { loadSongLibrary } from "./song-picker.js";
import { photoColors } from "./photo-colors.js";

const editor = document.querySelector("[data-postcard-editor]");
const form = document.querySelector("[data-postcard-form]");
const select = form.elements.photograph;
const trackSelect = form.elements.track;
const copyCard = form.querySelector("[data-copy-card]");
const cardLink = form.querySelector("[data-card-link]");
const cardFallback = form.querySelector("[data-card-fallback]");
const preview = document.querySelector("[data-postcard-preview]");
const caption = document.querySelector("[data-postcard-caption]");
const readable = document.querySelector("[data-postcard-readable]");
const readableRecipient = document.querySelector("[data-postcard-readable-recipient]");
const readableNote = document.querySelector("[data-postcard-readable-note]");
const sideButtons = [...document.querySelectorAll("[data-postcard-side]")];
const loadStatus = document.querySelector("[data-postcard-load]");
const retry = document.querySelector("[data-postcard-retry]");
const save = form.querySelector("button[type=submit]");
const status = document.querySelector("[data-postcard-status]");
const exportLinks = document.querySelector("[data-postcard-export]");
const downloads = [...exportLinks.querySelectorAll("[data-postcard-download]")];

const paperColors = {
  cream: { paper: "#f6f4eb", ink: "#233e57", line: "#a6b3b8" },
  blue: { paper: "#233e57", ink: "#f6f4eb", line: "#8198aa" },
  sage: { paper: "#e1e8e2", ink: "#294c40", line: "#97ada2" },
};
// Derive a pale paper and a dark printing ink from the same published swatch.
const swatches = new Map(Object.values(photoColors).flat());
function paperForPhoto(id) {
  const color = swatches.get(id);
  if (!color) return paperColors.cream;
  const channels = color.slice(1).match(/../g).map(pair => parseInt(pair, 16));
  const tint = (base, fraction) => "rgb(" + channels.map(value =>
    Math.round(base * (1 - fraction) + value * fraction)).join(", ") + ")";
  return { paper: tint(255, .22), ink: tint(18, .32), line: tint(155, .3) };
}
const matchesPhoto = form.querySelector('[name="paper"][value="match"]');
for (const input of form.querySelectorAll('[name="paper"]')) {
  if (input !== matchesPhoto) input.style.setProperty("--stock", paperColors[input.value].paper);
}
const featured = new Map([
  ["frame-56", "On the rocks"],
  ["frame-67", "After dark"],
  ["frame-66", "Lifeguard tower"],
  ["frame-24", "Mountain lake"],
  ["frame-05", "Los Angeles"],
  ["frame-17", "Mountain reflection"],
  ["frame-15", "Hong Kong harbour"],
  ["frame-09", "Moonlit shoreline"],
  ["frame-49", "wave to earth, live"],
]);
const photos = new Map();
const groups = new Map();
for (const frame of document.querySelectorAll("[data-photo-year]")) {
  const image = frame.querySelector("[data-gallery-item] img");
  const number = frame.querySelector("figcaption span").textContent;
  const name = featured.get(frame.id);
  const groupName = name ? "Featured photos" : frame.dataset.photoYear;
  if (!groups.has(groupName)) {
    const group = document.createElement("optgroup");
    group.label = groupName;
    groups.set(groupName, group);
  }
  const option = new Option(`${number} · ${name || image.alt}`, frame.id);
  groups.get(groupName).append(option);
  photos.set(frame.id, {
    url: image.src, alt: image.alt, number, name: name || number,
    date: frame.querySelector("time").textContent, stock: paperForPhoto(frame.id.slice(6)),
  });
}
const featuredGroup = groups.get("Featured photos");
if (featuredGroup) select.append(featuredGroup);
for (const [name, group] of groups) {
  if (name !== "Featured photos") select.append(group);
}
const params = new URLSearchParams(location.search);
const linkedPhoto = params.get("postcard");
const paper = params.get("paper");
if (Object.hasOwn(paperColors, paper) || paper === "match") form.elements.paper.value = paper;
if (photos.has(linkedPhoto)) select.value = linkedPhoto;
else if (photos.has("frame-17")) select.value = "frame-17";

let side = "front";
let image;
let photoRequest = 0;
let revision = 0;
let preparing = false;
let song = "";
let loadingSong = false;

function fitPhoto(context, photo, x, y, width, height) {
  const scale = Math.min(width / photo.naturalWidth, height / photo.naturalHeight);
  const w = photo.naturalWidth * scale;
  const h = photo.naturalHeight * scale;
  context.drawImage(photo, x + (width - w) / 2, y + (height - h) / 2, w, h);
}

function wrapMessage(context, message, width) {
  const lines = [];
  let line = "";
  for (const char of message) {
    if (line && context.measureText(line + char).width > width) {
      const space = line.lastIndexOf(" ");
      lines.push(space > 0 ? line.slice(0, space) : line);
      line = space > 0 ? line.slice(space + 1) : "";
    }
    line = (line + char).trimStart();
  }
  if (line) lines.push(line);
  return lines;
}

function drawMessage(context, message, x, y) {
  for (let size = 42; size >= 18; size -= 2) {
    context.font = `${size}px Georgia, serif`;
    const lines = wrapMessage(context, message, 710);
    const leading = size * 1.45;
    if (lines.length * leading <= 505) {
      lines.forEach((line, i) => context.fillText(line, x, y + i * leading, 710));
      return;
    }
  }
}

function draft() {
  const photo = photos.get(select.value);
  return {
    photo,
    image,
    colors: matchesPhoto.checked ? photo.stock : paperColors[form.elements.paper.value],
    recipient: form.elements.recipient.value.trim(),
    song: form.elements.includeSong.checked ? song : "",
    message: form.elements.note.value.trim().replace(/\s+/g, " "),
  };
}

function postmark(context, photo, ink) {
  context.save();
  context.translate(892, 176);
  context.rotate(-.1);
  context.strokeStyle = ink;
  context.globalAlpha = .72;
  context.lineWidth = 2.5;
  for (const radius of [74, 82]) {
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.stroke();
  }
  context.textAlign = "center";
  context.font = 'italic 50px "Newsreader", Georgia, serif';
  context.fillText("dw", 0, -34);
  context.font = '15px "DM Mono", monospace';
  context.fillText(photo.date.toUpperCase(), 0, 20, 116);
  context.beginPath();
  for (let y = -22; y <= 22; y += 11) {
    context.moveTo(91, y);
    context.bezierCurveTo(142, y - 22, 166, y + 22, 220, y);
  }
  context.stroke();
  context.restore();
}

function drawCard(canvas, card, face) {
  const context = canvas.getContext("2d");
  const { paper, ink, line } = card.colors;
  context.fillStyle = paper;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = ink;
  context.strokeStyle = line;
  context.lineWidth = 2;
  context.textBaseline = "top";
  if (face === "front") {
    if (card.image) fitPhoto(context, card.image, 48, 48, 1344, 838);
    context.font = '40px "Newsreader", Georgia, serif';
    context.fillText(card.photo.name, 48, 920, 870);
    context.font = '20px "DM Mono", monospace';
    context.textAlign = "right";
    context.fillText("Photograph by David Wong", 1392, 934);
    context.textAlign = "left";
    return;
  }

  context.strokeRect(48, 48, 1344, 912);
  context.fillRect(84, 236, 120, 3);
  context.font = 'italic 88px "Newsreader", Georgia, serif';
  context.fillText("Postcard", 84, 110);
  postmark(context, card.photo, ink);
  context.beginPath();
  context.moveTo(850, 300);
  context.lineTo(850, 840);
  context.stroke();

  context.setLineDash([8, 6]);
  context.strokeRect(1130, 94, 204, 148);
  context.setLineDash([]);
  if (card.image) fitPhoto(context, card.image, 1140, 104, 184, 128);
  context.font = "24px monospace";
  context.fillText("To", 910, 404);
  context.font = "36px Georgia, serif";
  context.fillText(card.recipient, 910, 463, 424);
  context.beginPath();
  context.moveTo(910, 518);
  context.lineTo(1334, 518);
  context.stroke();

  if (card.message) drawMessage(context, card.message, 84, 322);
  else {
    context.beginPath();
    for (let y = 380; y <= 710; y += 82) {
      context.moveTo(84, y);
      context.lineTo(794, y);
    }
    context.stroke();
  }
  context.font = '21px "DM Mono", monospace';
  context.fillText(`${card.photo.number} · David Wong`, 84, 890);
  if (card.song) {
    context.font = "italic 28px Georgia, serif";
    const lines = wrapMessage(context, card.song, 415);
    const lineHeight = Math.min(38, 265 / lines.length);
    context.font = `italic ${Math.min(28, lineHeight * .8)}px Georgia, serif`;
    lines.forEach((line, i) => context.fillText(line, 910, 591 + i * lineHeight, 415));
  }
}

function renderPreview() {
  const card = draft();
  matchesPhoto.style.setProperty("--stock", card.photo.stock.paper);
  matchesPhoto.style.setProperty("--swatch", swatches.get(select.value.slice(6)) || card.photo.stock.ink);
  drawCard(preview, card, side);
  for (const button of sideButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.postcardSide === side));
  }
  const sideLabel = side === "front" ? "Photo side" : "Message side";
  caption.textContent = side === "front" && card.photo.name !== card.photo.number
    ? `${card.photo.name} · ${card.photo.number}`
    : `${sideLabel} · ${card.photo.number}`;
  readable.hidden = side !== "back" || !(card.recipient || card.message || card.song);
  readableRecipient.textContent = card.recipient ? `To ${card.recipient}` : "";
  readableNote.textContent = [card.message, card.song].filter(Boolean).join(" · ");
  preview.setAttribute("aria-label", side === "front"
    ? `Photo side. ${card.photo.alt}. Photograph by David Wong.`
    : `Message side. ${card.recipient ? `To ${card.recipient}. ` : ""}${card.message || "Blank message."} ${card.song} ${card.photo.number}, ${card.photo.date}.`);
  save.setAttribute("aria-disabled", String(!image || preparing || loadingSong));
}

function clearExports() {
  revision++;
  cardFallback.hidden = true;
  exportLinks.hidden = true;
  status.textContent = "";
  for (const link of downloads) {
    const url = link.getAttribute("href");
    if (url) URL.revokeObjectURL(url);
    link.removeAttribute("href");
  }
}

async function loadPhoto() {
  observer.disconnect();
  const request = ++photoRequest;
  image = undefined;
  retry.hidden = true;
  loadStatus.textContent = "Loading photograph…";
  renderPreview();
  const next = new Image();
  next.src = photos.get(select.value).url;
  try {
    await next.decode();
    if (request !== photoRequest) return;
    image = next;
    loadStatus.textContent = "";
    renderPreview();
  } catch {
    if (request !== photoRequest) return;
    retry.hidden = false;
    loadStatus.textContent = "This photo couldn’t load. Retry or choose another photo.";
  }
}

function choosePhoto(id) {
  if (!photos.has(id)) return;
  select.value = id;
  side = "front";
  clearExports();
  loadPhoto();
}

function exportSide(card, face) {
  const canvas = document.createElement("canvas");
  canvas.width = preview.width;
  canvas.height = preview.height;
  drawCard(canvas, card, face);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Image export failed"));
    }, "image/png");
  });
}

select.addEventListener("change", () => choosePhoto(select.value));
function sharedURL() {
  const url = new URL("./archive.html", document.baseURI);
  url.searchParams.set("postcard", select.value);
  url.searchParams.set("paper", form.elements.paper.value);
  if (song && form.elements.includeSong.checked) url.searchParams.set("song", trackSelect.value);
  url.hash = "postcard";
  return url.href;
}
copyCard.addEventListener("click", async () => {
  if (loadingSong) return;
  const url = sharedURL();
  try {
    await navigator.clipboard.writeText(url);
    if (url === sharedURL()) status.textContent = "Link copied.";
  } catch {
    if (url !== sharedURL()) return;
    cardLink.value = url;
    cardFallback.hidden = false;
    cardLink.focus();
    cardLink.select();
    status.textContent = "Link selected. Copy to share.";
  }
});
retry.addEventListener("click", loadPhoto);
document.addEventListener("postcard:select", (event) => choosePhoto(event.detail));
// Animate a temporary copy of the old side. Edits, links and PNG downloads
// always use the live card, even when a second turn interrupts the first.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let turn;
function finishTurn() {
  if (!turn) return;
  turn.outgoing.cancel();
  turn.incoming.cancel();
  turn.copy.remove();
  turn = null;
}
reduced.addEventListener("change", finishTurn);
function turnTo(face) {
  if (side === face) return;
  finishTurn();
  let copy;
  if (!reduced.matches && preview.animate) {
    copy = document.createElement("canvas");
    copy.width = preview.width;
    copy.height = preview.height;
    copy.className = "turning-side";
    copy.setAttribute("aria-hidden", "true");
    copy.getContext("2d").drawImage(preview, 0, 0);
    preview.after(copy);
  }
  side = face;
  renderPreview();
  if (!copy) return;
  const angle = side === "back" ? -180 : 180;
  const pose = degrees => ({ transform: "perspective(1500px) rotateY(" + degrees + "deg)" });
  const timing = { duration: 520, easing: "cubic-bezier(.48,0,.22,1)" };
  const outgoing = copy.animate([pose(0), pose(angle)], { ...timing, fill: "forwards" });
  const incoming = preview.animate([pose(-angle), pose(0)], timing);
  turn = { outgoing, incoming, copy };
  incoming.onfinish = () => { if (turn?.incoming === incoming) finishTurn(); };
}
for (const button of sideButtons) {
  button.addEventListener("click", () => turnTo(button.dataset.postcardSide));
}
document.querySelector("[data-postcard-review]").addEventListener("click", () => {
  turnTo("back");
  preview.closest(".postcard-preview").scrollIntoView({ block: "start", behavior: "instant" });
  sideButtons.find((button) => button.dataset.postcardSide === "back").focus({ preventScroll: true });
});
form.addEventListener("input", (event) => {
  if (event.target === select) return;
  clearExports();
  if (["note", "recipient", "includeSong"].includes(event.target.name)) side = "back";
  renderPreview();
});
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!image || preparing || loadingSong) return;
  clearExports();
  const request = revision;
  const card = draft();
  preparing = true;
  save.setAttribute("aria-disabled", "true");
  status.textContent = "Preparing both sides…";
  try {
    const files = await Promise.all(downloads.map((link) => exportSide(card, link.dataset.postcardDownload)));
    if (request !== revision) return;
    downloads.forEach((link, index) => { link.href = URL.createObjectURL(files[index]); });
    exportLinks.hidden = false;
    status.textContent = "Both sides are ready to save as PNGs.";
  } catch {
    if (request === revision) status.textContent = "The images couldn’t export. Try again.";
  } finally {
    preparing = false;
    save.setAttribute("aria-disabled", String(!image));
  }
});

const observer = new IntersectionObserver((entries) => {
  if (entries.some((entry) => entry.isIntersecting)) loadPhoto();
}, { rootMargin: "180px" });
renderPreview();
editor.hidden = false;
observer.observe(editor);
document.fonts?.ready.then(renderPreview);

// The four original folio tracks remain valid even if they leave the shuffle library.
async function loadChoices() {
  const songId = photos.has(linkedPhoto) ? params.get("song") : null;
  const feedback = document.querySelector("[data-song-loading]");
  loadingSong = Boolean(songId);
  if (loadingSong) feedback.textContent = "Loading the song…";
  copyCard.disabled = loadingSong;
  trackSelect.disabled = true;
  renderPreview();
  try {
    const [picks, tracks] = await Promise.all([
      fetch("./content/recommendations.json", { signal: AbortSignal.timeout(8000) })
        .then(response => response.json()).catch(() => []),
      loadSongLibrary().catch(() => []),
    ]);
    const choices = new Map();
    for (const pick of picks) {
      if (pick.category === "Songs") choices.set(pick.id, `${pick.title} · ${pick.detail}`);
    }
    for (const track of tracks) {
      choices.set(track.url.split("/").at(-1), `${track.title} · ${track.artists.map(a => a.name).join(", ")}`);
    }
    if (!choices.size) throw new Error("No music available");
    for (const [id, title] of choices) trackSelect.add(new Option(title, id));
    trackSelect.disabled = false;
    const setSong = () => {
      song = choices.get(trackSelect.value) || "";
      const listen = form.querySelector("[data-listen-card]");
      listen.hidden = !song;
      if (song) listen.href = "https://open.spotify.com/track/" + encodeURIComponent(trackSelect.value);
      else listen.removeAttribute("href");
      document.querySelector("[data-song-credit]").textContent = song;
      document.querySelector(".postcard-song").hidden = !song;
      form.elements.includeSong.checked = true;
    };
    trackSelect.addEventListener("change", () => {
      clearExports();
      setSong();
      feedback.textContent = "";
      if (song) side = "back";
      renderPreview();
    });
    if (songId && !choices.has(songId)) throw new Error("Unknown track");
    if (songId) trackSelect.value = songId;
    setSong();
    feedback.textContent = "";
  } catch {
    feedback.textContent = "The song couldn’t load. You can still make a photo postcard.";
  } finally {
    loadingSong = false;
    copyCard.disabled = false;
    renderPreview();
  }
}
loadChoices();
