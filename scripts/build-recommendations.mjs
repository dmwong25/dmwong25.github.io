import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const root = new URL("../", import.meta.url);
const picks = JSON.parse(
  readFileSync(new URL("content/recommendations.json", root), "utf8"),
);
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const order = ["Songs", "Artists", "Cameras"];
const categories = [...new Set(picks.map((pick) => pick.category))].sort(
  (a, b) => order.indexOf(a) - order.indexOf(b),
);
const labels = {
  Songs: "Favorite songs",
  Artists: "Artists I like",
  Cameras: "What I shoot with",
};
const ids = new Set();
for (const pick of picks) {
  assert(pick.id && !ids.has(pick.id), "Each recommendation needs a unique ID");
  ids.add(pick.id);
  assert(
    pick.title && pick.category && pick.url,
    "A pick needs title, category, and URL",
  );
  assert(
    new URL(pick.url).protocol === "https:",
    "Recommendation links must use HTTPS",
  );
  if (pick.cover)
    assert(
      new URL(pick.cover).protocol === "https:",
      "Cover images must use HTTPS",
    );
}
const linkMark = '<svg class="mark" aria-hidden="true" width="24" height="24"><use href="./assets/marks.svg#link"></use></svg>';

function renderPick(pick, sharedArtist) {
  let artwork = '<div class="record-disc"><span>dw</span></div>';
  if (pick.art === "camera")
    artwork = '<div class="camera-drawing"><span></span></div>';
  if (pick.cover) {
    const coverClass = pick.art === "camera" ? " camera-product" : "";
    artwork = `<img class="recommendation-cover${coverClass}" src="${escape(pick.cover)}" width="640" height="640" alt="" loading="lazy" />`;
  }

  const linkedTitle = (pick.category === "Songs" || pick.category === "Artists")
    && pick.linkLabel === "Listen";
  const linkAttributes = `href="${escape(pick.url)}" target="_blank" rel="noreferrer"`;
  const title = escape(pick.title);
  const copy = linkedTitle
    ? [`<h3><a class="record-link" ${linkAttributes} aria-label="Listen to ${title}">${title} ${linkMark}</a></h3>`]
    : [`<h3>${title}</h3>`];
  if (pick.detail && pick.detail !== sharedArtist)
    copy.push(`<p class="pick-credit">${escape(pick.detail)}</p>`);
  if (pick.note) copy.push(`<p>${escape(pick.note)}</p>`);
  if (!linkedTitle)
    copy.push(`<a class="text-link" ${linkAttributes}>${escape(pick.linkLabel || "Explore")} ${linkMark}</a>`);

  return `            <article class="recommendation-card" id="${escape(pick.id)}">
              <div class="recommendation-art" aria-hidden="true">${artwork}</div>
              <div class="recommendation-copy">
                ${copy.join("\n                ")}
              </div>
            </article>`;
}

const output = categories.map((category) => {
  const entries = picks.filter((pick) => pick.category === category);
  const id = escape(category.toLowerCase());
  const sameArtist = category === "Songs" && entries.every((pick) => pick.detail === entries[0].detail);
  const sharedArtist = sameArtist ? entries[0].detail : undefined;
  const heading = escape(labels[category] || category);
  return `        <section class="recommendation-group" id="${id}" data-category="${id}" aria-labelledby="${id}-heading">
          <div class="collection-heading">
            <h2 id="${id}-heading">${heading}</h2>${sharedArtist ? `\n            <p class="pick-credit">${escape(sharedArtist)}</p>` : ""}
          </div>
          <div class="recommendation-grid">
${entries.map((pick) => renderPick(pick, sharedArtist)).join("\n")}
          </div>
        </section>`;
}).join("\n");
const file = new URL("recommendations.html", root);
const html = readFileSync(file, "utf8");
writeFileSync(
  file,
  html.replace(
    /<!-- PICKS START -->[\s\S]*?<!-- PICKS END -->/,
    `<!-- PICKS START -->\n${output}\n        <!-- PICKS END -->`,
  ),
);
console.log(
  `Built ${picks.length} recommendations in ${categories.length} categories.`,
);
