# David Wong’s personal site

The portfolio uses David’s photographs, project work, and music collection. All six pages are static and run without a deployment build.

## Preview and check

Run `node server.mjs` and open `http://127.0.0.1:4173/`. Run `npm run check` to verify links, anchors, image dimensions, gallery inventory, shuffle behavior, putting rules, and the preview server.

For browser tests, use Node.js 20 or later. Run `npm ci` and `npx playwright install chromium` once, then run `npm run check:ux`. To use an installed Chromium browser, set `CHROME_EXECUTABLE_PATH` to its executable path. The suite starts its own preview server and checks navigation, saved photos, song recovery and postcard sharing at desktop and phone widths. See [the project workflow](AGENTS.md) for UX passes.

## Structure

- `index.html` opens with six photographs. Buttons, arrow keys, and swipes change frames. Update the sequence in `portfolio.js` and keep the first image in the HTML for immediate loading.
- `work.html` pairs a project index with five linked entries. See `assets/projects/README.md` for image provenance.
- `archive.html` opens with eight selected photographs. Below them, the grid, contact sheet and index share the same filters and saves. The random photo button draws from the current results.
- `about.html` includes a three-photo album and expandable experience, education and credential entries.
- `notes.html` lets visitors compare a digital photo in color and grayscale and flip a sample postcard.
- `recommendations.html` includes selections generated from `content/recommendations.json`.

Keep shared headers and footers in sync across pages. The mobile menu collapses when JavaScript is available. Core links and the gallery remain usable without it. Base styles live in `styles.css`. The song artwork and editor use `theme.css`. The cover and masthead use `portfolio.css`. Page layouts and the footer use `interiors.css`. Gallery views and the photo viewer use `gallery.css`.

`site.js` handles shared navigation, the album, project index, notes, and email copying. `gallery.js` handles the filmstrip, archive and viewer. Gallery links use stable photo IDs even when the display order changes. Visitors can pair a homepage photo with a song or start a concert postcard with their latest pick on Favorites. The postcard URL carries a frame ID and optional public track ID. The editor resolves them against the gallery and local song collection before showing a printable song credit. Recipient and message text stay in the visitor’s browser. The optional putting game uses `putting.js` for aiming and shot calculations.

Previously shared Home links with `?print=…&song=…#postcard` open the Photos editor. Copy link shares the photo, paper color and optional song. Prepare downloads creates two 1440 × 1008 PNGs. Only the message side includes the recipient and note.

## Recommendations and notes

Edit `content/recommendations.json`, then run `npm run build:recommendations` or `node scripts/build-recommendations.mjs`. Only populated categories appear. Instructions are in `content/README.md`. The current music entries come from the connected Spotify listening-history request and are a static selection, not an automatic feed or ranked list. The page contains no Spotify credentials and does not automatically play audio.

Use sentence case throughout navigation, headings, and labels, while preserving proper names and artists' official capitalization. No stylesheet should force uppercase or lowercase text.

Add notes directly to `notes.html`, using stable article IDs and a homepage link when an entry should be featured. The first entry is based on the existing biography's film-class details. Add personal observations in David's own words.

## Photography

The repository contains 64 full-size optimized WebP photographs under `assets/photos/`: 61 in the gallery, one About portrait, and two previously published photographs retained for existing direct image links. The optional selected-photograph collection includes 21 images. Gallery captions run from Frame 01 through Frame 61; filenames and anchor IDs remain stable. The source photographs remain outside the project and are not used by the browser. See `assets/photos/README.md` for the processing and update workflow.

The September 26 selection retains 41 previous gallery photographs and adds 20 approved photographs following the album review. David's supplied wave to earth concert photograph appears on both Photos and Favorites. Newly reviewed photographs he removed from the selection remain local and are excluded from the repository. No iCloud photos were altered. The website uses metadata-free WebP copies; the photo README and `docs/photo-selection-2026-09-26.md` record the selection and provenance.

Responsive 640-pixel copies in `assets/photos/small/` reduce image transfers on smaller displays. The lightbox uses the full-size web copy. Rebuild the responsive copies with `python scripts/optimize_images.py` (requires Pillow).

## Publishing

The existing GitHub Pages setup can serve these files directly. Merge the reviewed changes into the publishing branch to release them; local preview changes do not update the live website. Keep page descriptions, canonical URLs, Open Graph metadata, `robots.txt`, and `sitemap.xml` aligned if paths or the domain change. Google Fonts are optional external resources with local fallback font stacks.

## September 2026 audit

The findings, completed improvements, and content still needing David’s input are recorded in `docs/website-audit-2026-09-25.md`.

The photo archive supports description/date search, year and subject filters, a selected-photograph collection, local saves, and per-photo share/email links. Image anchors work even when JavaScript is unavailable. Mark a gallery figure with `data-photo-selected` to include it in the curated collection; keep stable frame IDs when adding photos.

The filmstrip is a separate edit. Each button in `archive.html` references the matching figure through `data-feature`. Its accessible label supplies the displayed title and `data-x` sets the horizontal crop position. Keep the initial caption, image and link aligned with the first button. The viewer moves through the featured sequence when opened there, or through filtered results when opened from the archive. Arrow keys navigate when fitted and pan when zoomed. Use + or - to change magnification and Escape to close.

`npm run check` includes song-library validation and shuffle/failure/timeout tests, responsive-source checks, and local preview server regression checks. New photos can be added without changing a fixed count in the check script. Keep visible homepage/archive counts and documentation aligned with the gallery.

`404.html` provides navigation for broken links on GitHub Pages. Its root-relative asset URLs are intentional so nested missing URLs render correctly.
