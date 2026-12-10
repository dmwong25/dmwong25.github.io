import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const archive = readFileSync(new URL("../archive.html", import.meta.url), "utf8");
const photos = [];
for (const [, id, contents] of archive.matchAll(/<figure\b[^>]*\bid="frame-(\d+)"[^>]*>([\s\S]*?)<\/figure>/g)) {
  if (!contents.includes("data-gallery-item")) continue;
  const number = contents.match(/<span>Frame (\d+)<\/span\s*>/)?.[1];
  const alt = contents.match(/<img\b[^>]*\balt="([^"]+)"/)?.[1];
  const date = contents.match(/<time\b[^>]*>([^<]+)<\/time>/)?.[1];
  assert(number && alt && date, "Missing public caption for frame-" + id);
  photos.push({ id, number, alt, date });
}
assert(photos.length && photos.length === (archive.match(/data-gallery-item/g) || []).length,
  "Every gallery image needs a search entry");
const catalog = new URL("../content/photo-index.json", import.meta.url);
const json = "[\n" + photos.map(photo => "  " + JSON.stringify(photo)).join(",\n") + "\n]\n";
if (process.argv.includes("--check")) {
  assert.equal(readFileSync(catalog, "utf8").replaceAll("\r\n", "\n"), json,
    "Run node scripts/build-photo-index.mjs after changing the gallery");
} else {
  writeFileSync(catalog, json);
}
console.log("Verified search captions for " + photos.length + " gallery photos.");
