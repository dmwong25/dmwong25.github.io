# Portfolio audit and iteration

November 8, 2026. The audit covers the local portfolio preview on `codex/portfolio-cover`, based on `9860491` plus the homepage and postcard changes. It covers all six main pages and the missing-page route. Source review covers layout, links, heading order, accessibility basics, metadata, and asset delivery. Browser review covers the main visitor paths at 390px, selected paths at 320px, and desktop samples.

## Page findings

| Page | Observed before this iteration | Action |
| --- | --- | --- |
| Home | The concert cover gives the site a recognizable image. PwC and Jimoa are easy to reach. The postcard entry was lower on the page, away from the cover photo. | Added a cover action that opens the editor with the concert photograph selected. |
| Work | PwC and Jimoa links reach their intended sections, including at 320px. The P-5C homepage date disagreed with the repository description. | Corrected the date on Home and Work to 2024. Individual project ownership still needs David's details. |
| Photos | Year plus search narrowed 61 photographs to 27 and then one. Clearing filters restored 61. At 320px, the scaled postcard text was hard to read, and the gallery-to-editor jump took a long time. | Added readable recipient and message text, a nearby preview control, an edit link, and direct jumps between the archive and editor. |
| About | The portrait and experience timeline fit the 390px layout. Contact and links to professional work provide clear next steps. | Retained the existing content and structure. |
| Notes | The film entry links to its photograph and the cameras page. A single short entry covered only one part of the portfolio. | Added a short account of how the postcard uses the full photo and a thumbnail stamp. Its link starts a card with the harbour photo. |
| Favorites | Keyboard shuffle returned a track and retained focus. Camera cards fit the mobile layout. | Retained the picker and recommendation layout. All eight distinct external artwork URLs responded successfully during the audit. |
| Missing page | The live site returned the designed page with HTTP 404. A missing navigation in the local preview returned plain text. | The preview now serves the designed page with HTTP 404 for missing HTML navigations. Missing asset requests keep the plain 404 response. |

The repository describes P-5C as a Spring 2024 project. [P-5C repository](https://github.com/dmwong25/p-5cevents)

## Implementation order

1. Fix the narrow-phone postcard path. The 320px canvas measured about 220px wide. The message now has a 16px reading copy, and Preview message moves focus to the message side. Archive and editor links use an immediate jump.
2. Make the new feature easier to find. Cover and Notes links open a card with the relevant photograph. The selected photo ID in the link is validated against the existing gallery inventory.
3. Improve content accuracy and depth. The Work date agrees with the project source, and the new note explains a real design choice in the portfolio.
4. Match the local missing-page experience to the deployed site and exercise it through an actual missing route.

## Verification

- The project checks passed on seven pages, 271 local links and assets, 61 photo anchors, image dimensions and responsive sources, the 270-song collection, and preview-server behavior.
- All six main pages passed source checks for heading sequence, skip links, descriptions, canonical URLs, sitemap entries, and social image metadata. The two new postcard links reference real gallery IDs.
- The live homepage, P-5C repository, MusicMap repository, Itara site, and Jimoa TestFlight landing page responded with HTTP 200. The TestFlight check covered the landing page.
- A missing nested route on the running local preview returned HTTP 404 and the designed recovery page. The server check also exercises missing assets, malformed URLs, and path containment.
- At 320px, the cover link opened Frame 25 in the editor. Edit reached the photo selector, Preview message focused the message side, and the text copy showed the recipient and message. Back to the photo archive returned directly. The gallery viewer carried Frame 01 into the editor and both PNG save links appeared.
- The Notes link opened the harbour photo in the editor. The updated P-5C date appeared on Home. The nested missing route showed the recovery page, and its Home link returned to the homepage.

## Next steps

1. Confirm both PNG saves in a browser that exposes completed downloads. Check a portrait and a landscape, both paper sides, and a long message. The preview confirms export preparation and the save controls.
2. Add a specific contribution and outcome for the team projects when David has details that can be shared. The PwC example already provides a useful model for the level of specificity.
3. Measure the gallery on a high-density phone under a constrained connection before changing its image sizes. The 61 full-size image references total about 15.9 MiB, and the actual transfer depends on the responsive sources chosen and how far a visitor scrolls.
