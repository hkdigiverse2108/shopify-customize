# Phase C · Editing a page

**28 December 2026 · Test checkpoint**

The four starter pages open in an isolated, live Bootstrap 5 canvas. Their original files stay unchanged. All edits live in the current tab until you leave, reload or close it. A dot beside the page name indicates changes. The Save drawer explains the current limitation.

[Run BlockNest](../README.md) · [Feature inventory](../PARITY.md) · [Engine interface](ENGINE.md) · [Licenses](LICENSES.md)

![BlockNest with a selected heading and the component library](screens/c-start.png)

## Five-minute review

1. Sign in and select **Open editor**. Start with Home. Open **Library**, then drag **Image** to the lower edge of the heading. The line shows the insertion point. Release over the page or press Escape to cancel. On a small screen open the left drawer and tap a component.
2. Drag a corner of the new image. Use **Undo**, **Redo**, **Move up** and **Move down**. Click **Duplicate element**, then **Delete element**. Cancel once before confirming. Undo should restore the same sibling order.
3. Double-click the heading, type a new title, select part of it and try **Bold** or **Insert link**. Use an anchor such as `#contact`. Enter adds a line break. Finish with the check mark or click elsewhere. Escape cancels the active text session.
4. Use **Insert element** for **Before**, **Inside**, **After** or **End**. Inserting a heading inside another heading should be rejected. **More element actions** offers basic inner HTML and manual translation on eligible text elements. The translation dialog accepts your replacement text.
5. Open **View options** and try **Designer mode** to place an element at an absolute position. Turn it off to return to normal document flow for subsequent drops. Try the zoom control at 50% and scroll the page.
6. Press **Ctrl+Shift+S** and choose **Blank section**, or pick a section template. The default end position is immediately before a top-level footer. Components and blocks default to insertion after the selection.
7. Open **Preview**, then **Exit preview**. Your changes remain. Return toward the workspace and choose **Keep editing**. The page should remain unchanged. Choose **Discard changes** when finished.

[Drop marker](screens/c-drag.png) · [Text toolbar](screens/c-inline.png) · [Image resize](screens/c-image.png)

## Shortcuts

| Action | Keyboard |
| --- | --- |
| Undo or redo a completed gesture | Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z |
| Cancel current drag, resize or text session | Escape |
| Request removal of the selected element | Delete or Backspace outside text fields |
| Add a section | Ctrl+Shift+S |
| Show source or navigator | Ctrl+E or Ctrl+Shift+L |
| Show current save status | Ctrl+S |

Command can replace Ctrl where the browser delivers the shortcut. Native typing history stays local while editing text. Some browsers reserve key combinations. Toolbar actions provide alternatives.

## Verification

**43 tests passed from a fresh ZIP extraction.** The application ran on Linux with Node.js 24, a real MongoDB 7.0.26 process, Express and Nginx. Local paths and service addresses were used in the proxy configuration. The browser was Chromium. These results apply to this release's code and dependencies.

| Check | Observed result |
| --- | --- |
| Installation and build | Fresh `npm ci` in both packages, `npm run build` in the frontend and a production-only backend reinstall passed. Rollup removed two misplaced comment annotations in Zod. |
| API and unit tests | `npm test` passed 9 backend checks and 11 frontend checks. |
| Browser | `npm run test:e2e` passed 23 tests, including 10 editing workflows, the 273-entry catalog test, four account tests and eight shell tests. A separate four-run check reproduced the delayed release timing and passed after the cancellation fix. |
| Restart | The account, session and test file in the upload directory remained accessible after restarting the local database and API. This check covers process restarts only. |
| Launch configuration | `sh -n start.sh`, `docker compose config --quiet` and validation with `.env.example` passed using the Compose v2 CLI. Container builds, health transitions, managed volumes and Windows startup still require verification. |

The tests exposed and helped fix a lost pointer when hiding the move toolbar, zero-height selections during image loading, rejection of safe markup, empty IDs in an upstream pricing section and an unwanted insertion after Escape. The editor also uses a discard confirmation before an in-app route change.

Use the [test commands](PHASE-A.md#repeat-the-checks) on a disposable database. The browser tests create temporary account records. Run the full suite once per fresh API process or allow time for the credential rate window to expire. The browser catalog test starts a temporary Vite server on loopback and imports source modules from it. The remaining browser tests use the running app.

- [Editing tests](../frontend/tests/editing.spec.js) cover real pointer movements, resize and cancellation, history, markup, keyboard operation, navigation, desktop zoom, a phone-sized viewport and preview.
- [Catalog test](../frontend/tests/catalog.spec.js) constructs 79 components, 176 sections and 18 blocks in an isolated browser document. It checks placement, IDs after copying, removal and restoration for each entry. Visual review and external provider behavior require separate tests.
- [Unit tests](../frontend/test/editing.test.js) cover the history limit and checkpoint, all eight resize directions, matching order, child restrictions and catalog consistency.

## Boundaries

- The inspector and source tray are read only. The manual HTML dialog accepts basic text markup and safe links. Arbitrary styles, scripts and embedded frames are excluded. Inline formatting uses Chromium's native editing commands. Other browser engines and physical touch devices still need testing.
- The editor uses local assets and inert provider placeholders. Scripts, live external widgets and form submission remain disabled inside the frame. Some templates need their original supplemental CSS or provider data to match the upstream appearance. The separate upstream archives remain the reference for future comparisons.
- Phase D covers property inputs and component-specific behavior. Phase E covers persistent page and reusable content, additional page templates, media and full section and block management. Phase F covers editable source, downloadable site archives, AI and plugin delivery.
- The source ZIP includes Compose, launchers, lockfiles and licenses. The Docker daemon and Windows launcher have not been tested on this Linux host. Use the [Docker checklist](PHASE-A.md#repeat-the-checks) on a machine with Docker Desktop or Docker Engine.
