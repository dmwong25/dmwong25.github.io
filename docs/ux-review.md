# Portfolio UX review

## December 11, 2026

### Photography, motion and interaction

Reviewed local changes on `codex/photographic-motion` from `2a0e98c`. David wanted a more distinctive experience while keeping the photographs, simple typography and direct navigation. The public photo selection and stable links stayed intact.

| Visitor task | Observation | Change and retest |
| --- | --- | --- |
| Explore from Home | The phone cover filled the first screen. A swipe gave no feedback until release. | Explore, the viewfinder, the photo strip and Pair a song fit at 320px and in landscape. A held swipe previews the adjacent print. Escape cancels the drag or restores the title. A canceled drag while a linked cover was loading initially left the wrong image. A delayed request now ends on the matching photograph, caption and URL. |
| Find a project or personal interest | The project index took up much of the first phone screen. Returning to an interest could lose the selected tab. | The compact index exposes the first project earlier. Each project is a focus target, and the desktop index follows reading progress. Music, Photography and Golf restore on reload. Older links to listening and golf remain usable. Search uses the original project marks. |
| Browse photographs | The archive offered subject, year and text filters. A failed full image left the viewer empty. | Five labeled color filters use 61 samples from the approved thumbnails. The first review found the strip easy to mistake for decoration, so it now says “Browse by color.” Filtering, changing layout, viewing the next filtered print and clearing filters preserved the order and frame numbers. With a blocked full image, the matching preview stayed visible and retry succeeded. |
| Follow a story | Prints shared a uniform background, and the last chapter could wrap onto a row by itself. | The mount and progress line follow each photo’s color. Swipe, keyboard, map clusters and trip links worked with both portrait and landscape photos. The chapter list uses balanced rows at intermediate widths and horizontal scrolling on phones. |
| Try a photograph in another form | Notes offered two fixed treatments. Changing postcard sides instantly replaced the preview. | The Notes slider reaches both endpoints and intermediate positions. Match photo paper changes with the print. A quick sequence of turns ends on the requested side. Shared links omit the note and recipient. Both PNG exports measured 1440 × 1008. |
| Return to a song | Drawing a new song replaced the last choice. External artwork could be unavailable. | Selecting any of four recent picks restores the song and correct postcard link. The next draw continues the shuffle. Blocked artwork falls back to a record label or a typographic cover. |
| Navigate with reduced motion | A trial page transition produced browser errors during fast navigation. | Native links remain in control. Motion is limited to individual elements. Reduced motion skips drag previews, turns and animated reveals. About’s album, the phone menu, project links, keyboard search, direct photo links and nested 404 recovery all worked. |

The contact footer uses Pacific time for its light and responds to a pointer with a single ripple. The typefaces load locally. The reviewer verified the footer spacing and the core navigation with external requests blocked.

At 390px, blocking both sizes of a photo showed a retry message. Allowing requests and retrying restored the full image. At 1440px, a simulated thumbnail error during the full image reveal left the photograph and Zoom available without a stale loading notice. Across the 61 matched papers, the lowest calculated contrast between the paper and primary ink was 7.82 to 1.

### Verification

The Windows checkout used Node 24 and the repository scripts through a local npm CLI. `npm run check` passed for eight pages, 385 links and assets, 61 photos and 270 songs. `npm run check:ux` passed at 1440, 390 and 320px in Edge. Additional checks covered 568px landscape, tablet and intermediate widths, WebKit at 390px, reduced motion and pages with scripts disabled. The phone checks used browser emulation. Axe reported no violations under the WCAG 2.0 and 2.1 A/AA rules tested at 390 and 1440px on the eight page routes, open search and open gallery filters. These checks do not establish full accessibility conformance.

The separate Pstack viewer smoke test initially landed on the map because it starts at the legacy bare archive URL. All four checks passed in a temporary copy using `/archive.html#photo-archive`. The installed skill stayed unchanged. Local recordings and stills are in `.local/photo-review/motion/`, excluded from publication.

## December 9, 2026

### Selected work logos

The three illustrated placeholders on Home now use PwC’s current logo, Jimoa’s approved app icon and MusicMap’s original wordmark. The reviewer checked Edge at 320, 390, 768 and 1440px and WebKit at 320 and 390px. The logos stayed legible and each link announced its project name once. Keyboard, click and simulated touch reached the matching Work sections.

### Site navigation and mobile controls

David’s phone showed blue emoji in place of the diagonal arrows on project links. This pass removed the arrow characters from the pages and generated controls. The homepage uses six photo previews and separate artwork for PwC, Jimoa and MusicMap. The introduction uses David’s requested wording, “photographer in the Silicon Valley.”

| Visitor task | What the reviewer found | Retest |
| --- | --- | --- |
| Move between pages | The fullscreen map had no direct route to Work, About, Notes, Favorites or Contact. | The map opens the same menu as the other pages. Escape returns focus without closing the place. Contact and Back preserve the selected map view. Direct links clear the sticky header. |
| Browse on a phone | At 611px the map menu hid part of Search. The five-photo trip also ran behind the header. The Map tab was only 25px wide at 320px. | Search and all five photos cleared the header from 320 to 1440px, including 611 and 667px in landscape. Map now has a 44px square target. |
| Recognize an action | Pick a song opened the cover pairing dialog. Project rows and photo controls used generic arrows. | Pick a song now opens Favorites. Pair a song stays with the cover. The reviewer selected all six previews by touch and checked Home, End and the keyboard controls. The new project rows led to their matching sections. |
| Find a project or photo | Looking for an exact page section, print or place required knowing the page first. Escape in a filled search field initially left the dialog open. | Search found Jimoa, Hakone and Frame 31. Keyboard selection and a single Escape worked, including focus restoration. Automated checks verified all 61 display numbers, 103 named map stops and 10 Favorites entries. |
| Move around the gallery | From Frame 31 on a 390px screen, Filters were roughly 3,350px above and Postcard was roughly 4,146px below. | The compact shortcuts opened the existing controls. Closing Filters returned to Frame 31. The Postcard shortcut preserved a draft. Both spellings of Iguazú and the Capitola cover matched the expected photos. |
| Return from a full photo | Back returned to the correct map or story but left keyboard focus on the document. | Back returned focus to the story photograph and the Capitola map photograph at desktop and phone widths. |
| Find a useful link | Work and Notes repeated introductory copy and the photo reader repeated the introduction and dates. Broken links led to just three destinations. | The shorter pages retain the project, camera, music, map and postcard links. The reviewer followed About’s project links and navigated all seven recovery links by keyboard. |

The integrated source checks passed for eight pages, 361 local links and assets, 61 gallery photographs and 270 songs. The full browser suite passed at 1440, 390 and 320px in Edge, including the script-free fallback, touch emulation and reduced motion. A separate WebKit check at 390px covered Home, the project links, menus, search, gallery shortcuts and the map menu. The phone checks used browser emulation. Node ran the package checks and the reviewer used the bundled Playwright installation because npm was absent from the shell path.

### Atlas and photo links

Reviewed the local changes based on `516f3bf`. The goal was to make it easy to explore a photograph, return to it, and follow related places and projects without losing context. All checks used local pages and existing public photos.

| Visitor task | What the reviewer found | Retest |
| --- | --- | --- |
| Open a photograph from Home | At 320px the caption link was clipped to one pixel. The 390px layout also hid the link. | A simulated tap opened the selected frame at both widths. Back restored the caption focus, reload kept the frame, and the concert cover link opened the matching song pairing. |
| Explore a shaded region | Australia did not respond to a tap. Reload discarded the Cayman Islands selection, and closing a place left a link that reopened it. | Clicking or tapping Australia selected the region. Dragging across it panned the map. Region and year links survived reload and Back, and a closed panel stayed closed on reload. Invalid filters recovered to the overview. |
| Discover a photograph on the map | A nearby-place list could hide the clear button. At phone widths, a photo could cover the date and title. | Clear filters stayed available. Three consecutive draws showed different California places with photographs from 2024. The reviewer confirmed separate photo and text columns for Santa Monica, Capitola and Hakone at 320 and 390px. |
| Follow a project or photograph | Deep links to Work left the project index far above the phone viewport. Related stories and locations were hard to reach from the interior pages. | Keyboard activation returned focus to the project index. About linked to the film note and cameras, Notes opened the Hong Kong story, and Favorites opened the concert photo and San Francisco map view. A nested missing URL showed the recovery page. |

The static checks passed for eight pages, 342 local links and assets, 61 photos and 270 songs. The full Playwright suite passed in Edge at 1440, 390 and 320px. The phone widths used touch emulation and reduced motion. The checks ran with Node and the bundled Playwright installation because npm was unavailable on the shell path.

A portrait tablet check at 768 × 1024 found no toolbar collisions. On landscape phones the place name originally sat below the photo, out of view. The tighter layout showed the name and date immediately for Hakone, Santa Monica and Los Angeles at 844 × 390 and 667 × 375. The Los Angeles nearby-place strip also extended under the detail panel at the smaller size. After the fix the reviewer measured a 12px gap and scrolled through the remaining places.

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
