# David Wong’s personal site

The portfolio uses David’s photographs, project work, and music collection. All seven main pages are static and run without a deployment build.

## Preview and check

Run `node server.mjs` and open `http://127.0.0.1:4173/`. Run `npm run check` to verify links, anchors, image dimensions, gallery inventory, shuffle behavior, putting rules, and the preview server.

For browser tests, use Node.js 20 or later. Run `npm ci` and `npx playwright install chromium` once, then run `npm run check:ux`. To use an installed Chromium browser, set `CHROME_EXECUTABLE_PATH` to its executable path. The suite starts its own preview server and checks navigation, saved photos, song recovery and postcard sharing at desktop and phone widths. See [the project workflow](AGENTS.md) for UX passes.

## Structure

- `index.html` opens with six photographs. Drag to preview a neighbor, or change frames with the thumbnails and arrow keys. The viewfinder hides the introduction and Escape restores it. The caption opens the full photograph. A link such as `?cover=49` restores a particular cover. Keep the first frame in the HTML and the sequence in `portfolio.js`. The interests section accepts direct links to `#music`, `#photography` and `#golf-course`.
- `work.html` pairs a project index with five linked entries. The Jimoa entry includes the original app preview and a TestFlight link. See `assets/projects/README.md` for image provenance.
- Photos opens the fullscreen map at `stories.html#map`. A bare `archive.html` bookmark also opens the map when JavaScript is available. All photos opens the gallery at `archive.html#photo-archive`. Use `archive.html#main` for the featured reel. Direct frame and postcard links retain their destinations.
- `stories.html` links travel stories, a world atlas and the postcard editor. Each story has an optional song. Use `#stories/15` or `#map/hong-kong/15` for a specific frame. The gallery viewer links mapped frames to the same place.
- `about.html` includes a three-photo album and expandable experience, education and credential entries.
- `notes.html` has a draggable color and grayscale comparison, two full-photo presets and a sample postcard.
- `recommendations.html` includes selections generated from `content/recommendations.json`. Home and Favorites keep the four most recent picks for the current page only. Selecting a previous pick updates the postcard without consuming a song from the shuffle.

Keep shared headers and footers in sync across pages. The mobile menu collapses when JavaScript is available. Core links and the gallery remain usable without it. Base styles live in `styles.css`. The song artwork and editor use `theme.css`. The cover and masthead use `portfolio.css`. Page layouts and the footer use `interiors.css`. Gallery views and the photo viewer use `gallery.css`.

Search opens from the main navigation or with Ctrl+K or Command+K. The browser loads `site-search.js` and the public photo and Favorites catalogs on first use. Queries stay on the device. After adding, reordering or editing gallery photos, run `node scripts/build-photo-index.mjs` to refresh `content/photo-index.json`. The site checks compare the index with the public gallery and verify that each visible frame number leads to its stable photo ID.

`site.js` handles shared navigation, the album, project index, notes, and email copying. `gallery.js` handles the filmstrip, archive and viewer. Gallery links use stable photo IDs even when the display order changes. Visitors can pair a homepage photo with a song or start a concert postcard with their latest pick on Favorites. The postcard URL carries a frame ID and optional public track ID. The editor resolves them against the gallery and local song collection before showing a printable song credit. Recipient and message text stay in the visitor’s browser. The optional putting game uses `putting.js` for aiming and shot calculations.

Previously shared Home links with `?print=…&song=…#postcard` open the Photos editor. Copy link shares the photo, paper color and optional song. The Match photo option uses the selected print's swatch. The postmark uses its public month and year. Prepare downloads creates two 1440 × 1008 PNGs. Only the message side includes the recipient and note.

### Photo colors

The color ribbon, story mounts and matched postcard paper use the same small catalog, `photo-colors.js`. One stripe represents one public photograph. The palette groups are visual approximations. They never change frame order, numbering or links. After adding or removing a photograph, rebuild the search index first. Then run `node scripts/build-photo-colors.cjs` with Sharp available to Node. Rebuild colors after replacing a thumbnail as well. The script samples the small WebP files listed in `content/photo-index.json`. It reads no source metadata. The website and both test suites use the generated catalog directly.

## Recommendations and notes

Edit `content/recommendations.json`, then run `npm run build:recommendations` or `node scripts/build-recommendations.mjs`. Only populated categories appear. Instructions are in `content/README.md`. The current music entries come from the connected Spotify listening-history request and are a static selection, not an automatic feed or ranked list. The page contains no Spotify credentials and does not automatically play audio.

Use sentence case throughout navigation, headings, and labels, while preserving proper names and artists' official capitalization. No stylesheet should force uppercase or lowercase text.

Add notes directly to `notes.html`, using stable article IDs and a homepage link when an entry should be featured. The first entry is based on the existing biography's film-class details. Add personal observations in David's own words.

## Photography

### Travel atlas

Choose a shaded region directly or use the region menu. Region and year filters survive reload and Back, for example `stories.html#map?region=California&year=2024`. Only public destinations and filter values go in the link. Search text stays in the browser. “Surprise me” cycles through places with photographs in the current selection. “Clear filters” brings back the full map, while the globe button resets the zoom and keeps your filters.

Edit `places` in `photo-stories.js` to add a city or region. Use its public center, a stable slug, the years visited and approved archive frame IDs. A stop with no featured photos has `frames: [], album: true`. Put every featured frame into one story and one place, using its existing image description, month, display number and width. Run `npm run check` to catch mismatches. Avoid exact camera locations, home addresses and unverified stopovers.

For one map-only photograph, keep the empty frame list and add its year and image description to `atlas-covers.js` using the place slug. Export metadata-free WebP files at `assets/atlas/covers/SLUG.webp` and `assets/atlas/covers/small/SLUG.webp`. The latter is a thumbnail for the map pin. Opening the photo shows the full composition in a dialog. Map photos leave gallery frame numbers and stories intact. When filtering to a different year, the place stays on the map with an open circle if it was visited that year. Keep source filenames, timestamps, GPS and album review notes outside the site.

An existing gallery photo without a story can serve as a cover by setting `frame` in its cover entry. The map then opens the gallery, and the gallery caption links back to the pin. No separate WebP exports are needed for that stop.

The fullscreen map uses an equirectangular projection. It wraps at the antimeridian and starts over the Pacific. Search by place or country, select a year, or choose a print. Map this story links the frames in photo order. Those dotted lines describe a sequence of photos, with no claim about the actual route. Try `#map/hakone/70/trip`. Close a place panel with Escape or its close button. The map accepts drag, wheel, pinch and keyboard input.

Coastlines, borders and geographic labels are derived from [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) public domain data. The flat overview, intermediate map and 16 × 8 detail tiles ship with the site. Only detail tiles inside the current view are requested. There is no location permission, map API or external tile service.

The region filter and shading follow the visible stops. Add confirmed visits without a date or pin to `visitedRegions` in `photo-stories.js` with map bounds in west, south, east, north order. These appear under All years only.

The US counts once in the countries and regions menu. Its shading covers individual states and Washington, DC, which is counted separately as a federal district. For a state-only stop, use the state name and set `region` to `"United States"`. For a city, use `"State, US"`. When adding or removing a region, rebuild just the outlines with `node scripts/build-atlas-regions.mjs PATH_TO_INPUTS` using `ne_50m_admin_0_countries.geojson` and `ne_50m_admin_1_states_provinces.geojson` from Natural Earth.

To rebuild the artwork, install `sharp` and `@napi-rs/canvas` in a local tooling environment. Run `node scripts/build-atlas.cjs PATH_TO_INPUTS` from the project root. The input directory needs these [Natural Earth GeoJSON](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson) files.

- `ne_10m_land.geojson`, `ne_10m_lakes.geojson`, `ne_10m_admin_0_boundary_lines_land.geojson`
- `ne_50m_land.geojson`, `ne_50m_admin_0_boundary_lines_land.geojson`, `ne_50m_admin_1_states_provinces_lines.geojson`
- `ne_50m_admin_0_countries.geojson`, `ne_50m_populated_places_simple.geojson`

### Private photo library review

These optional tools run on the owner's computer. Use Python 3.12 or later and Pillow. Install `pillow-heif` for HEIC originals. The offline place names come from [GeoNames](https://download.geonames.org/export/dump/readme.txt) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Download `cities15000.zip` and optionally `cities500.zip` from the [GeoNames export](https://download.geonames.org/export/dump/). Keep the datasets and generated reports outside the published site.

1. Run `python -B scripts/check-photo-places.py` against synthetic fixtures.
2. After iCloud for Windows finishes syncing, run `python -B scripts/icloud_places.py --cities PATH_TO_CITIES15000_ZIP --towns PATH_TO_CITIES500_ZIP`. The tool reads a snapshot of the local photo metadata catalog. It skips hidden, shared and deleted rows. If Apple changes its local format, the catalog reader may need updating.
3. Open `~/.portfolio-private/atlas-review.html` locally. The offline page lets you rename, include, skip or manually add stops and save selected places as JSON. Local browser storage may be unavailable for file URLs. Save your selection before closing. No decisions are published automatically.
4. For a folder of originals, run `python -B scripts/photo_places.py PATH_TO_ORIGINALS --cities PATH_TO_CITIES15000_ZIP --towns PATH_TO_CITIES500_ZIP`. The separate `~/.portfolio-private/city-candidates.json` excludes duplicate files and cloud placeholders.

The nearest town within 40 km can differ from the actual destination. The smaller-town dataset is used only when the first lookup fails. Missing GPS and remote locations leave gaps. Camera metadata can also belong to an imported photo. Review the region and year before editing the public catalog. Keep the private reports and exports outside the repository.

### Archive

The repository contains 64 full-size optimized WebP photographs under `assets/photos/`: 61 in the gallery, one About portrait, and two previously published photographs retained for existing direct image links. The optional selected-photograph collection includes 21 images. Gallery captions run from Frame 01 through Frame 61; filenames and anchor IDs remain stable. The source photographs remain outside the project and are not used by the browser. See `assets/photos/README.md` for the processing and update workflow.

The September 26 selection retains 41 previous gallery photographs and adds 20 approved photographs following the album review. David's supplied wave to earth concert photograph appears on both Photos and Favorites. Newly reviewed photographs he removed from the selection remain local and are excluded from the repository. No iCloud photos were altered. The website uses metadata-free WebP copies; the photo README and `docs/photo-selection-2026-09-26.md` record the selection and provenance.

Responsive 640-pixel copies in `assets/photos/small/` reduce image transfers on smaller displays. The lightbox uses the full-size web copy. Rebuild the responsive copies with `python scripts/optimize_images.py` (requires Pillow).

## Publishing

The existing GitHub Pages setup can serve these files directly. Merge the reviewed changes into the publishing branch to release them. Keep page descriptions, canonical URLs, Open Graph metadata, `robots.txt`, and `sitemap.xml` aligned if paths or the domain change. The site serves Latin WOFF2 files for Newsreader, Work Sans and DM Mono from `assets/fonts`. The Fontsource packages are version 5.3.1. Each family’s SIL Open Font License is alongside its files. System fallbacks handle other scripts and unavailable fonts.

## September 2026 audit

The findings, completed improvements, and content still needing David’s input are recorded in `docs/website-audit-2026-09-25.md`.

The photo archive supports description/date search, year and subject filters, a selected-photograph collection, local saves, and per-photo share/email links. Image anchors work even when JavaScript is unavailable. Mark a gallery figure with `data-photo-selected` to include it in the curated collection; keep stable frame IDs when adding photos.

The filmstrip is a separate edit. Each button in `archive.html` references the matching figure through `data-feature`. Its accessible label supplies the displayed title and `data-x` sets the horizontal crop position. Keep the initial caption, image and link aligned with the first button. The viewer moves through the featured sequence when opened there, or through filtered results when opened from the archive. Arrow keys navigate when fitted and pan when zoomed. Use + or - to change magnification and Escape to close.

`npm run check` includes song-library validation and shuffle/failure/timeout tests, responsive-source checks, and local preview server regression checks. New photos can be added without changing a fixed count in the check script. Keep visible homepage/archive counts and documentation aligned with the gallery.

`404.html` provides navigation for broken links on GitHub Pages. Its root-relative asset URLs are intentional so nested missing URLs render correctly.
