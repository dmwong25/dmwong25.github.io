# Portfolio UX review

## November 27, 2026

| Visitor task | What the reviewer found | What to recheck |
| --- | --- | --- |
| Open a print from Home | Arrow keys changed the displayed print while Enter could open the previous one. | Move one print with the keyboard, open it, then use Back. The same print should be centered and focused. |
| Manage saved photos | Removing the last match could leave focus inside closed filters. | Combine Saved with a search, collapse the controls, and remove the match. Clear filters should receive focus and restore the collection when activated. |
| Find the app and meet David | On a 390px phone the Jimoa beta link and preview both started below the first screen. The About portrait followed repeated profile details. | Look for the beta link, the start of the preview and the portrait in their respective opening screens. Check that expanding the app details still exposes the full description. |
| Pick a song | The picker sat below the first screen on a phone. Keyboard focus could disappear when a library request completed or failed. | Draw a song, try again after a failed request, and draw a second song using the keyboard. |
| Follow a field note | The phone layout hid the reading context and the shoreline photograph had no direct route into the collection. | Check the article's reading time, open its photograph and verify the matching archive frame. |
| Navigate and recover | The wordmark's accessible name omitted its visible lettering. The local preview served a plain error for broken page links. | Check the wordmark, Contact and Back to top using the keyboard. Follow a nested broken URL and use the recovery page to return. |

The independent reviewer passed each journey above in the local Chrome preview. All seven pages fit widths of 320, 390, 768 and 1440px. On desktop and phone layouts, photo links opened the matching image, Escape focused its archive thumbnail, and browser Back restored the Home selection. The song picker also kept focus through failure, retry and a second draw. Phone widths were simulated in Chrome.

The browser regression command is `npm run check:ux`. For a later pass, start with the visitor journeys affected by the new work and add an entry for any new finding that merits a retest.

### Typography and color pass

The former homepage title used about 12px of negative letter spacing at 1440px. Narrow letters touched, while changes from dark teal to gray-green interrupted the route from Home to Photos. The revised site uses Radley headings, Source Sans 3 text, and a muted blue canvas. The active photograph keeps its original proportions and carries its caption on a warm paper mount.

The reviewer checked the rendered heading bounds on all seven pages at 320, 390, 768 and 1440px. At 390px the introduction measured 6.05:1 contrast and the mounted print title measured 10.11:1. Automated accessibility checks passed on all seven routes at 390 and 1440px, including the tested open and selected states. A low-contrast PwC label and a wrapping reel counter at 320px were fixed and independently retested.

### Editorial layout pass

The homepage separated David’s name from his introduction, and several interior openings repeated the same large headline and two-column layout. Home now sets the full name and introduction together above one photograph. The print title uses Radley italic, with its date and controls in upright Source Sans 3. Work keeps the project summary directly below the page title. Notes places the shoreline photograph between the two paragraphs of David’s account of learning photography.

The reviewer found two issues with doubled text. The homepage caption overlapped its controls at tablet widths, and the Listening heading could extend past its column. Separate grid rows for the caption and controls and a responsive Listening heading resolved both. The reviewer repeated all five frame selections and checked all seven pages at 320, 390, 768 and 1440px with enlarged text. The gallery, keyboard, Back navigation, contact links and song picker passed. The review used simulated viewports in local Chrome.

### Photographic folio

On the previous homepage, visitors saw a single image and small arrows, with little indication of what they could browse. Jimoa appeared in both the introduction and the leading Work link. The opening now puts David’s film-class background next to five directly selectable prints. The Work link leads to his role at PwC. A visitor can also flip the record sleeve, make a postcard from a photograph and song, and share that selection.

The reviewer selected each print using pointer, keyboard and touch in local Chrome. Opening a photograph and returning restored the selected frame. The record and postcard used the same active song. Portrait and landscape JPEGs exported at 1800 × 1200 and copied links reopened the exact pair. The reviewer found the postcard’s Close button extended past its panel with enlarged text. Allowing the header to wrap resolved it at 320 and 390px. Home and the dialog fit at all five tested widths from 320 to 1440px with doubled text.

The follow-up removed the filmstrip prompt and gesture tips, moved the next-song icon onto the sleeve, and shortened the postcard copy action to “Copy link.” The reviewer verified thumbnail and sleeve selection by keyboard and simulated touch, visible focus, JS-free navigation, and postcard export and sharing.

### Publication review

The Sony Alpha 6700 link on Listening returned an access-denied page in Chrome. The camera card now links to Sony’s ILCE-6700 specifications. Following the updated link from the phone layout opened the model’s specifications.

The reviewer exercised all seven routes, including recovery from a nested missing URL. Keyboard navigation, reduced motion, gallery selection, song picker retry, and postcard sharing passed. A shared photograph and song produced the same JPEG in a fresh browser session. Automated accessibility checks reported no violations on the tested desktop and phone layouts. A separate phone-width WebKit check covered navigation, recovery, the song picker and the 1800 × 1200 postcard export. Phone testing used browser simulations.

### Fullscreen travel atlas

The map first clipped the header on direct navigation and placed a seam across the relief. The new terrain uses Natural Earth polygon data and locally rendered detail tiles. The fullscreen layout removes the page index and moves search, year selection and navigation onto the map. Selecting a place opens a dismissible overlay. Its bounds are reserved when centering a pin or fitting a story. The first portrait overview showed only the Americas at 1141 × 1301. Widening the initial extent brought Asia, Australia and both Americas into view.

The local Edge suite exercised the story reader, map links, dragging, detail tiles, empty search, blocked base imagery, year filters, panel dismissal, nearby photographs, postcards and gallery return links at 1440, 390 and 320 pixels. The reviewer checked the concert photo and both the Iguazú and Hakone story maps at those widths and 1141 × 1301. Phone layouts used browser emulation. The offline review page was tested separately with synthetic data, including saved choices, a manual addition and a selected-only export.

### Flat map and location photographs

The revised map uses flat water, land and visited-region colors. The reviewer found no visible terrain texture, grid or tile seams at overview and detail scales. Zooming twice with Vienna open on a phone previously moved its marker under the toolbar. Button and keyboard zoom now keep a visible selected pin in the available area, while pointer zoom retains its original anchor. Hidden markers also clear their selected state.

The local Edge checks passed at 1440, 390 and 320 pixels, including regional filtering, year-specific photo fallback, the full-size photograph dialog and Escape. The reviewer verified the Capitola link in both directions between the map and the gallery and checked the Berkeley cover at all three widths. Mobile checks used emulated viewports.
