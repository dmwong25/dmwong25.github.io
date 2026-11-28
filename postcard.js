// The card uses the photographs, captions and songs already in the folio.
const dialog = document.querySelector(".postcard-dialog");
const trigger = document.querySelector("[data-make-postcard]");
const printSelect = dialog.querySelector('[name="print"]');
const songSelect = dialog.querySelector('[name="song"]');
const canvas = dialog.querySelector("canvas");
const context = canvas.getContext("2d");
const save = dialog.querySelector("[data-save-card]");
const listen = dialog.querySelector("[data-listen-card]");
const status = dialog.querySelector(".postcard-status");
const linkField = dialog.querySelector(".postcard-link-field");
const siteDomain = new URL(document.querySelector('link[rel="canonical"]').href).hostname;

const prints = new Map();
for (const frame of document.querySelectorAll(".reel-frame")) {
  const link = frame.querySelector("a");
  const [title, date] = frame.querySelectorAll("figcaption span");
  const id = link.hash.slice(1);
  prints.set(id, { title: title.textContent.trim(), date: date.textContent.trim(), image: link.querySelector("img"), link });
  printSelect.add(new Option(prints.get(id).title, id));
}

const songs = new Map();
for (const link of document.querySelectorAll("[data-album-track]")) {
  const id = new URL(link.href).pathname.split("/").pop();
  const song = { title: link.textContent.trim(), artist: link.dataset.artist || "", link };
  songs.set(id, song);
  songSelect.add(new Option(song.title, id));
}

let fileUrl;
let revision = 0;

function discardImage() {
  if (fileUrl) URL.revokeObjectURL(fileUrl);
  fileUrl = undefined;
  save.hidden = true;
  save.removeAttribute("href");
}

// Draw the same card once for the preview and the downloadable print.
function drawPostcard(image, print, song) {
  const ink = "#263c4c";
  const blue = "#496578";
  const rule = "#a3acac";
  context.fillStyle = "#f0ece2";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.textBaseline = "alphabetic";
  context.textAlign = "left";

  const scale = Math.min(1040 / image.naturalWidth, 847 / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  const x = 62 + (1040 - w) / 2;
  const y = 67 + (847 - h) / 2;
  context.drawImage(image, x, y, w, h);

  context.fillStyle = ink;
  context.font = 'italic 54px "Radley", Georgia, serif';
  context.fillText(print.title, 62, 1000);
  context.font = '32px "Source Sans 3", sans-serif';
  context.fillStyle = blue;
  context.fillText(print.date, 64, 1056);

  context.fillStyle = rule;
  context.fillRect(1171, 78, 2, 1044);
  context.fillStyle = "#c3d2da";
  context.fillRect(1534, 74, 186, 163);
  context.strokeStyle = blue;
  context.lineWidth = 3;
  context.strokeRect(1542, 82, 170, 147);
  // A record label marks the music side of the postcard.
  for (const radius of [52, 46, 40, 22, 4]) {
    context.beginPath();
    context.arc(1627, 155, radius, 0, 2 * Math.PI);
    context.stroke();
  }
  context.lineWidth = 2;
  for (const offset of [0, 14, 28]) {
    context.beginPath();
    context.moveTo(1430, 190 + offset);
    context.bezierCurveTo(1470, 167 + offset, 1505, 214 + offset, 1558, 190 + offset);
    context.stroke();
  }

  context.fillStyle = blue;
  context.font = '32px "Source Sans 3", sans-serif';
  context.fillText("On repeat", 1230, 402);
  context.fillStyle = ink;
  context.font = '64px "Radley", Georgia, serif';
  let line = "";
  let baseline = 492;
  for (const word of song.title.split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (line && context.measureText(next).width > 485) {
      context.fillText(line, 1230, baseline);
      baseline += 68;
      line = word;
    } else {
      line = next;
    }
  }
  context.fillText(line, 1230, baseline);
  context.font = '34px "Source Sans 3", sans-serif';
  context.fillStyle = blue;
  context.fillText(song.artist, 1230, baseline + 62);
  context.fillStyle = rule;
  context.fillRect(1230, 914, 487, 2);
  context.fillStyle = blue;
  context.font = '31px "Source Sans 3", sans-serif';
  context.fillText("Photograph by", 1230, 986);
  context.fillStyle = ink;
  context.font = '55px "Radley", Georgia, serif';
  context.fillText("David Wong", 1230, 1056);
  context.fillStyle = blue;
  context.font = '28px "Source Sans 3", sans-serif';
  context.fillText(siteDomain, 1230, 1108);
}

async function renderCard() {
  const request = ++revision;
  const print = prints.get(printSelect.value);
  const song = songs.get(songSelect.value);
  discardImage();
  linkField.hidden = true;
  listen.href = song.link.href;
  canvas.setAttribute("aria-busy", "true");
  canvas.setAttribute("aria-label", print.title + ", " + print.date + ". Photograph by David Wong. Paired with " + song.title + " by " + song.artist + ".");
  context.clearRect(0, 0, canvas.width, canvas.height);
  status.textContent = "Preparing image…";
  try {
    const image = new Image();
    image.src = print.image.src;
    await Promise.all([
      image.decode(),
      document.fonts.load('54px "Radley"'),
      document.fonts.load('italic 54px "Radley"'),
      document.fonts.load('32px "Source Sans 3"'),
    ]);
    if (request !== revision) return;
    drawPostcard(image, print, song);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .94));
    if (request !== revision) return;
    if (!blob) throw new Error("Image export unavailable");
    fileUrl = URL.createObjectURL(blob);
    save.href = fileUrl;
    save.download = "david-wong-" + printSelect.value + "-postcard.jpg";
    save.hidden = false;
    status.textContent = "";
  } catch {
    if (request === revision) status.textContent = "Image unavailable. Try another photograph.";
  } finally {
    if (request === revision) canvas.removeAttribute("aria-busy");
  }
}

function postcardURL() {
  const url = new URL(location.href);
  url.searchParams.set("print", printSelect.value);
  url.searchParams.set("song", songSelect.value);
  url.hash = "postcard";
  return url;
}

function openCard(printId, songId) {
  printSelect.value = printId;
  songSelect.value = songId;
  dialog.showModal();
  renderCard();
}

if (trigger && prints.size && songs.size && context && typeof dialog.showModal === "function") {
  trigger.hidden = false;
  trigger.addEventListener("click", () => {
    const activePrint = [...prints].find(([, item]) => item.link.tabIndex === 0);
    const activeSong = [...songs].find(([, item]) => !item.link.hidden);
    openCard((activePrint || [...prints][0])[0], (activeSong || [...songs][0])[0]);
  });
  printSelect.addEventListener("change", renderCard);
  songSelect.addEventListener("change", renderCard);
  dialog.querySelector("[data-copy-card]").addEventListener("click", async () => {
    const url = postcardURL().href;
    try {
      await navigator.clipboard.writeText(url);
      if (dialog.open && postcardURL().href === url) status.textContent = "Link copied.";
    } catch {
      if (!dialog.open || postcardURL().href !== url) return;
      linkField.value = url;
      linkField.hidden = false;
      linkField.focus();
      linkField.select();
      status.textContent = "Link selected. Copy to share.";
    }
  });
  dialog.addEventListener("close", () => {
    revision++;
    discardImage();
    const url = new URL(location.href);
    if (url.hash === "#postcard") {
      url.hash = "";
      url.searchParams.delete("print");
      url.searchParams.delete("song");
      history.replaceState(history.state, "", url);
      trigger.focus({ preventScroll: true });
    }
  });
  const incoming = new URL(location.href);
  const printId = incoming.searchParams.get("print");
  const songId = incoming.searchParams.get("song");
  if (incoming.hash === "#postcard" && prints.has(printId) && songs.has(songId)) {
    openCard(printId, songId);
  }
}
