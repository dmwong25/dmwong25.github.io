// Only sample published thumbnails, in the order of the public photo catalog.
// Sharp is needed to rebuild the swatches, never to serve or check the site.
const { writeFileSync } = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const photos = require("../content/photo-index.json");

function classify(r, g, b) {
  const high = Math.max(r, g, b), low = Math.min(r, g, b);
  const range = high - low;
  if (range < 24 || high < 48) return "Silver";
  const sector = high === r ? (g - b) / range : high === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  const hue = (60 * sector + 360) % 360;
  if (hue < 21 || hue >= 265) return "Rust";
  if (hue < 60) return "Gold";
  if (hue < 173) return "Green";
  return "Blue";
}

async function sample(id) {
  const pixels = await sharp(path.resolve(__dirname, "../assets/photos/small/frame-" + id + ".webp"))
    .resize(80, 80, { fit: "inside" }).removeAlpha().toColourspace("srgb").raw().toBuffer();
  const groups = new Map();
  for (let i = 0; i < pixels.length; i += 3) {
    const [r, g, b] = pixels.subarray(i, i + 3);
    const family = classify(r, g, b);
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    // Give small areas of saturated color a voice against sky, shadow and snow.
    const weight = family === "Silver" ? .18 : .5 + spread / 64;
    if (!groups.has(family)) groups.set(family, { weight: 0, rgb: [0, 0, 0] });
    const group = groups.get(family);
    group.weight += weight;
    for (let c = 0; c < 3; c++) group.rgb[c] += pixels[i + c] * weight;
  }
  const [family, group] = [...groups].sort((a, b) => b[1].weight - a[1].weight)[0];
  const rgb = group.rgb.map(sum => Math.round(sum / group.weight));
  return { id, family, value: "#" + Buffer.from(rgb).toString("hex"), light: rgb[0] * .21 + rgb[1] * .72 + rgb[2] * .07 };
}

async function build() {
  const samples = [];
  for (const photo of photos) samples.push(await sample(photo.id));
  const lines = ["// Generated from the public archive by scripts/build-photo-colors.cjs.", "export const photoColors = {"];
  for (const family of ["Rust", "Gold", "Green", "Blue", "Silver"]) {
    const tones = samples.filter(color => color.family === family).sort((a, b) => b.light - a.light);
    if (!tones.length) continue;
    lines.push("  " + family + ": [");
    for (const { id, value } of tones) lines.push('    ["' + id + '", "' + value + '"],');
    lines.push("  ],");
    console.log(family, tones.length);
  }
  lines.push("};", "");
  writeFileSync(path.resolve(__dirname, "../photo-colors.js"), lines.join("\n"));
}

build().catch(error => { console.error(error); process.exitCode = 1; });
