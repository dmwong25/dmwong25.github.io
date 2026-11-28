# David Wong — personal site

A personal home for David Wong's work in data, software, photography, and music. The homepage is a photographic folio. Choose one of five prints from the filmstrip, flip the record to change the song, or pair them in a postcard. The photo archive offers a gallery and a compact contact sheet. Native page transitions and short reveals follow the visitor’s motion preferences.

## Run locally

To iterate with a reviewer and two workers in Codex, ask “Run the next portfolio UX pass.” The [project workflow](AGENTS.md) describes assignment, independent review, and verification.

```powershell
npm start
```

Then open `http://127.0.0.1:4173`.

Node.js is the only runtime requirement. `node server.mjs` also starts the preview directly. Run `npm run check` (or `node --check site.js` and `node scripts/check.mjs`) before publishing to verify local links, anchors, image dimensions, headings, and the gallery inventory.

To run the browser regression checks, use Node.js 20 or later. Install the development dependencies and Chromium once, then repeat the last command for each UX pass.

```sh
npm ci
npx playwright install chromium
npm run check:ux
```

The browser checks start their own local preview. They exercise the homepage reel, Back navigation, recovery from an empty photo filter, retrying a failed song pick, and exporting and reopening a postcard on desktop and phone layouts. To use an installed Chrome browser, set `CHROME_EXECUTABLE_PATH` to the path of its executable.

The site uses no framework or required deployment build. Six static pages share the base stylesheet, the theme, and one interaction script:

- `index.html` — home
- `work.html` — project index and write-ups
- `archive.html` — photograph archive
- `about.html` — bio, experience, and credentials
- `notes.html` — short entries about photography and projects
- `recommendations.html` — recommendations generated from `content/recommendations.json`

Base layout lives in `styles.css`. Shared typography, palette and navigation live in `theme.css`. The cover and archive use `home-photos.css`. The homepage record and stories use `homepage-shelf.css`. The reading and project pages use `interior-pages.css`. The photo reel, archive filters and keyboard-accessible viewer live in `site.js`. Each page has a static navigation list with one link back to Home. Keep shared links and contact details in sync using the `SHARED HEADER` and `SHARED FOOTER` comments.

The MusicMap card uses its original repository logo. The Itara image shows the current September 2026 site, not a historical screenshot of David's 2018–2023 contribution. P-5C uses decorative artwork. Repository and contribution links are included in the Work page; no unverified outcome metrics or live demos are claimed. See `assets/projects/README.md` for provenance.

The core content is visible without JavaScript. JavaScript enables year and subject filtering and the photo dialog. Filters retain document order, photo links use stable frame IDs, and the viewer uses the consecutive display captions independently of the current filter. Deep links reset filters when necessary. Escape closes the viewer; arrow keys navigate; closing restores keyboard focus. Reduced-motion preferences disable animation and smooth scrolling.

The homepage postcard reads its photo titles, dates and tracks directly from the folio and record sleeve. `postcard.js` draws the downloadable 1800 × 1200 JPEG in the browser. A copied link reopens the selected photo and song using their existing frame and Spotify track IDs.

## Recommendations and notes

Edit `content/recommendations.json`, then run `npm run build:recommendations` or `node scripts/build-recommendations.mjs`. Only populated categories appear. Instructions are in `content/README.md`. The current music entries come from the connected Spotify listening-history request and are a static selection, not an automatic feed or ranked list. The page contains no Spotify credentials and does not automatically play audio.

Use regular Radley for page and article titles. The Home print title uses its italic. Source Sans 3 carries reading text, controls and dates. Preserve the original capitalization of names and works.

Add notes directly to `notes.html`, using stable article IDs and a homepage link when an entry should be featured. The first entry is based on the existing biography's film-class details. Add personal observations in David's own words.

## Photography

The repository contains 64 full-size optimized WebP photographs under `assets/photos/`: 61 in the gallery, one About portrait, and two previously published photographs retained for existing direct image links. The optional selected-photograph collection includes 21 images. Gallery captions run from Frame 01 through Frame 61; filenames and anchor IDs remain stable. The source photographs remain outside the project and are not used by the browser. See `assets/photos/README.md` for the processing and update workflow.

The September 26 selection retains 41 previous gallery photographs and adds 20 approved photographs following the album review. David's supplied wave to earth concert photograph appears on both Photos and Favorites. Newly reviewed photographs he removed from the selection remain local and are excluded from the repository. No iCloud photos were altered. The website uses metadata-free WebP copies; the photo README and `docs/photo-selection-2026-09-26.md` record the selection and provenance.

Responsive 640-pixel copies in `assets/photos/small/` reduce image transfers on smaller displays. The lightbox uses the full-size web copy. Rebuild the responsive copies with `python scripts/optimize_images.py` (requires Pillow).

## Publishing

The existing GitHub Pages setup can serve these files directly. Merge the reviewed changes into the publishing branch to release them; local preview changes do not update the live website. Keep page descriptions, canonical URLs, Open Graph metadata, `robots.txt`, and `sitemap.xml` aligned if paths or the domain change. Radley and Source Sans 3 are served locally as WOFF2 files. Their SIL Open Font Licenses are included in `assets/fonts/`.

## September 2026 audit

The findings, completed improvements, and content still needing David’s input are recorded in `docs/website-audit-2026-09-25.md`.

The photo archive supports description/date search, year and subject filters, a selected-photograph collection, local saves, and per-photo share/email links. Image anchors work even when JavaScript is unavailable. Mark a gallery figure with `data-photo-selected` to include it in the curated collection; keep stable frame IDs when adding photos.

`npm run check` includes song-library validation and shuffle/failure/timeout tests, responsive-source checks, and local preview server regression checks. New photos can be added without changing a fixed count in the check script. Keep visible homepage/archive counts and documentation aligned with the gallery.

`404.html` provides navigation for broken links on GitHub Pages. Its root-relative asset URLs are intentional so nested missing URLs render correctly.
