# Phase B · Editor shell and canvas

**28 December 2026 · Review checkpoint**

From the workspace, choose **Open editor**. The desktop view uses the original Landing home template. The login illustration remains separate from the editor. Use [the launch instructions](../README.md) to run the stack.

![Desktop editor](screens/editor.png)

[Dark navigator](screens/editor-dark.png) · [Mobile layout](screens/editor-phone.png) · [Mobile drawer](screens/editor-drawer.png) · [Source tray](screens/editor-code.png)

## What to try

| Task | Expected behavior |
| --- | --- |
| Switch templates | Select Home, Contact us, Blank page or Page not found. The 404 design is a valid template. The address bar, sections, iframe, layer tree and inspector follow the chosen page. |
| Inspect a page | Choose a section, a Layers item or a rendered element. The outline, breadcrumb path and read-only Style, Content and Advanced tabs update. Use the arrow above the tabs to choose the parent. |
| Browse the catalog | Use Library and its search field. This checkpoint lists 79 resolved components, 176 sections, 18 blocks including the nine approved extras, and five style names. Entries are for discovery. Insertion, styling and preset compilation have separate phases. |
| Change panels | Hide the right rail to move Inspect to the left. Resize the panel edges with a pointer or focus them and press the left and right arrow keys. On a narrow screen one modal drawer opens at a time. Escape returns focus to the opener. |
| Use the navigator | Open Layers, then use Float navigator. Drag its header, resize the lower corner or dock it. The layers shortcut is Ctrl+Shift+L or Cmd+Shift+L. |
| Try responsive sizes | Select Desktop, Laptop, Landscape, Tablet or Mobile. Select the same one again to return to fluid width. Fit preserves the requested viewport width. The zoom menu offers manual 10% through 100% steps. |
| View current markup | Use the lower-left code icon or Ctrl+E. Switch between HTML and computed CSS. The tray is read only. Browsers may reserve some shortcuts. |
| Preview | Choose Preview. Escape or Exit preview returns to the editor. The Contact navigation link opens the supplied Contact page. External navigation is blocked. View options also provides fullscreen, a separate preview tab and reload. |
| Test themes | Select View options, then Light, Dark or System. The template retains its own Bootstrap theme. |
| Check saving | Save options identifies the template. Saving, undo, redo, designer mode and ZIP export remain unavailable until their respective implementation phases. Ctrl+S reports that the current template has no changes to save. |

## Verification

The following checks ran in a Linux workspace using Node.js 24, MongoDB 7.0.26 and Chromium 158. The production run used Vite output, Nginx 1.26.3 with local service addresses and paths, Express and a real MongoDB process. The launchers target Docker Compose v2. A separate development run used Vite's proxy. See [the engine contract](ENGINE.md) and [the Phase A API contract](PHASE-A.md#http-api).

| Check | Evidence |
| --- | --- |
| Backend suite | 9 passed. Accounts, session rotation, input checks, request limits and separation of owner records |
| Frontend unit suite | 5 passed. Auth validation, fit calculations, five viewport widths and ten manual zoom levels |
| Browser suite | 12 passed. Four account scenarios and eight editor scenarios covering iframe isolation, page changes, stale requests, search, zoom, panels, shortcuts, navigation, preview, fullscreen, corruption and retry |
| Visual review | Sign-in, workspace, light editor, dark navigator and phone-sized canvas. Responsive assertions include 320, 390, 768, 1024 and 1440 pixels. Phone and tablet checks used Chromium viewport sizing. |
| Startup and persistence | Clean npm installs, production build, runtime-only backend install, local restart of the API and database, continued account access and a persistent upload directory |
| Deployment | Compose v2.39.4 configuration with defaults and sample settings. Shell startup script syntax checked. Docker Engine and Windows were unavailable, so image builds, container health transitions, real named-volume mounts and the batch file remain unverified. |

The first browser run caught a mobile focus-restoration problem and a test that tried to read an invisible document title as rendered text. The drawer now restores its opener explicitly, and the test reads the iframe document title. Both passed on rerun.

To reproduce, run the [installation and testing commands](PHASE-A.md#repeat-the-checks) from a fresh extraction. The full Playwright suite creates disposable accounts, so use a test instance. A shared IP limit covers sign-in and registration. If repeating the full suite many times, allow the rate window to reset.

## Known boundaries

Only four public, read-only starter snapshots are mounted. The other templates remain in the original inventory for Phase E. The supplied Landing stylesheet, local Inter fonts and Line Awesome icons load independently of React. Original script execution, external maps, CMS services and form submissions are disabled. The original Contact map uses a local explanatory fallback. See [asset provenance](LICENSES.md).

Phase C will implement drag and drop, resize and move, rich-text editing and history. The property controls, persistent page management, media operations, writable source editor, export and external providers remain scheduled in [PARITY.md](../PARITY.md).
