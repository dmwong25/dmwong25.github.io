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
  Artists: "Artists",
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
function entry(pick, index) {
  const cover = pick.cover
    ? `<img src="${escape(pick.cover)}" width="640" height="640" alt="" loading="lazy" />`
    : "";
  const number = String(index + 1).padStart(2, "0");
  const track = pick.category === "Songs";
  const camera = pick.category === "Cameras";
  return `              <a id="${escape(pick.id)}" class="pick" href="${escape(pick.url)}" target="_blank" rel="noreferrer">
                ${track ? `<span class="folio-label">${number}</span>` : ""}
                <span class="pick-art">${cover}</span>
                <span class="pick-title">${escape(pick.title)}</span>
                ${track ? `<span class="byline">${escape(pick.detail)}</span>` : ""}
                ${pick.note ? `<span class="byline">${escape(pick.note)}</span>` : ""}
                <span class="pick-link">${camera ? escape(pick.linkLabel) : '<span class="sr-only">Listen</span>'} ↗</span>
              </a>`.replace(/^ +\n/gm, "");
}
const output = categories.map((category) => {
  const items = picks.filter((pick) => pick.category === category);
  return `          <section class="pick-group" id="${escape(category.toLowerCase())}" aria-label="${escape(category)}">
            <h2>${escape(labels[category] || category)}</h2>
            <div class="picks">
${items.map(entry).join("\n")}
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
