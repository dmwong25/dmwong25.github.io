# Photographic portfolio redesign

Starting point is 9860491 with the local postcard and audit changes. David prefers minimal art direction. The first illustrated concept was set aside before use. All visible photography comes from his approved collection.

1. Replace the cover with a full-screen sequence of six photographs. Keep clear navigation, an immediate route to Work, and accessible controls on phones and keyboards. Ensure the initial frame and direct links work without JavaScript.
2. Let visitors pair a song with any featured frame and take that combination into the postcard editor. Exercise a failed draw, stale transitions, repeated picks, and a return to the same frame. Add a small optional putting game with touch and keyboard control.
3. Simplify the other pages with consistent type, quieter colors, and fewer boxes. Keep existing routes, gallery IDs and private-by-default sharing. Check phone and desktop layouts, reduced motion, deep links, and project tests before handoff.

[Bruno Simon](https://bruno-simon.com/) uses exploration to reveal personal interests. [Sam Bloch](https://sam-bloch.com/projects/portfolio) keeps direct reading paths alongside an interactive space. [Framer’s photography examples](https://www.framer.com/blog/photography-portfolio-websites/) informed the decision to let visitors advance through images at their own pace.
## Verification log

Checked the December 8 local working tree on top of 9860491. Run the check command in package.json for the repeatable tests.

- The seven HTML pages passed link, heading, image size and anchor checks. All six cover files resolved as WebP and matched approved archive entries. All 270 track IDs mapped to unique songs. The shuffle, failed request, retry, timeout, putting and preview server tests passed.
- Browser review covered the full-screen cover on desktop, 390px and 320px. The reviewer confirmed mobile navigation, repeated arrow presses, shuffle and Escape focus return. All five interior pages loaded, and the two sections below the opening photograph appeared on scroll.
- The reviewer carried a photograph and song into the editor, switched the printed song credit off and on, and prepared both download links. Aiming at the cup and putting gave a hole in one. A second pass confirmed the contrast fixes on frames two, five, and six, and a first-click opening of the golf game after removing cross-page transitions.
- Browser checks did not simulate reduced motion, a failed cover request, or an actual PNG file save. The code has a reduced-motion mode and retains the previous cover if an incoming photograph fails to decode. The local preview runs with node server.mjs.

## Interior redesign brief

Keep the opening photograph, its controls and the existing public URLs. Give each destination its own composition using David’s photographs, the same serif type and restrained motion. A hiring manager should be able to scan five projects and reach the audit example directly. A visitor should be able to switch gallery views, browse by subject, try an idea from a note, and discover a song without losing their place. Keep the photo editor, deep links, saved frames and contact actions working.

The current pages repeat a tall text introduction and push important content below it. Compare the result at laptop and phone widths. Check keyboard access, image sizing, empty filters, local links, and song and postcard flows. If scripts fail, the stories, projects, contact links and original images should remain available.

## Interior review results

The five interior pages, contact section and missing-page layout now use a shared set of colors and type styles. The project index follows the reader on larger screens. A visitor can change the photo layout, switch the personal album picture, try a monochrome preview, flip a sample card and pair a song with the concert photograph. No new photographs were added.

- Compared against the local working copy taken before this pass. The opening sequence markup and homepage script match. All 122 previous HTML IDs remain. The 61 gallery images, their stable IDs and sequential display numbers still match.
- Ran the package check command and rebuilt Favorites twice. Seven pages and 283 local references passed. Rebuilding produced no changes. The checks now cover accessibility references, footer consistency, postcard frame targets, album choices, gallery numbering and recommendation IDs.
- Browser review covered the project index and Jimoa, gallery layout changes, filtering and viewer controls, the About photos and expandable details, both Notes interactions and repeated song draws. The 2023 filter returned four photos. An empty search disabled random selection and clearing it restored all 61 photos.
- A long song title caused the concert photo to obscure its neighbor. Constraining the image to its grid column fixed the issue on a second desktop pass, including a two-line title. A second draw reached the editor with the latest song selected for printing alongside Frame 25. All four artist images and both camera images loaded.
- Checked Home, Work and Notes at 390 pixels and About, Photos and Favorites at 320 pixels. No horizontal overflow was seen. External project destinations and every possible viewport were outside the verification sample. Preview only. No deployment.
- The final gallery keyboard check passed opening, ArrowRight and focus restoration after Escape, with no console or page errors. A temporary saved frame was filtered and removed, restoring the original empty selection. The 390-pixel menu returned focus on Escape. A missing route displayed the custom 404 and its Work link opened the project index.

## Gallery redesign brief

Starting from the local interior redesign on codex/portfolio-cover. The equal gray mats shrink every photo and the text-heavy toolbar dominates the first view. Open with a photographic edit that visitors can step through, swipe or select from a strip. A direct archive link should skip the edit. Show more of each image in the grid and offer a compact contact sheet and descriptive list. Keep original proportions when viewing a single photo.

Use the 61 approved figures as the source of photo identity, dates and links. Keep saves local and share them across views. A visitor should be able to zoom, move through their current set, save a picture and take it into the postcard editor. A failed featured image should keep the prior selection visible. Check repeated input, filtered and empty results, keyboard and touch, small phones, motion preferences, direct frame URLs, and the existing gallery and site checks. Leave the homepage and public deployment alone.

## Gallery verification

Verified the gallery working copy against the pre-gallery snapshot on codex/portfolio-cover. Compared the original archive with the result and matched all 61 photo IDs, display numbers, descriptions and source files. The postcard form and contact markup are unchanged. No new photos or external libraries are required.

- The new featured-sequence check failed against the old page, then passed for eight distinct approved frames. The package checks covered 7 pages, 296 local references, music, putting, and the preview server. Local HTTP requests for the page, stylesheet, script, and all 16 featured WebP variants returned 200.
- Desktop, 390px and 320px checks found the harbour, title and controls legible. The grid and contact sheet crop previews into consistent shapes. The viewer fits the complete picture. The index shows uncropped thumbnails and descriptions.
- The gallery keyboard regression passed opening, advancing, closing and restoring focus, with no console or page errors. Under reduced motion, a simulated failed shoreline request retained the previous selection and selecting the bamboo frame recovered. Removing the only saved photo in the filtered viewer returned to the empty selection. A concert postcard opened with Frame 25 selected.
- A pointer drag advanced the opening frame without opening the viewer. Pausing kept the frame still for longer than the six-second interval. A physical touch screen and the exact timing of pausing during a stalled decode were not tested. No changes deployed.

## Integration with the published portfolio

The redesigned editor accepts the previous homepage's photo and song links, including two featured songs outside the shuffle collection. It exports the photograph and message as separate 1440 × 1008 PNG files. Copy link omits the recipient and message. The TestFlight link sits above the Jimoa poster.

The integrated browser suite passed at 1440, 390 and 320 pixels in Edge using the locally available Playwright installation. It covered gallery selection, Back and focus restoration, saved-filter recovery, song retry, both downloads, shared links and the Listen link. Navigation without JavaScript passed at 320 pixels with reduced motion. The TestFlight link received pointer input above the poster at desktop and 390 pixels without horizontal overflow. Phone widths used browser emulation.

## Stories and places

Starting from 1aa144f, visitors should be able to read a sequence of photographs with an optional song, and find the same photos on a map. Use the site's approved photos, stable frame IDs and local music catalog. Locations are approximate public places. Never request the visitor's location or infer a personal itinerary.

1. Keep the original Jimoa app preview and TestFlight link on Work.
2. Stories should move by touch, buttons and keyboard, link to the matching archive frame, and pass that photo and song into a postcard. Invalid links should show a working default.
3. Map markers and a keyboard-accessible place list should lead to the same selection, photos and stories. Verify navigation history, responsive layouts, reduced motion, fallback navigation, private text handling and the existing gallery checks.

### Verification

The initial story check failed on the missing Photos link. The first working version covered four stories and eight places. The travel atlas below supersedes that layout.

Narrow map clipping and native link drag interference were reproduced, fixed and retested. Phone tests used emulation.

## Travel atlas

The map should give the photographs the strongest contrast. Use solid land and water colors, fine borders and a single tint for visited regions. Check the overview and zoomed map for texture, tile seams and coastline alignment on desktop and phone. Preserve filtering, wrapped panning and photo selection, including search when the map artwork is unavailable.

Each stop can show a key photograph without requiring a new gallery frame or a written story. Full-size viewing should return visitors to the same pin and filters. A photo from a different year must stay hidden when the year filter is active. Treat a single-place album title as a clue for untagged frames, check it against nearby dates and prefer direct photo evidence when a trip album includes several locations. Leave gaps visible when the only options are unrelated, private or uncertain.

The atlas occupies the full browser window. Visitors can explore directly, search by place or filter by year. The opening view leaves the details panel closed. Select a pin to open it. The previous place index is gone. Story links, the archive viewer and the postcard editor use the same stable frame IDs. Dotted lines connect photos in reading order only.

The public data combines David’s location notes, approved frames, album names and reviewed regional matches. Some photo locations are inferred from other photos on the same day. Approximate city centers keep the original capture points private. The local library report and decision export live outside the project. A place without a featured photo offers links to the three closest featured places, each labeled with its own location and date.
