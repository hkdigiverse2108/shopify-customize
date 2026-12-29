# Phase D review

**29 December 2026** · This checkpoint covers the inspector and component controls. Follow the [startup instructions](../README.md#run-on-windows-macos-or-linux), sign in and choose **Open editor**. The editor starts on a copy of the Landing home page. Keep this tab open while testing. Reloading or changing pages discards edits after confirmation.

## Five-minute walkthrough

1. **Responsive typography**. Select the headline. In **Style → Design**, enter 52 for font size and press Enter. Change the width menu from **All widths** to **Below 768** and enter 32. Switch the top toolbar between desktop and mobile. The desktop should retain 52 px.
2. **CSS and history**. Return to all widths. Under **Style → Rules** add the two lines below to the existing declarations. Apply and undo once. Both new styles should disappear together. In **Theme**, filter the colors for “primary” and edit that variable. Theme changes affect this page. The editor theme stays separate.
3. **Content and advanced settings**. Change a heading level, edit its text and give it an ID. Under **Advanced**, enter a class and press Enter. Select an animation and replay it. Open **Page settings** to edit the document title, description and keywords. Use the bottom source tray to inspect the head.
4. **Components**. In **Library**, search for “Slider” and click to insert. Set two slides per view, 12 px between them and current slide 2. Open **Preview**, click the forward arrow, then exit. The editor should show slide 2 again. Try **Select Input** to change options, **Tabs** for paired entries, or **Chart.js** for values and labels.
5. **Media and vectors**. Select an image and toggle its link. Insert **Svg Image**, open the icon picker and search for “air freshener”. Try **Font Icon** and search for “coffee”. Select a section using **Layers** and edit its background, overlay and dividers.
6. **Small screens**. Open the properties drawer, make a change, close the drawer and undo. The canvas should keep the same element selected.

```css
text-shadow: 1px 2px 3px #222;
opacity: 0.8;
```

## What is available

| Area | Behavior |
| --- | --- |
| Inspector | Edit fields from the active component and the common registry. Inputs validate on selection, Enter or blur. CSS declarations apply together. Invalid input leaves the previous page state intact. |
| Styling | Style one element or a shared class. Apply a state and breakpoint, or write inline styles for the normal state at all widths. Reset individual overrides. The generated CSS appears in the source tray. |
| Catalog | The inspector resolves 79 palette entries. Additional matchers cover internal elements, including table cells. SVG paths load from the packaged Line Awesome catalog on demand, with 36 built-in entries available as a fallback. The font menu includes 1,292 Google family names plus system stacks. |
| Interactive previews | Chart.js and the packaged Lottie sample draw locally. Swiper runs on temporary slide copies during Preview. Animation, tabs and accordion interactions run through the host engine. |
| External sources | Google Maps, OpenStreetMap, YouTube and Vimeo support opt-in isolated previews for recognized sources. Other providers retain validated configuration and a placeholder. The form sandbox prevents PayPal transactions. Google Fonts and external image or video URLs may contact the chosen host. |

## Boundaries

- The inspector edits the current DOM. Account data persists. Page storage, reusable blocks, file operations and the media gallery await Phase E.
- Only the packaged Lottie sample is enabled. Dynamic provider HTML, general oEmbed lookup, external scripts, remote background video players and payment submission stay inactive. The backend proxy, plugin work, full code editor, generated-site ZIP and AI assistant belong to later work.
- The source tray is for inspection. The project ZIP contains the BlockNest source. Byte-for-byte equivalence to every original page, dynamic widget or script has not been established. The safety changes, local placeholder assets and host-rendered previews affect some markup.
- Docker Desktop, actual container builds, Windows startup, other browser engines and live third-party provider responses require separate verification.

## Verification

**57 tests passed from a fresh ZIP extraction on Linux.** The browser tests ran against a local production build with Express, Nginx and MongoDB, with a separate Vite harness for the engine. Nginx used local service addresses and filesystem paths. All third-party checks used local fixtures or validated URLs.

| Check | Observed result |
| --- | --- |
| Install and build | Fresh `npm ci` in both packages, Vite production build and production-only backend reinstall passed. Rollup removed two misplaced annotations in Zod during the build. |
| API and unit tests | 9 backend tests and 11 frontend tests passed. |
| Browser | 37 Chromium tests passed, including 14 Phase D cases and the existing account, catalog, editor and drag-and-drop coverage. The registry case also exercised at least 287 sample field inputs and checked source restoration after edits. |
| Startup | Compose configuration validation passed with defaults and the sample environment. Shell syntax validation passed. Docker image startup and the Windows launcher remain untested. |
| Local restart | The authenticated account and a test file in the upload path survived a database and API process restart. This verifies the local paths only. |

The [property workflow tests](../frontend/tests/properties.spec.js) exercise the inspector through the production shell. The [component registry test](../frontend/tests/property-engine.spec.js) mounts the engine through Vite in a separate sandboxed test iframe. It inserts every palette component, verifies its property model, edits a common title, undoes and redoes that edit and checks exact restoration after undoing insertion. It also validates accepted and rejected URLs for all 27 presets and the generic embed. These checks sample component-specific behavior. They do not exhaust every setting combination.

To repeat the checks, start the app at `http://127.0.0.1:8080`, then run these from the extracted `new-app` directory using Node.js 24. The backend tests use an isolated MongoDB process. For an offline MongoDB binary set `MONGOMS_SYSTEM_BINARY` to its executable path. Browser tests create temporary test accounts, so use a development database.

```sh
cd backend
npm ci
npm test
cd ../frontend
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The original [approval record](../PARITY.md#review-record), [engine interface](ENGINE.md) and [license inventory](LICENSES.md) are included.
