import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { findFrame, places } from "../photo-stories.js";
import { createSearch } from "../site-search.js";
import { photoColors } from "../photo-colors.js";

// Check cross-page links and assets before a static GitHub Pages deployment.
const root = new URL("../", import.meta.url);
function localTarget(path, file) {
  return path.startsWith("/")
    ? new URL(path.slice(1) || "index.html", root)
    : new URL(path, file);
}
const pages = [
  "index.html",
  "work.html",
  "archive.html",
  "stories.html",
  "about.html",
  "notes.html",
  "recommendations.html",
  "404.html",
];
let checked = 0;
const home = readFileSync(new URL("index.html", root), "utf8");
const footer = (html) => html.match(/<!-- SHARED FOOTER -->[\s\S]*?<!-- END SHARED FOOTER -->/)?.[0];
const header = (html) => html.match(/<!-- SHARED HEADER -->[\s\S]*?<!-- END SHARED HEADER -->/)?.[0]
  .replace(/ aria-current="[^"]+"/g, "");
const noArrows = /[\u2190-\u21ff]|&(?:[nsewlrud]{1,2}arr|#x219[0-9]);/iu;
assert(header(home), "Home has the shared menu");
assert(footer(home), "Home has the shared contact section");
const styles = readFileSync(new URL("styles.css", root), "utf8");
for (const [, font] of styles.matchAll(/url\("([^"]+\.woff2)"\)/g)) {
  const file = readFileSync(new URL(font, root));
  assert.equal(file.toString("ascii", 0, 4), "wOF2", font + " must be a WOFF2 file");
  assert.equal(file.readUInt32BE(8), file.length, font + " must be complete");
}
for (const page of pages) {
  const file = new URL(page, root);
  const html = readFileSync(file, "utf8");
  const photoNav = page === "404.html" ? "/stories.html#map" : "./stories.html#map";
  assert(html.includes(`href="${photoNav}"`) && html.match(/<a href="[^"]*stories\.html#map"[^>]*>Photos<\/a>/),
    `${page}: Photos opens the travel map`);
  assert.doesNotMatch(html, noArrows, `${page}: keep mobile controls free of arrow emoji`);
  assert.equal(
    (html.match(/<h1\b/g) || []).length,
    1,
    `${page}: one main heading`,
  );
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, `${page}: no duplicate IDs`);
  if (page !== "404.html") {
    assert.equal(header(html), header(home), `${page}: shared destinations and control order`);
    const menu = html.match(/<nav id="main-nav"[\s\S]*?<\/nav>/)?.[0];
    assert.equal(menu.match(/aria-current=/g)?.length, 1, `${page}: one current section`);
    assert.equal(footer(html), footer(home), `${page}: shared contact links and actions`);
  }
  const photoMenus = [...html.matchAll(/<nav class="photo-nav"[^>]*>([\s\S]*?)<\/nav>/g)];
  assert.equal(photoMenus.length, page === "archive.html" ? 2 : page === "stories.html" ? 1 : 0);
  for (const [, menu] of photoMenus) {
    assert.deepEqual([...menu.matchAll(/<a\b[^>]*>([^<]+)<\/a>/g)].map(match => match[1]),
      ["Map", "Stories", "All photos", "Postcard"]);
  }
  for (const match of html.matchAll(/\baria-(?:controls|labelledby|describedby)="([^"]+)"/g)) {
    for (const id of match[1].split(/\s+/)) {
      assert(ids.includes(id), `${page}: missing accessible target ${id}`);
    }
  }
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(match[1])) continue;
    const target = localTarget(match[1], file);
    const frame = target.searchParams.get("postcard");
    const fragment = target.hash.slice(1);
    target.hash = "";
    assert(existsSync(target), `${page}: missing ${match[1]}`);
    if (frame) {
      assert(readFileSync(target, "utf8").includes(`id="${frame}"`), `${page}: missing postcard photograph ${frame}`);
    }
    if (target.pathname.endsWith("/stories.html") && /^(stories|map)\//.test(fragment)) {
      const [view, id, frame, extra] = fragment.split("/");
      const valid = view === "stories" ? findFrame(id) && !frame :
        places.some(place => place.id === id && (!frame || place.frames.includes(frame)));
      assert(valid && !extra, `${page}: invalid photo route ${match[1]}`);
    } else if (fragment) {
      assert(
        readFileSync(target, "utf8").includes(`id="${fragment}"`),
        `${page}: missing anchor ${match[1]}`,
      );
    }
    checked++;
  }
  for (const match of html.matchAll(/<img\b[^>]+>/g)) {
    assert(/\balt="[^"]*"/.test(match[0]), `${page}: image alternative text`);
    if (!/data-lightbox-image/.test(match[0])) {
      assert(
        /\bwidth="\d+"/.test(match[0]) && /\bheight="\d+"/.test(match[0]),
        `${page}: image dimensions`,
      );
    }
    const srcset = match[0].match(/\bsrcset="([^"]+)"/);
    if (srcset) {
      for (const source of srcset[1].split(",")) {
        const [path, descriptor] = source.trim().split(/\s+/);
        assert(
          /^[1-9]\d*w$/.test(descriptor),
          `${page}: valid responsive image width`,
        );
        if (!/^https?:/.test(path))
          assert(
            existsSync(localTarget(path, file)),
            `${page}: missing responsive image ${path}`,
          );
      }
    }
  }
}
const archive = readFileSync(new URL("archive.html", root), "utf8");
const photoIds = [
  ...archive.matchAll(/<figure\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/figure>/g),
]
  .filter((match) => match[0].includes("data-gallery-item"))
  .map((match) => match[1]);
assert.equal(
  (archive.match(/data-gallery-item/g) || []).length,
  photoIds.length,
  "Every gallery photograph has a stable frame ID",
);
const captions = [...archive.matchAll(/<span>Frame (\d+)<\/span/g)].map(match => match[1]);
const featured = [...archive.matchAll(/data-feature="(frame-\d+)"/g)].map(match => match[1]);
assert(featured.length >= 2, "The featured sequence needs at least two photographs");
assert.equal(new Set(featured).size, featured.length, "Featured photographs are distinct");
for (const id of featured) {
  assert(photoIds.includes(id), `Featured photograph ${id} belongs to the approved archive`);
}
assert(archive.includes(`href="./assets/photos/${featured[0]}.webp" data-feature-open`),
  "The original featured image is available without JavaScript");
assert.deepEqual(
  captions,
  photoIds.map((_, i) => String(i + 1).padStart(2, "0")),
  "Frame labels should follow the displayed order independently of photo IDs",
);
const about = readFileSync(new URL("about.html", root), "utf8");
const album = about.match(/<figure[^>]*data-album[\s\S]*?<\/figure>/)?.[0];
assert(album && album.includes("frame-23.webp"), "About opens with the approved portrait");
assert.equal(
  (album.match(/<button\b/g) || []).length,
  (album.match(/<img\b[^>]+data-date=/g) || []).length,
  "Every album choice has a dated photograph",
);
const picks = JSON.parse(readFileSync(new URL("content/recommendations.json", root), "utf8"));
const gallery = JSON.parse(readFileSync(new URL("content/photo-index.json", root), "utf8"));
const tones = Object.values(photoColors).flat();
assert.deepEqual(tones.map(([id]) => id).sort(), gallery.map(photo => photo.id).sort(),
  "Run node scripts/build-photo-colors.cjs after changing the gallery inventory");
assert.ok(tones.every(([, swatch]) => /^#[\da-f]{6}$/.test(swatch)));
const find = createSearch(picks, gallery);
for (const { id, number } of gallery) {
  assert.equal(find("Frame " + number)[0]?.href, "./archive.html#frame-" + id);
  assert.equal(find("Frame " + Number(number))[0]?.photo, id);
}
for (const place of places) {
  assert(find(place.name).some(result => result.href === "./stories.html#map/" + place.id));
}
for (const [term, expected] of [
  ["Jimoa", "./work.html#jimoa"], ["recast", "./work.html#recast-heading"],
  ["Iguazu Falls", "./stories.html#map/iguazu"], ["UK", "./stories.html#map?region=United%20Kingdom"],
  ["postcard", "./archive.html#postcard"], ["play golf", "./index.html#play-golf"],
  ["hobbies", "./index.html#interests"], ["browse by color", "./archive.html#photo-archive"],
]) assert.equal(find(term)[0]?.href, expected, "Search for " + term);
assert.equal(find("nonexistent-1234").length, 0);
assert.equal(createSearch()("Hakone")[0].href, "./stories.html#map/hakone");
for (const { title, id } of picks) {
  assert(find(title).some(result => result.href === "./recommendations.html#" + id));
}
for (const file of ["site.js", "portfolio.js", "gallery.js", "stories.js", "song-picker.js", "postcard.js",
  "portfolio.css", "gallery.css", "interiors.css", "stories.css", "scripts/build-recommendations.mjs"]) {
  assert.doesNotMatch(readFileSync(new URL(file, root), "utf8"), noArrows, file + " keeps generated controls arrow-free");
}
const favorites = readFileSync(new URL("recommendations.html", root), "utf8");
for (const pick of picks) {
  assert(favorites.includes(`id="${pick.id}"`), `Rebuild Favorites to include ${pick.id}`);
}
// Preserve retained frame IDs. Frames 29 and 32 were retired in David's photo review.
for (let frame = 1; frame <= 35; frame++) {
  if ([23, 29, 32].includes(frame)) continue;
  const id = `frame-${String(frame).padStart(2, "0")}`;
  assert(photoIds.includes(id), `Preserve existing archive photograph ${id}`);
}
assert(
  !archive.includes('id="frame-23"'),
  "Portrait remains on About, outside archive",
);
console.log(
  `Passed: ${pages.length} pages, ${checked} local links/assets, ${photoIds.length} photos, headings, image dimensions, responsive sources, and anchors.`,
);
