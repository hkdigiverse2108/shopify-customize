# Website administration update

Browser checks covered account creation, editor entry, owner sign-in on a separate local website, product photo upload, COD charges, orders packed and shipped, disabling COD and logout. The exported Express website opened the shipped order on a mobile viewport. The server isolation test passed for two creators and separate folders. Live Razorpay, live GitHub and Windows were not tested in this update.

The following sections record historical builds. See README.md for current startup and admin instructions.

# BlockNest GitHub Studio verification

Updated 30 December 2026. The first section records the GitHub Studio checks. The later tables include checks from earlier versions of the same project.

- The local Node launcher ran on Linux with Vite on localhost port 5173, Express on port 4000, a persistent MongoDB replica set and a separate release server on port 8081. Chromium completed private owner setup, a subsequent reset, sign-in and editor access.
- The browser imported a MERN ZIP with a React counter, CSS, a server module and an excluded .env. The sandboxed button updated, the server file was visible in the source viewer, and no .env was exported. A second literal JSX file became an editable heading. Live JSX updated while typing.
- An isolated GitHub API test double connected the real editor to a disposable local Git repository. Adding an existing URL, selecting the default branch, reviewing files and committing preserved a hand-written file. An identical second review showed no changes. An outside commit triggered a conflict before a further push. The test used no real GitHub account. Live GitHub login, new private repository creation, empty repository initialization and branch creation still require an account test.
- The generated project from the test commit built and prerendered with Vite. Its Express server answered health and product requests on port 8090. The new heading and interactive imported React counter worked on both ports 8090 and 8081. Installed dependencies were reused. Both editor lockfiles passed npm ci dry runs.
- The copyable prompt lists 280 IDs. The browser previewed its two-page example, created the pages and undid that creation. It also restored a generated ZIP into editable pages in the original workspace and undid the import. Custom block IDs and existing media depend on the original workspace. A third-party AI provider was not used in these checks.
- On Windows, verify start.bat and connect-github.bat with your own configuration. Avoid pasting access tokens into chat. Operator credentials, test doubles and test databases are excluded from this archive.

## Earlier local studio checks

Modified on 29 December 2026. The historical inventory below describes earlier checkpoints. See [the setup guide](README.md) for the current behavior and [change inventory](docs/CHANGES.md) for the file list.

| Phase | Available locally | Checks during development |
| --- | --- | --- |
| 1. Design schema and generator | Versioned page tree, existing iframe commands, migration, source viewer, React and full-stack downloads | Round-trip, duplicate, save, reopen, JSX generation, build and prerender. The downloaded frontend reached checkout through the exported Express server. |
| 2. Products and bindings | Product images, variants, stock, visibility and seven store components | Published a face wash with two sizes and a local image. Inserted product list and details, saved and reopened them. Inspector price changes reached the open site. |
| 3. Admin | Owner access, catalog, metrics, order details, filters, CSV, customers, low stock and payment settings | Checked signed-out redirect, owner reset and sign-in, order detail and payment settings. CSV and all filter combinations were not separately exercised. |
| 4. Checkout | Guest and customer carts, server quotes, COD, Razorpay test integration, stock transactions and optional email jobs | Placed local COD orders, checked stored totals, changes during checkout, disabled COD, repeat submission, cancellation and simulated signed webhook retries. External payments and email delivery remain untested. |
| 5. GitHub | App authorization, repo and branch controls, review, conflict checks, protected paths and non-forced Git updates | Local file manifest and change detection tested. No live account connected or remote commit made. |
| 6. Publishing | Local server, release history, log and rollback | Tested red to blue after Push, a second release and rollback. Local hosting only. No remote pipeline provisioned. |
| 7. Upload | Sanitized HTML and CSS, source ZIP checks, JS and React custom blocks with primitive props | Imported HTML and TSX together. Checked the editable heading, isolated preview, published custom block and rollback. Other source formats were not each tested in a browser. |
| 8. AI Generate | Structured site proposals and targeted follow-up edits with preview, acceptance and undo | Tested provider response validation with fixtures, invalid responses and the unconfigured state in Chromium. No real AI model invoked. |

## Reproducible checks

- From backend, **npm test** passed 33 tests, including transaction and payment cases, against disposable MongoDB instances.
- From frontend, **npm test** passed 20 tests. **npm run build** completed with bundle-size and dependency annotation warnings.
- From frontend, **npx playwright test tests/catalog.spec.js** passed insertion, cloning, removal and restoration across 86 components, 176 sections and 18 blocks. This verifies DOM operations, not every widget interaction.
- Additional manual and automated Chromium checks used built files served by Nginx, Node, Express and a disposable MongoDB 7 replica set. The setup guide walks through the equivalent local flow.
- Docker Compose YAML was parsed. Docker Desktop, fresh image downloads, Windows startup scripts and upgrades of a real user database were not run here. Back up both volumes before upgrading.
- This is a local single-store build. It has no public endpoint by default. No production credentials, customer records or demo orders are included.

---

# BlockNest | Editor parity and acceptance plan

**Store Stage 1 · Database and owner/customer login** — [Setup and acceptance checks](docs/STORE-STAGE-1.md). Previous phases describe historical access rules. Public registration now grants customer access only.

**React export update · 29 December 2026**

Modified from the Phase F Node Structure archive. [React export and SEO](docs/REACT-EXPORT.md) adds component source generation, same-folder export, prerendering, metadata, crawl files and optional consent-controlled PageView. The Phase F results below describe the earlier checkpoint.

**Phase F · Ready for review · 29 December 2026**  
**Deliverable** · Edit HTML and CSS, export a site and use optional AI and provider tools. [Start the app](README.md) · [Phase F checklist](docs/PHASE-F.md) · [Engine](docs/ENGINE.md)

The target is the standalone VvvebJs visual website builder in the supplied archives. A user should be able to drag a section onto a Bootstrap page, edit its content and styling, save it, sign back in, reopen it and export it. The reference has no Shopify publishing service or store backend. Product, checkout and customer screens are editable template pages.

[Decisions](#decisions) · [Phases](#phases) · [Editor workflows](#editor-workflows) · [Keyboard](#keyboard) · [Scripts](#scripts) · [Components](#components) · [Inputs](#inputs) · [Sections and blocks](#sections-and-blocks) · [Pages](#pages) · [Endpoints](#endpoints) · [Checks](docs/CHECKS.md) · [Licenses](docs/LICENSES.md)

| Measured in the source | Baseline |
| --- | --- |
| File inventory | 471 editor files and 947 landing files, excluding Git internals |
| Editor scripts | 35 external script tags with local files, 2 inline scripts, 9 commented script references |
| Components | 115 registered IDs, 80 palette entries, 79 resolved palette entries, 36 internal or unlisted definitions |
| Input definitions | 31 specialized controls and a common input base |
| Content | 176 sections in 21 groups, 9 active blocks, 5 style declarations |
| Pages | 51 default pages, all present, plus 3 new-page choices |
| Registry checks | 9 isolated checks passed and 2 discrepancies reproduced in the original code |

**How to read this file.** “Loaded” means the built shell references a script outside an HTML comment. “Registered” means its definition was collected by running the original registration logic with browser dependencies stubbed. “Listed” means the ID is in a sidebar group. None of these labels guarantees a working browser interaction. The review record below tracks implementation by phase. Each phase needs a test record and explicit approval before the next phase.

## Decisions

The active editor scripts remain the baseline. This revision records the approved recommended additions. Openverse search, extra Landing blocks and inspector CSS controls are included. Phase F adds validated HTML and CSS source editing.

| ID | Optional choice | Decision and effect |
| --- | --- | --- |
| O1 | TinyMCE | Off. Would replace the built-in inline toolbar. Distribution absent and its upload handler is missing. |
| O2 | CKEditor | Off. Its adapter uses CKEditor 4 APIs while the commented CDN is CKEditor 5. Requires a deliberate port. |
| O3 | Openverse | Search, filtering, pagination and credit controls included in E. Live search and pagination verified. Some thumbnails were unavailable. |
| O4 | Server components | Off. The 11 sample components reference missing CMS services. They provide no real orders or catalog backend. |
| O5 | Bootstrap Colorpicker | Off. Coloris is active. The old alternate adapter fails syntax parsing. |
| O6 | Bootstrap 4 component registry | Off. It overlaps the base and Bootstrap 5 registries. The separately loaded Bootstrap 4 sections and blocks stay included. |
| O7 | Landing block collection | All nine extra entries are insertable in C. Reusable block management is included in E. The empty group reference is omitted. |
| O8 | Additional dormant UI | CSS controls selected for D and F, including the alternate CSS tab. Other inactive modes, extra templates and AOS easing remain outside the selected additions. |

**Style decision.** Gold dark and Marcellus were compiled from the two supplied sources. Keep An, Ideea and Visionary visible as unavailable with a useful message unless their authentic sources arrive. The light and dark editor themes are independent of these page presets.

**Review checkpoint** · Follow the [Phase F acceptance steps](docs/PHASE-F.md) to apply code, undo, save and open an extracted website. Live services and unavailable assets have separate limits.

## Phases

| Gate | Status | Deliverable and required verification |
| --- | --- | --- |
| 0 · Audit | Approved | Source inventory, startup scripts in the legacy shell, catalogs, missing assets and defects recorded in the original-source checks. |
| A · Runtime and accounts | Approved | Authentication, owner-scoped metadata and Compose configuration. [Phase A record](docs/PHASE-A.md). |
| B · Editor shell | Approved | Desktop and mobile panels, keyboard navigation, iframe isolation, loading and retry, source view, responsive breakpoints, zoom, preview and navigator. See [tested coverage](docs/PHASE-B.md). |
| C · Canvas | Approved | Selection, insertion, pointer drag and drop, resizing, moving, duplication, confirmed deletion, text formatting, safe basic HTML and history. [Testing and limitations](docs/PHASE-C.md). |
| D · Properties | Approved | Inspector for 79 palette entries, internal matchers, dynamic lists, Bootstrap variables, responsive CSS, typography, shape and widget settings. [Tests and boundaries](docs/PHASE-D.md). |
| E · Content and storage | Approved | Sections, blocks, reusable content, style packs, page tree, file operations and media. See the [walkthrough, API and test results](docs/PHASE-E.md). |
| F · Tools and delivery | Review | CodeMirror, archive export, AI, plugin integrations and any approved options. Extract ZIPs, resolve assets, compare HTML, test isolated preview and provider failures, then perform a clean installation from the delivery archive. |

Every phase ends with an updated copy of this file, actual commands and results, remaining limitations, a testable ZIP and a pause for review. The startup target is `docker compose up --build` with three healthy services. All future code and scripts belong under `new-app/`.

### Target boundaries

- React uses Vite, JSX and one CSS Module per component folder. Define colors, spacing, typography and radii in `styles/tokens.css`. Put shared Button, IconButton, Input, Select, ColorPicker, Modal, Tabs, Accordion, Toast and Loader in `frontend/src/components/common/`. Layout owns TopBar, LeftPanel, RightPanel and BottomPanel.
- Under `frontend/src/features/` keep auth, canvas, pages, components, sections, properties, media, code-editor and ai-assistant. Shared services own network calls. Hooks manage subscriptions. Context carries session and shell state. Group data by component, section and block category.
- Implemented [interface](docs/ENGINE.md) in `frontend/src/engine/` — `mount(iframe, options)` returns `loadPage`, `dispatch`, `subscribe`, `serialize` and `destroy`. Core owns iframe lifetime, selection owns overlays and handles, dnd owns pointer gestures, undo owns history, registry owns matching and definitions. Return unsubscribers and remove handlers on page change. React receives selection descriptors, property schemas, tree changes, history availability, dirty state and errors. The engine remains the single owner of edited DOM.
- Use `backend/server.js` as the API entry point and `backend/src/index.js` for Express. Under `backend/src/` group code into `common`, `controllers`, `database/connection`, `database/models`, `helper`, `Routes` and `validation`. Use owner-scoped users, pages, reusable entries with a block or section discriminator and media records. Store uploaded bytes on a separate persistent volume. Keep all PHP out of the runtime.
- The shell design uses a compact top bar, searchable left rail, neutral canvas, context-sensitive right inspector and collapsible code tray. Keep Save visible, show pending edits, give icons labels and tooltips, and provide keyboard focus, clear empty states and confirmation before deletion. On small screens open a single side drawer at a time. Keep Bootstrap output independent of the shell.
- Preserve safe Bootstrap 5 markup, IDs, classes, data attributes, styles, link behavior, doctype and relative asset references. Compare raw bytes for untouched originals and normalized DOM, visual output and CSS for edited pages. Record any security-mandated filtering. Do not silently promise byte identity when unsafe content must be removed.

## Editor workflows

The source references in this table refer to `libs/builder/builder.js` unless another file is named. Tests describe future acceptance criteria.

| ID | Feature | What to verify |
| --- | --- | --- |
| B1 | First load and page change | Initialize the home page, URL, file manager, section list, style list, navigator, breadcrumbs and CSS editor. Show a loading state and recover from missing files. Clear stale listeners, overlays and history on a real page change. |
| B2 | Layout | Sidebar width, file manager, left and right columns, move properties to the left when the inspector closes, floating navigator, pan it by the header and dock or resize its panel. Preserve the main tabs and the selected element. |
| B3 | Top bar | Undo, redo, free-drag designer mode, preview, full screen, hidden elements, navigator, download, theme, open current page, viewport menu, zoom, save and save-options drawer. Preserve state labels and disabled states. |
| B4 | Frame and responsive view | Mobile sm 575.98px, tablet md 767.98px, landscape lg 991.98px, laptop xl 1199.98px, desktop xxl 1399.98px. Selecting the same breakpoint resets the frame. Zoom runs 10–100% in steps of 10. Recalculate overlays after any change. |
| B5 | Themes and feedback | Preserve light and dark plus the initial auto mode. Restore the saved preference. Keep success and error toasts, dismiss, loading, no-selection and no-results states. Source toasts use 3 and 10 second delays. Maintain unsaved navigation warnings. |
| B6 | Navigation tree | Expand nested matched components, select or scroll to nodes, show selected ancestors and breadcrumbs, support hover and parent navigation. Update when nodes change, including sections and nested rows. |
| C1 | Match and select | Attribute/value first, then individual class, class pattern, tag, fallback to `_base`. Show hover name, selected outline, dimensions and contextual controls. Prevent navigation while editing. Preview hides editor interactions. |
| C2 | Drop and move | Drag a palette component, block or section via a ghost and insertion marker. Handle before, after and inside, invalid children, existing-node moves, ancestor collisions, out-of-frame cancellation, post-drop setup and designer position. Preserve source order. |
| C3 | Inline insertion | Add from the hover button and choose After or Inside. Offer a blank section or template near the page end. Place insertion UI before the footer, otherwise after the last main or section, otherwise at body end. Omit helpers from serialized HTML. |
| C4 | Selection actions | Drag, select parent, move up/down, edit inner HTML, Translate text, save reusable, clone and delete. Translate text opens the same manual markup dialog in this source. There is no translation service. The AI plugin injects a separate action. |
| C5 | Resize | Eight handles on eligible elements. Preserve attribute sizing for images, videos and figures, CSS sizing for map, video-embed and Twitter widgets. Recalculate hit testing when scrolled or zoomed. |
| C6 | Inline rich text | Double-click to edit, maintain caret and selection, bold, italic, underline, strike, link, foreground and background colors, typeface, size, left, center, right and full alignment. Enter adds a line break. Ensure paste, exit, undo and redo produce clean content. |
| C7 | History | Track child list insertion/removal, moves, text/inner HTML, attributes and stylesheets. Restore original parent and sibling. Drop the redo branch on new edits. Delegate inline editing history while it has focus. Save sets a clean checkpoint. |
| D1 | Inspector | Content, Style and Advanced on both panel placements. Handle group collapse, inline layouts, defaults, dynamic controls, child/parent targeting, class choice replacement, text and HTML, attributes and callbacks before render or after change. |
| D2 | Styles and variables | Build element selectors, handle shared selectors, state choices default, hover, active and nth-of-type(2n), breakpoint rules, inline CSS and the generated style element. Read Bootstrap variables, group by type and edit color, units or font controls. Keep page-wide styling scoped to the frame. |
| D3 | Specialized components | Link wrapping for images, changing heading level and list type, options and list entries, responsive row columns, table sub-elements, gallery layouts, tab and accordion items, flip states, SVG edits, social links and media behavior. Keep identifiers separate from user-facing names. |
| D4 | Sections | Header, footer and section share label, container size, background choice, image, video, poster, parallax, overlay color and opacity, top and bottom SVG separators, stroke, color, fill and size. Support page-level title, description and keywords on the HTML matcher. |
| D5 | Widgets | Maps, YouTube/Vimeo/HTML media, PayPal form markup, Twitter embed, charts and Lottie. Load approved dependencies once per frame. Show a fallback when offline. Test all 27 provider presets and generic embed. Keep social widgets with no palette entry unlisted. |
| D6 | Typography and animation | System font menu, Google Fonts catalog and deduplicated links, unused font cleanup, Coloris format switching, class tag suggestions, SVG and font icon search. Animate on scroll has type, duration, delay and replay. Remove transient classes on export. |
| E1 | Catalog browsing | Search by name, clear, collapse or expand groups, preview images, choose Components, Blocks or Sections in the sidebar and quick insert. Render useful placeholders for unavailable remote images. |
| E2 | Page sections | List direct body children section, header, footer, main and nav. Select, jump, inspect children, drag to reorder, edit labels through properties and remove. The separate up/down handlers in SectionList are commented out. Keep page, tree and section list synchronized. |
| E3 | Page manager | Nested folders, active item, page search, view, open, reload, add, rename, duplicate and delete. New page uses template, title, filename and folder. Never turn duplicate into rename. Preserve the original on failed writes. |
| E4 | Save and reuse | Save current page and display progress. Separate default-template and save-as options from the CMS sample fields. Capture selected outerHTML to a named block or section. Reopen after restart, list under Reusable and insert independent copies. |
| E5 | Media gallery | Modal, folder tree, breadcrumbs, URL hash, file search, previews, names, byte sizes, empty directory, upload state, selected radio or checkbox, return to input, rename and confirmed delete. Keep safe video and SVG selection distinct from upload permissions. |
| F1 | Code | HTML source tray, CSS editor, selected-node modal, source selection sync, line numbers, wrapping, syntax, formatting hooks and search. Apply within the correct history scope. Treat the run-JS checkbox as an isolated-preview operation only. |
| F2 | Serialization | Preserve doctype, head, body, attributes and approved dependencies. Remove contenteditable, helper markers, insertion controls, transient classes and extension scripts. Restore editing state after generating a preview or export. |
| F3 | Download | Active ZIP override collects linked CSS, scripts and image sources and rewrites references. Test duplicate names, nested folders, unreachable files, fonts, CSS dependencies, relative paths and URLs with query strings. Warn on incomplete exports. |
| F4 | AI | Open the selected element’s assistant, insert its content into the prompt, submit, display loading, recoverable errors and response history, append or replace with undo, then close and clear. Keep model credentials in the backend. |
| F5 | Dialogs and residual hooks | Selected code, HTML export, message, new page, expired-session dialog, save drawer, media, assistant and toasts. Replace CMS placeholders with owner-scoped actions only. Hidden or alternate dialogs are inventoried separately from active routes. |

## Keyboard

While the code editor has focus, Ctrl+F opens Find and Ctrl+S applies the buffer. Cmd equivalents are available. Save again from the main editor to persist the page.

| Context | Binding in the source | Action |
| --- | --- | --- |
| Shell | Ctrl+S | Save the current file |
| Shell | Ctrl+Z | Undo |
| Shell | Ctrl+Shift+Z or Ctrl+Y | Redo |
| Shell | Ctrl+Shift+L | Toggle navigator |
| Shell | Ctrl+E | Toggle code editor |
| Shell | Ctrl+Shift+P | New page |
| Shell | Ctrl+Shift+S | New section |
| Editable text | Enter | Insert a line break |
| Media search | Escape | Intended to cancel search |
| Autocomplete | Up, Down, Tab | Move through suggestions |
| Autocomplete | Enter, Escape | Choose or request results, or dismiss |
| Autocomplete | Backspace, Delete | Clear suggestions and invalidate a previous selection where configured |
| Browser | F11 | Fullscreen hint on button, no explicit binding in the editor handler |

`builder.js` lines 2562–2608 check `ctrlKey` and the case of `e.key`. The tooltip advertises Cmd and Shift+Y, but the handler does not implement those combinations. The iframe load listener uses different event capitalization from the emitter. Test both keyboard focus contexts, protect typing from double undo, and align labels with actual key handling. Keep browser-reserved shortcuts in mind.

The following are the bundled CodeMirror 5 default maps, separate from the shell. A mapping to a command is not proof the command has an installed handler. Save needs a host handler. Search is supplied by the loaded add-ons.

**basic**  
`Left` → goCharLeft, `Right` → goCharRight, `Up` → goLineUp, `Down` → goLineDown, `End` → goLineEnd, `Home` → goLineStartSmart, `PageUp` → goPageUp, `PageDown` → goPageDown, `Delete` → delCharAfter, `Backspace` → delCharBefore, `Shift-Backspace` → delCharBefore, `Tab` → defaultTab, `Shift-Tab` → indentAuto, `Enter` → newlineAndIndent, `Insert` → toggleOverwrite, `Esc` → singleSelection.

**pcDefault**  
`Ctrl-A` → selectAll, `Ctrl-D` → deleteLine, `Ctrl-Z` → undo, `Shift-Ctrl-Z` → redo, `Ctrl-Y` → redo, `Ctrl-Home` → goDocStart, `Ctrl-End` → goDocEnd, `Ctrl-Up` → goLineUp, `Ctrl-Down` → goLineDown, `Ctrl-Left` → goGroupLeft, `Ctrl-Right` → goGroupRight, `Alt-Left` → goLineStart, `Alt-Right` → goLineEnd, `Ctrl-Backspace` → delGroupBefore, `Ctrl-Delete` → delGroupAfter, `Ctrl-S` → save, `Ctrl-F` → find, `Ctrl-G` → findNext, `Shift-Ctrl-G` → findPrev, `Shift-Ctrl-F` → replace, `Shift-Ctrl-R` → replaceAll, `Ctrl-[` → indentLess, `Ctrl-]` → indentMore, `Ctrl-U` → undoSelection, `Shift-Ctrl-U` → redoSelection, `Alt-U` → redoSelection, `fallthrough` → basic.

**macDefault**  
`Cmd-A` → selectAll, `Cmd-D` → deleteLine, `Cmd-Z` → undo, `Shift-Cmd-Z` → redo, `Cmd-Y` → redo, `Cmd-Home` → goDocStart, `Cmd-Up` → goDocStart, `Cmd-End` → goDocEnd, `Cmd-Down` → goDocEnd, `Alt-Left` → goGroupLeft, `Alt-Right` → goGroupRight, `Cmd-Left` → goLineLeft, `Cmd-Right` → goLineRight, `Alt-Backspace` → delGroupBefore, `Ctrl-Alt-Backspace` → delGroupAfter, `Alt-Delete` → delGroupAfter, `Cmd-S` → save, `Cmd-F` → find, `Cmd-G` → findNext, `Shift-Cmd-G` → findPrev, `Cmd-Alt-F` → replace, `Shift-Cmd-Alt-F` → replaceAll, `Cmd-[` → indentLess, `Cmd-]` → indentMore, `Cmd-Backspace` → delWrappedLineLeft, `Cmd-Delete` → delWrappedLineRight, `Cmd-U` → undoSelection, `Shift-Cmd-U` → redoSelection, `Ctrl-Up` → goDocStart, `Ctrl-Down` → goDocEnd.

**emacsy**  
`Ctrl-F` → goCharRight, `Ctrl-B` → goCharLeft, `Ctrl-P` → goLineUp, `Ctrl-N` → goLineDown, `Ctrl-A` → goLineStart, `Ctrl-E` → goLineEnd, `Ctrl-V` → goPageDown, `Shift-Ctrl-V` → goPageUp, `Ctrl-D` → delCharAfter, `Ctrl-H` → delCharBefore, `Alt-Backspace` → delWordBefore, `Ctrl-K` → killLine, `Ctrl-T` → transposeChars, `Ctrl-O` → openLine.

## Scripts

This table follows the built `editor.html` in document order. The template fragments under `html/` and the optional PHP wrapper do not override it. All listed local script paths exist. Phase letters refer to the first substantial work for that feature.

| Line | Loaded script | Function | Phase |
| --- | --- | --- | --- |
| 2322 | `js/popper.min.js` | Position menus and tooltips | B |
| 2323 | `js/bootstrap.min.js` | Bootstrap 5.3.3 shell controls and dialogs | B |
| 2326 | `libs/builder/builder.js` | Core engine, registries, GUI, WYSIWYG, style, pages and tree | B |
| 2328 | `libs/builder/undo.js` | Mutation history and events | C |
| 2330 | `libs/builder/inputs.js` | Property input types | D |
| 2339 | `libs/media/media.js` | Media gallery and upload UI | E |
| 2343 | `libs/builder/plugin-media.js` | Image, video and SVG input overrides | E |
| 2353 | `libs/coloris/coloris.js` | Color picker library | D |
| 2354 | `libs/builder/plugin-coloris.js` | Coloris override for ColorInput | D |
| 2358 | `libs/builder/plugin-google-fonts.js` | Font provider, catalog and stylesheet links | D |
| 2359 | `libs/builder/components-common.js` | Shared base properties and Bootstrap variables | D |
| 2360 | `libs/builder/plugin-aos.js` | Animation properties and replay | D |
| 2361 | `libs/builder/components-html.js` | Base HTML definitions and matchers | D |
| 2362 | `libs/builder/components-elements.js` | Advanced elements and dynamic lists | D |
| 2363 | `libs/builder/section.js` | Section, header and footer properties | D |
| 2364 | `libs/builder/components-bootstrap5.js` | Bootstrap 5 palette, grid and sub-elements | D |
| 2365 | `libs/builder/components-widgets.js` | Maps, video, social, payments, chart and animation widgets | D |
| 2366 | `libs/builder/oembed.js` | URL rules, transformations and proxy fallback | D |
| 2367 | `libs/builder/components-embeds.js` | Generic embed and 27 provider shortcuts | D |
| 2371 | `demo/landing/sections/sections.js` | 171 landing sections | E |
| 2372 | `libs/builder/sections-bootstrap4.js` | Five legacy section templates | E |
| 2375 | `libs/builder/blocks-bootstrap4.js` | Nine legacy block templates | E |
| 2378 | `demo/landing/styles/styles.js` | Five preset declarations | E |
| 2385 | `libs/codemirror/lib/codemirror.js` | CodeMirror 5.65.14 core | F |
| 2386 | `libs/codemirror/lib/xml.js` | XML and HTML mode | F |
| 2387 | `libs/codemirror/lib/css.js` | CSS mode | F |
| 2388 | `libs/codemirror/lib/formatting.js` | Formatting extension | F |
| 2389 | `libs/codemirror/lib/searchcursor.js` | Search cursor | F |
| 2390 | `libs/codemirror/lib/search.js` | Search and replace | F |
| 2391 | `libs/builder/plugin-codemirror.js` | Page HTML, selection modal and CSS editor adapters | F |
| 2414 | `libs/jszip/jszip.min.js` | Build a ZIP archive | F |
| 2415 | `libs/jszip/filesaver.min.js` | Save a blob as a local download | F |
| 2416 | `libs/builder/plugin-jszip.js` | Override normal download with ZIP output | F |
| 2417 | `libs/builder/plugin-ai-assistant.js` | Selected-element AI assistant | F |
| 2421 | `libs/autocomplete/autocomplete.js` | Autocomplete, lists and tags | D |

**Inline scripts.** Line 2335 sets `window.mediaPath` and `Vvveb.themeBaseUrl`. Line 2422 defines save-operation URLs, the empty legacy AI configuration and page data, then initializes the editor. The registry starts on Home. The PHP listing example inside that script is commented out. The 37 script templates are inert markup used to construct controls.

**Plugin priority.** The built-in rich-text editor remains active. Coloris replaces the default color input. Media replaces image, video and SVG controls. CodeMirror overrides the plain HTML, CSS and modal editors. JSZip replaces the simple HTML download. The assistant adds a modal through the selection toolbar. No separate AI sidebar is present in this snapshot.

**Shell styles.** `css/editor.css`, `libs/media/media.css`, `libs/coloris/coloris.min.css`, `libs/codemirror/lib/codemirror.css` and `libs/codemirror/theme/duotone-dark.css` are active. Bootstrap Colorpicker CSS is commented out. A separate `css/vvvebjs-editor-helpers.css` is injected into the page during editing only.

### Commented script references

| Line | Reference | Availability | Choice |
| --- | --- | --- | --- |
| 2341 | `libs/media/openverse.js` | Present | O3 |
| 2347 | `libs/bootstrap-colorpicker/js/bootstrap-colorpicker.min.js` | Present | O5 |
| 2349 | `libs/builder/plugin-bootstrap-colorpicker.js` | Present | O5 |
| 2357 | `libs/builder/components-server.js` | Present | O4 |
| 2400 | `libs/tinymce-dist/tinymce.min.js` | Absent | O1 |
| 2401 | `libs/builder/plugin-tinymce.js` | Present | O1 |
| 2409 | `libs/ckeditor/ckeditor.js` | Absent | O2 |
| 2409 | `https://cdn.ckeditor.com/ckeditor5/39.0.2/classic/ckeditor.js` | CDN only | O2 |
| 2410 | `libs/builder/plugin-ckeditor.js` | Present | O2 |

### Other scripts and inactive paths

| Files | Role or constraint |
| --- | --- |
| `libs/builder/components-bootstrap4.js` | Unreferenced alternative. Adds a legacy base and overlapping definitions. Never merge the two registries by ID without a collision plan. |
| `demo/landing/blocks/blocks.js` | Extra catalog, not in the active script list. |
| `libs/swiper/swiper-bundle.min.js` and CSS | On-demand page assets in the carousel hook. Test the relative URL from nested pages. |
| `libs/aos/aos.js` and the landing copy | Page-side animation runtime. The active editor plugin supplies the controls. |
| `libs/codemirror/lib/clike.js`, `htmlmixed.js` | Supplied modes outside the shell load list. |
| `libs/coloris/coloris.min.js`, `libs/jszip/jszip.js`, `libs/jszip/filesaver.js` | Alternate builds of loaded libraries. Avoid double-loading them. |
| `demo/landing/js/` | Page assets include Bootstrap, AOS, jQuery, cart, checkout, theme, editor cleanup and a service worker. Availability in the folder does not connect them to a page. See the asset matrix. |
| `import-script.js`, the two Gulp files, template fragments, SCSS and tests | Loader utilities and build sources. Exclude from browser startup. `save.js` is an incomplete local server. |
| Legacy shell stubs | Dashboard URL, session-expired modal, CMS change rows, inline PHP listing, HTML-export fallback, `Config.load` and disabled CSS or alternate toolbar markup. Retain the underlying intent where specified. Do not introduce an external CMS. |

### GUI actions and templates

| Action | Shell lines | Binding |
| --- | --- | --- |
| `toggleSidebar` | 117 | GUI method |
| `toggleFileManager` | 121 | GUI method |
| `toggleLeftColumn` | 125 | GUI method |
| `toggleRightColumn` | 129 | GUI method |
| `undo` | 137 | GUI method |
| `redo` | 141 | GUI method |
| `setDesignerMode` | 148 | GUI method |
| `preview` | 152 | GUI method |
| `fullscreen` | 156 | GUI method |
| `toggleHidden` | 160 | GUI method |
| `toggleTreeList` | 164, 331 | GUI method |
| `download` | 168 | GUI method |
| `darkMode` | 179 | GUI method |
| `viewport` | 196, 201, 206, 211, 216 | GUI method |
| `zoomChange` | 224 | GUI method |
| `save` | 234, 2151 | GUI method |
| `showChanges` | 247 | No matching GUI method |
| `searchPages` | 294 | No matching GUI method |
| `newPage` | 299 | GUI method |
| `newSection` | 304 | GUI method |
| `treeListRight` | 325 | GUI method |
| `treeListPanel` | 328 | GUI method |
| `toggleSections` | 379, 407, 526, 645, 1002, 1028, 1055 | GUI method |
| `search` | 384, 412, 531, 650, 1007, 1033, 1060 | GUI method |
| `clearSearch` | 385, 413, 532, 651, 1008, 1034, 1061 | GUI method |
| `setState` | 593, 1130 | GUI method |
| `toggleEditorJsExecute` | 1193 | GUI method |
| `toggleEditor` | 1200 | GUI method |

**Template IDs**  
`vvveb-input-textinput`, `vvveb-input-textareainput`, `vvveb-input-checkboxinput`, `vvveb-input-radioinput`, `vvveb-input-radiobuttoninput`, `vvveb-input-toggle`, `vvveb-input-header`, `vvveb-input-select`, `vvveb-input-icon-select`, `vvveb-input-html-list-select`, `vvveb-input-html-list-dropdown`, `vvveb-input-dateinput`, `vvveb-input-listinput`, `vvveb-input-grid`, `vvveb-input-textvalue`, `vvveb-input-rangeinput`, `vvveb-input-imageinput`, `vvveb-input-imageinput-gallery`, `vvveb-input-svginput-gallery`, `vvveb-input-videoinput-gallery`, `vvveb-input-colorinput-native`, `vvveb-input-colorinput`, `vvveb-input-bootstrap-color-picker-input`, `vvveb-input-numberinput`, `vvveb-input-button`, `vvveb-input-cssunitinput`, `vvveb-filemanager-folder`, `vvveb-filemanager-page`, `vvveb-filemanager-component`, `vvveb-breadcrumb-navigaton-item`, `vvveb-input-sectioninput`, `vvveb-input-popoverinput`, `vvveb-property`, `vvveb-input-autocompletelist`, `vvveb-input-tagsinput`, `vvveb-input-noticeinput`, `vvveb-section`.

### Legacy method map

Use these names to find legacy responsibilities. The React boundary will expose only the small interface above.

| Legacy object | Methods |
| --- | --- |
| `Components` | `get`, `updateProperty`, `getProperty`, `add`, `extend`, `matchNode`, `renderProperties`, `render` |
| `Blocks` | `get`, `add` |
| `Sections` | `get`, `add` |
| `Styles` | `get`, `getByStyle`, `add` |
| `WysiwygEditor` | `editorSetStyle`, `init`, `undo`, `redo`, `edit`, `destroy` |
| `Builder` | `init`, `loadControlGroups`, `loadSectionGroups`, `loadBlockGroups`, `loadStylesGroups`, `loadUrl`, `_loadIframe`, `_frameLoaded`, `_getElementType`, `loadNodeComponent`, `reloadComponent`, `moveNodeUp`, `moveNodeDown`, `cloneNode`, `selectNode`, `_initHighlight`, `_initBox`, `_initDragdrop`, `removeHelpers`, `getHtml`, `loadHtml`, `setHtml`, `saveElement`, `save`, `setDesignerMode` |
| `ModalCodeEditor` | `init`, `show`, `hide`, `getValue`, `setValue` |
| `CodeEditor` | `init`, `setSelection`, `setValue`, `destroy`, `toggle` |
| `CssEditor` | `init`, `getValue`, `setValue`, `setStyle`, `setSelection`, `destroy`, `toggle` |
| `Gui` | `init`, `shortcuts`, `undo`, `redo`, `saveModal`, `save`, `download`, `viewport`, `toggleEditor`, `toggleHidden`, `toggleEditorJsExecute`, `preview`, `fullscreen`, `search`, `clearSearch`, `toggleSections`, `newPage`, `newSection`, `setDesignerMode`, `togglePanel`, `toggleFileManager`, `toggleLeftColumn`, `toggleRightColumn`, `toggleTreeList`, `toggleSidebar`, `treeListRight`, `treeListPanel`, `darkMode`, `zoomChange`, `setState` |
| `StyleManager` | `init`, `loadCss`, `getSelectorForElement`, `setState`, `addSelectorState`, `setStyle`, `setCss`, `getCss`, `generateCss`, `_getCssStyle`, `getStyle` |
| `ContentManager` | `getAttr`, `setAttr`, `setHtml`, `getHtml`, `setText`, `getText` |
| `SectionList` | `init`, `getSections`, `loadComponents`, `addSection`, `loadSections`, `dragOver`, `dragEnd`, `dragStart` |
| `StyleList` | `applyStyle`, `load`, `init` |
| `TreeList` | `init`, `selectComponent`, `loadComponents` |
| `FileManager` | `init`, `clear`, `deletePage`, `renamePage`, `addPage`, `addPages`, `addComponent`, `loadComponents`, `getCurrentUrl`, `getCurrentPage`, `getPageData`, `getCurrentFileName`, `reloadCurrentPage`, `loadPage`, `scrollToPage` |
| `Breadcrumb` | `init`, `addElement`, `loadBreadcrumb` |
| `FontsManager` | `addFontList`, `addProvider`, `addFont`, `removeFont`, `cleanUnusedFonts` |
| `ColorPalette` | `getAll`, `add`, `remove` |
| `ColorPaletteManager` | `getType`, `getAllCSSVariableNames`, `getCssWithVars`, `init` |
| `NewSection` | `init`, `insert` |
| `Config` | `load` |
| `Undo` | `addMutation`, `restore`, `undo`, `redo`, `hasChanges`, `reset` |

## Components

The tables list exact runtime IDs from the source snapshot. Base properties are shown once. The [property inventory](docs/properties.csv) expands inherited and local properties, targets, controls and option counts. The [registry](docs/registry.csv) records source locations, matchers, hooks, thumbnails and markup fingerprints. Fields created after a node is selected are additionally covered by the workflows.

### Shared inspector

| Panel | Key | Label or fallback | Control |
| --- | --- | --- | --- |
| Content | `element_header` | element_header | `SectionInput` |
| Content | `id` | Id | `TextInput` |
| Content | `title` | Title | `TextInput` |
| Content | `class` | Class | `TagsInput` |
| style | `display_header` | display_header | `SectionInput` |
| style | `linked_styles_check` | linked_styles_check | `NoticeInput` |
| style | `display` | Display | `SelectInput` |
| style | `position` | Position | `SelectInput` |
| style | `top` | Top | `CssUnitInput` |
| style | `left` | Left | `CssUnitInput` |
| style | `bottom` | Bottom | `CssUnitInput` |
| style | `right` | Right | `CssUnitInput` |
| style | `float` | Float | `RadioButtonInput` |
| style | `opacity` | Opacity | `RangeInput` |
| style | `background-color` | Background | `ColorInput` |
| style | `color` | Text Color | `ColorInput` |
| style | `typography_header` | typography_header | `SectionInput` |
| style | `font-size` | Font size | `CssUnitInput` |
| style | `font-weight` | Font weight | `SelectInput` |
| style | `font-family` | Font family | `SelectInput` |
| style | `text-align` | Text align | `RadioButtonInput` |
| style | `line-height` | Line height | `CssUnitInput` |
| style | `letter-spacing` | Letter spacing | `CssUnitInput` |
| style | `text-decoration-line` | Text decoration | `RadioButtonInput` |
| style | `text-decoration-color` | Decoration Color | `ColorInput` |
| style | `text-decoration-style` | Decoration style | `SelectInput` |
| style | `size_header` | size_header | `SectionInput` |
| style | `width` | Width | `CssUnitInput` |
| style | `height` | Height | `CssUnitInput` |
| style | `min-width` | Min Width | `CssUnitInput` |
| style | `min-height` | Min Height | `CssUnitInput` |
| style | `max-width` | Max Width | `CssUnitInput` |
| style | `max-height` | Max Height | `CssUnitInput` |
| style | `margins_header` | margins_header | `SectionInput` |
| style | `margin-top` | Top | `CssUnitInput` |
| style | `margin-right` | Right | `CssUnitInput` |
| style | `margin-bottom` | Bottom | `CssUnitInput` |
| style | `margin-left` | Left | `CssUnitInput` |
| style | `paddings_header` | paddings_header | `SectionInput` |
| style | `padding-top` | Top | `CssUnitInput` |
| style | `padding-right` | Right | `CssUnitInput` |
| style | `padding-bottom` | Bottom | `CssUnitInput` |
| style | `padding-left` | Left | `CssUnitInput` |
| style | `border_header` | border_header | `SectionInput` |
| style | `border-style` | Style | `SelectInput` |
| style | `border-width` | Width | `CssUnitInput` |
| style | `border-color` | Color | `ColorInput` |
| style | `border_radius_header` | border_radius_header | `SectionInput` |
| style | `border-top-left-radius` | Top Left | `CssUnitInput` |
| style | `border-top-right-radius` | Top Right | `CssUnitInput` |
| style | `border-bottom-left-radius` | Bottom Left | `CssUnitInput` |
| style | `border-bottom-right-radius` | Bottom Right | `CssUnitInput` |
| style | `background_image_header` | background_image_header | `SectionInput` |
| style | `Image` | Image | `ImageInput` |
| style | `background-repeat` | Repeat | `SelectInput` |
| style | `background-size` | Size | `SelectInput` |
| style | `background-position-x` | Position x | `SelectInput` |
| style | `background-position-y` | Position y | `SelectInput` |
| advanced | `visibility_header` | visibility_header | `SectionInput` |
| advanced | `hidexs` | Extra small devices | `ToggleInput` |
| advanced | `hidesm` | Small devices | `ToggleInput` |
| advanced | `hidemd` | Medium devices | `ToggleInput` |
| advanced | `hidelg` | Large devices | `ToggleInput` |
| advanced | `hidexl` | Xl devices | `ToggleInput` |
| advanced | `hidexxl` | Xxl devices | `ToggleInput` |
| advanced | `animate_header` | animate_header | `SectionInput` |
| advanced | `type` | Animation type | `SelectInput` |
| advanced | `duration` | Duration | `RangeInput` |
| advanced | `delay` | Delay | `RangeInput` |
| advanced | `delay` | delay | `ButtonInput` |

The two delay entries above serve different purposes. The second is the replay button. Animation choices include disabled and `fade`, `fade-up`, `fade-down`, `fade-left`, `fade-right`, `fade-up-right`, `fade-up-left`, `fade-down-right`, `fade-down-left`, `flip-up`, `flip-down`, `flip-left`, `flip-right`, `slide-up`, `slide-down`, `slide-left`, `slide-right`, `zoom-in`, `zoom-in-up`, `zoom-in-down`, `zoom-in-left`, `zoom-in-right`, `zoom-out`, `zoom-out-up`, `zoom-out-down`, `zoom-out-left`, `zoom-out-right`. Duration and delay span 0–10,000 ms in 100 ms steps.

The built-in font list is Default, Arial, Lucida Grande, Palatino Linotype, Times New Roman, Georgia, serif, Tahoma, Comic Sans, Verdana, Impact, Arial Black, Trebuchet, Courier New, Brush Script. Google font metadata has 1,292 keys. A catalog entry does not mean the font files are bundled.

### Base palette

| Registry ID | Source label | Component-specific property keys |
| --- | --- | --- |
| `html/heading` | Heading | size, innerHTML |
| `html/image` | Image | src, width, height, alt, align, link_options, enable_link, href, rel, innerHTML, target, download |
| `html/hr` | Horizontal Rule | border-color, border-size, opacity |
| `html/form` | Form | action, method, enctype |
| `html/textinput` | Input | name, value, type, placeholder, disabled, required |
| `html/textareainput` | Text Area | name, value, placeholder, cols, rows, disabled, required |
| `html/selectinput` | Select Input | name, disabled, required, option1, option2, addChild |
| `html/checkbox` | Checkbox | name, value, checked, disabled, required |
| `html/radiobutton` | Radio Button | name, value, checked, disabled, required |
| `html/link` | Link | href, rel, innerHTML, target, download |
| `html/button` | Html Button | text, name, type, autofocus, disabled |
| `html/paragraph` | Paragraph | p-text-align, innerHTML |
| `html/blockquote` | Blockquote | align, cite |
| `html/list` | List | type, items |
| `html/table` | Table | type, responsive, small, hover, bordered, striped, inverse, head |
| `html/preformatted` | Preformatted | text |
| `html/audio` | Audio | src, audio_options, autoplay, loop |
| `html/video` | Video | src, poster, width, height, muted, loop, autoplay, playsinline, controls, autoplay_warning |
| `html/iframe` | Iframe | src, width, height |

### Elements palette

| Registry ID | Source label | Component-specific property keys |
| --- | --- | --- |
| `elements/font-icon` | Font Icon | icon, type |
| `elements/carousel` | Carousel | slidesPerView, slidesPerView, spaceBetween, speed, delay, effect, carousel_options, simulateTouch, autoplay, autoHeight, centeredSlides, centerInsufficientSlides, loop, mousewheel, pagination, rewind, scrollbar, direction, breakpoint_options, sm.view, sm.space, md.view, md.space, lg.view, lg.space, xl.view, xl.space, xxl.view, xxl.space |
| `elements/gallery` | Gallery | masonry, cover, shadow, grid-auto-rows, hover-effect, column-gap, margin-bottom, column-count, flex-basis, grid-template-columns, images |
| `elements/slider` | Slider | No additional static fields |
| `elements/tabs` | Tabs | list |
| `elements/accordion` | Accordeon | list, flush |
| `elements/flip-box` | Flip box | width, height, enabled, back, vertical |
| `elements/svg-image` | Svg Image | svg, icon, width, height, stroke-width, code, svg_style_header, fill, color, Stroke |
| `elements/figure` | Figure | src, width, height, alt, caption |
| `elements/social-icons` | Social icons | list, list-inline, list-unstyled |
| `elements/code` | Code | text |
| `elements/image-compare` | Image Compare | No additional static fields |

### Bootstrap 5 palette

| Registry ID | Source label | Component-specific property keys |
| --- | --- | --- |
| `html/container` | Container | type, background, background-color, color |
| `html/gridrow` | Grid Row | direction, vertical-align, horizontal-align, wrap, column1, column1, addChild |
| `html/btn` | Button | background, size, autofocus, disabled, link_options, href, rel, innerHTML, target, download |
| `html/btn-link` | Unresolved | Skipped by the original palette loader |
| `html/buttongroup` | Button Group | size, alignment |
| `html/buttontoolbar` | Button Toolbar | No additional static fields |
| `html/alert` | Alert | type |
| `html/card` | Card | No additional static fields |
| `html/listgroup` | List Group | flush, numbered, horizontal |
| `html/badge` | Badge | color |
| `html/progress` | Progress Bar | background, background, background, striped, animated |
| `html/navbar` | Nav Bar | color, background, placement |
| `html/breadcrumbs` | Breadcrumbs | --bs-breadcrumb-divider |
| `html/pagination` | Pagination | size, alignment |

### Widgets palette

| Registry ID | Source label | Component-specific property keys |
| --- | --- | --- |
| `widgets/googlemaps` | Google Maps | q, t, z, key |
| `widgets/embed-video` | Embed Video | t, video_id, poster, url, width, height, video_options, autoplay, playsinline, controls, loop, mute, autoplay_warning |
| `widgets/chartjs` | Chart.js | type |
| `widgets/lottie` | Lottie | path, autoplay, loop |
| `widgets/paypal` | Paypal | business, item_name, item_number, currency_code |
| `widgets/twitter` | Twitter | tweet |
| `widgets/openstreetmap` | Open Street Map | bbox |

### Embeds palette

| Registry ID | Source label | Component-specific property keys |
| --- | --- | --- |
| `embeds/embed` | Embed | url, width, height |
| `embeds/youtube` | youtube | Generic embed controls on inserted markup |
| `embeds/vimeo` | vimeo | Generic embed controls on inserted markup |
| `embeds/dailymotion` | dailymotion | Generic embed controls on inserted markup |
| `embeds/flickr` | flickr | Generic embed controls on inserted markup |
| `embeds/smugmug` | smugmug | Generic embed controls on inserted markup |
| `embeds/scribd` | scribd | Generic embed controls on inserted markup |
| `embeds/twitter` | twitter | Generic embed controls on inserted markup |
| `embeds/soundcloud` | soundcloud | Generic embed controls on inserted markup |
| `embeds/slideshare` | slideshare | Generic embed controls on inserted markup |
| `embeds/spotify` | spotify | Generic embed controls on inserted markup |
| `embeds/imgur` | imgur | Generic embed controls on inserted markup |
| `embeds/issuu` | issuu | Generic embed controls on inserted markup |
| `embeds/mixcloud` | mixcloud | Generic embed controls on inserted markup |
| `embeds/ted` | ted | Generic embed controls on inserted markup |
| `embeds/animoto` | animoto | Generic embed controls on inserted markup |
| `embeds/tumblr` | tumblr | Generic embed controls on inserted markup |
| `embeds/kickstarter` | kickstarter | Generic embed controls on inserted markup |
| `embeds/reverbnation` | reverbnation | Generic embed controls on inserted markup |
| `embeds/reddit` | reddit | Generic embed controls on inserted markup |
| `embeds/speakerdeck` | speakerdeck | Generic embed controls on inserted markup |
| `embeds/screencast` | screencast | Generic embed controls on inserted markup |
| `embeds/amazon` | amazon | Generic embed controls on inserted markup |
| `embeds/someecards` | someecards | Generic embed controls on inserted markup |
| `embeds/tiktok` | tiktok | Generic embed controls on inserted markup |
| `embeds/pinterest` | pinterest | Generic embed controls on inserted markup |
| `embeds/wolfram` | wolfram | Generic embed controls on inserted markup |
| `embeds/anghami` | anghami | Generic embed controls on inserted markup |

### Registered outside the palette

These 36 IDs are still relevant for element matching, base settings and opening existing HTML. A registration alone does not justify an extra draggable item.

| Registry ID | Source label | Component-specific property keys |
| --- | --- | --- |
| `_base` | Element | Shared inspector above |
| `config/bootstrap` | Bootstrap Variables | Generated from frame CSS variables |
| `html/label` | Label | for |
| `html/list-item` | List item | No additional static fields |
| `html/tablerow` | Table Row | type |
| `html/tablecell` | Table Cell | No additional static fields |
| `html/tableheadercell` | Table Header Cell | No additional static fields |
| `html/tablebody` | Table Body | No additional static fields |
| `html/tablefooter` | Table Footer | No additional static fields |
| `html/tablehead` | Table Head | type |
| `html/pdf` | Pdf embed | data |
| `html/embed` | Embed | data |
| `html/html` | Html Page | title, description, keywords |
| `elements/svg-element` | Svg element | fill, color, Stroke, stroke-width |
| `elements/tab` | Tab | class, active |
| `elements/counter` | Counter | No additional static fields |
| `elements/testimonial` | Testimonial | No additional static fields |
| `elements/icon-list` | Icon list | No additional static fields |
| `elements/divider` | Divider | No additional static fields |
| `elements/separator` | Separator | No additional static fields |
| `elements/Image box` | Image Box | No additional static fields |
| `elements/Icon box` | Image Box | No additional static fields |
| `elements/animated-headline` | Animated headline | No additional static fields |
| `elements/price-table` | Price table | No additional static fields |
| `elements/price-list` | Price list | No additional static fields |
| `elements/reviews` | Reviews | No additional static fields |
| `elements/rating` | Rating stars | No additional static fields |
| `elements/section` | Section | label, container-width, container-height, section_background_header, section-bg, src, src, poster, src, parallax, section_overlay, overlay, background-color, opacity, section_top_separator, top_separator, icon, width, height, stroke-width, fill, color, stroke, section_bottom_separator, bottom_separator, icon, width, height, stroke-width, fill, color, stroke |
| `elements/header` | Header | label, container-width, container-height, section_background_header, section-bg, src, src, poster, src, parallax, section_overlay, overlay, background-color, opacity, section_top_separator, top_separator, icon, width, height, stroke-width, fill, color, stroke, section_bottom_separator, bottom_separator, icon, width, height, stroke-width, fill, color, stroke |
| `elements/footer` | Footer | label, container-width, container-height, section_background_header, section-bg, src, src, poster, src, parallax, section_overlay, overlay, background-color, opacity, section_top_separator, top_separator, icon, width, height, stroke-width, fill, color, stroke, section_bottom_separator, bottom_separator, icon, width, height, stroke-width, fill, color, stroke |
| `html/listitem` | List Item | background, active, disabled |
| `html/breadcrumbitem` | Breadcrumb Item | active |
| `html/pageitem` | Pagination Item | href, active, disabled |
| `html/gridcolumn` | Grid Column | column |
| `widgets/facebookcomments` | Facebook Comments | business, item_name, colorscheme, order-by, width |
| `widgets/facebookpage` | Facebook Page Plugin | small-header, adapt-container-width, hide-cover, show-facepile, appid |

**Placeholder caution.** The following definitions share the same star-icon markup. Preserve their unlisted status unless individually approved for expansion.

`elements/counter`, `elements/icon-list`, `elements/divider`, `elements/separator`, `elements/Image box`, `elements/Icon box`, `elements/animated-headline`, `elements/price-table`, `elements/price-list`, `elements/reviews`.

### Optional server definitions

The inactive Server Components group has 12 positions and repeats `components/product`. Some properties use placeholder labels. These registrations do not implement catalog services.

| Registry ID | Source label | Component-specific property keys |
| --- | --- | --- |
| `components/products` | Products | type, products, limit, page, order, category, manufacturer, manufacturer 2 |
| `components/product` | Product | src, width, height |
| `components/categories` | Categories | name |
| `components/manufacturers` | Manufacturers | category, category |
| `components/search` | Search | src, width, height |
| `components/user` | User | src, width, height |
| `components/product_gallery` | Product gallery | src, width, height |
| `components/cart` | Cart | src, width, height |
| `components/checkout` | Checkout | src, width, height |
| `components/filters` | Filters | src, width, height |
| `components/slider` | Slider | src, width, height |

**Commented element suggestions.** The palette also mentions unimplemented back-to-top, blob and image-shape entries. The commented image-box and icon-box identifiers differ in spelling from the registered names. Leave these outside the draggable palette.

**Inactive Bootstrap 4 source IDs.** These are code references in the alternate file, outside the loaded registry.

`_base`, `html/container`, `html/heading`, `html/link`, `html/image`, `html/hr`, `html/label`, `html/button`, `html/buttongroup`, `html/buttontoolbar`, `html/alert`, `html/badge`, `html/card`, `html/listgroup`, `html/listitem`, `html/breadcrumbs`, `html/breadcrumbitem`, `html/pagination`, `html/pageitem`, `html/progress`, `html/jumbotron`, `html/navbar`, `html/form`, `html/textinput`, `html/selectinput`, `html/textareainput`, `html/radiobutton`, `html/checkbox`, `html/fileinput`, `html/table`, `html/tablerow`, `html/tablecell`, `html/tableheadercell`, `html/tablehead`, `html/tablebody`, `html/gridcolumn`, `html/gridrow`, `html/paragraph`, `html/video`.

## Inputs

| Definition | Line | Static uses | Purpose |
| --- | --- | --- | --- |
| `Input` | 19 | 0 | Common template, event delegation, propertyChange and setValue contract |
| `TextInput` | 69 | 183 | Commit single-line value on focus loss |
| `TextareaInput` | 82 | 9 | Multiline value on keyup |
| `CheckboxInput` | 104 | 43 | Checked state, including mapped values |
| `SelectInput` | 135 | 731 | Option, selection and optgroup |
| `IconSelectInput` | 158 | 0 | Icon-backed selection |
| `HtmlListSelectInput` | 181 | 8 | Load, cache and search a library, then insert chosen markup |
| `LinkInput` | 279 | 8 | Link string, validated before use |
| `DateInput` | 296 | 0 | Date entry |
| `RangeInput` | 308 | 218 | Slider value and numeric display |
| `NumberInput` | 331 | 18 | Numeric field, ranges and steps |
| `CssUnitInput` | 343 | 1650 | Number, unit or auto |
| `ColorInput` | 397 | 281 | Color value with active Coloris override |
| `ImageInput` | 441 | 73 | Gallery, thumbnail, URL and selection |
| `VideoInput` | 503 | 4 | Gallery video source and preview |
| `SvgInput` | 519 | 1 | Gallery or permitted SVG markup |
| `FileUploadInput` | 589 | 0 | Legacy text-backed upload alias |
| `RadioInput` | 601 | 0 | Radio group |
| `RadioButtonInput` | 630 | 207 | Segmented radio buttons |
| `ToggleInput` | 655 | 418 | On/off with attribute or class mapping |
| `ValueTextInput` | 687 | 0 | Legacy text-backed value alias |
| `GridLayoutInput` | 699 | 0 | Legacy text-backed layout alias |
| `ProductsInput` | 711 | 0 | Legacy text-backed products alias |
| `GridInput` | 723 | 3 | Responsive column widths and remove |
| `TextValueInput` | 749 | 2 | Editable paired text and option value |
| `ButtonInput` | 767 | 65 | Command button |
| `SectionInput` | 790 | 712 | Collapsible property section |
| `ListInput` | 807 | 6 | Select, add, move and remove repeated children |
| `AutocompleteInput` | 914 | 0 | Suggestion picker with underlying value |
| `AutocompleteList` | 943 | 0 | Multi-item suggestion list |
| `TagsInput` | 971 | 63 | Class tags, suggestions and free text |
| `NoticeInput` | 1004 | 65 | Inline informational or warning message |

Usage counts include inherited properties. Zero means no direct static property reference in the active registry. A control can still be used by a dynamically generated property, fallback or optional plugin. CSS units are em, rem, px, %, vw, vh, ex, ch, cm, mm, in, pt, auto and a blank choice.

Dynamic cases to test include select-option rows, responsive grid children, linked image fields, tag suggestions, list operations, section separators, slide breakpoints, SVG replacement and Bootstrap variable controls.

## Sections and blocks

Each ID below has a non-empty HTML payload in the active catalog. The original names and directory keys are case-sensitive. The side panel and the inline insertion dialog must share the same data.

### Active sections

| Group | Count | Exact IDs |
| --- | --- | --- |
| Hero | 16 | `hero/hero-1`, `hero/hero-2`, `hero/hero-3-full`, `hero/hero-3`, `hero/hero-4`, `hero/hero-5`, `hero/hero-6`, `hero/hero-7`, `hero/hero-8`, `hero/hero-9`, `hero/hero-10`, `hero/hero-11`, `hero/hero-12`, `hero/hero-13`, `hero/hero-14`, `hero/hero-slider` |
| Features | 19 | `features/features-1`, `features/features-2`, `features/features-3`, `features/features-4`, `features/features-5`, `features/features-6`, `features/features-7`, `features/features-8`, `features/features-9`, `features/features-10`, `features/features-11`, `features/features-12`, `features/features-13`, `features/features-14`, `features/features-15`, `features/features-16`, `features/features-17`, `features/features-18`, `features/features-19` |
| Services | 7 | `services/services-1`, `services/services-2`, `services/services-3`, `services/services-4`, `services/services-5`, `services/services-6`, `services/services-7` |
| Base | 15 | `base/1-column`, `base/2-columns-ratio`, `base/2-columns`, `base/3-columns-ratio`, `base/3-columns`, `base/3-grid-left`, `base/3-grid`, `base/4-columns`, `base/4-grid-masonry`, `base/4-grid`, `base/6-columns`, `base/6-grid`, `base/8-columns`, `base/12-columns`, `base/blank` |
| Clients | 1 | `clients/clients-1` |
| Contact form | 10 | `contact-form/contact-form-1`, `contact-form/contact-form-2`, `contact-form/contact-form-3`, `contact-form/contact-form-4`, `contact-form/contact-form-5`, `contact-form/contact-form-6`, `contact-form/contact-form-7`, `contact-form/contact-form-8`, `contact-form/contact-form-9`, `contact-form/contact-form-10` |
| Counter | 2 | `counter/counter-1`, `counter/counter-2` |
| Cta | 3 | `cta/cta-1`, `cta/cta-2`, `cta/cta-3` |
| Faq | 7 | `faq/faq-1`, `faq/faq-2`, `faq/faq-3`, `faq/faq-4`, `faq/faq-5`, `faq/faq-6`, `faq/faq-7` |
| Footer | 15 | `footer/footer-1`, `footer/footer-2`, `footer/footer-3`, `footer/footer-4`, `footer/footer-5`, `footer/footer-6`, `footer/footer-7`, `footer/footer-8`, `footer/footer-9`, `footer/footer-10`, `footer/footer-11`, `footer/footer-12`, `footer/footer-13`, `footer/footer-14`, `footer/footer-15` |
| How it works | 5 | `how-it-works/how-it-works-1`, `how-it-works/how-it-works-2`, `how-it-works/how-it-works-3`, `how-it-works/how-it-works-4`, `how-it-works/how-it-works-5` |
| Navigation | 6 | `navigation/navigation-1`, `navigation/navigation-2`, `navigation/navigation-3`, `navigation/navigation-4`, `navigation/navigation-5`, `navigation/navigation-6` |
| Portfolio | 3 | `portfolio/portfolio-1`, `portfolio/portfolio-2`, `portfolio/portfolio-3` |
| Posts | 7 | `posts/posts-1`, `posts/posts-2`, `posts/posts-3`, `posts/posts-4`, `posts/posts-5`, `posts/posts-6`, `posts/posts-7` |
| Pricing table | 12 | `pricing-table/pricing-table-3`, `pricing-table/pricing-table-4`, `pricing-table/pricing-table-5`, `pricing-table/pricing-table-6`, `pricing-table/pricing-table-7`, `pricing-table/pricing-table-8`, `pricing-table/pricing-table-9`, `pricing-table/pricing-table-10`, `pricing-table/pricing-table-11`, `pricing-table/pricing-table-12`, `pricing-table/pricing-table-13`, `pricing-table/pricing-table-14` |
| Products | 1 | `products/products-1` |
| Showcase | 12 | `showcase/showcase-1`, `showcase/showcase-2`, `showcase/showcase-3`, `showcase/showcase-4`, `showcase/showcase-5`, `showcase/showcase-6`, `showcase/showcase-7`, `showcase/showcase-8`, `showcase/showcase-9`, `showcase/showcase-10`, `showcase/showcase-11`, `showcase/showcase-12` |
| Subscribe | 5 | `subscribe/subscribe-1`, `subscribe/subscribe-2`, `subscribe/subscribe-3`, `subscribe/subscribe-4`, `subscribe/subscribe-5` |
| Team | 15 | `team/team-1`, `team/team-2`, `team/team-3`, `team/team-4`, `team/team-5`, `team/team-6`, `team/team-7`, `team/team-8`, `team/team-9`, `team/team-10`, `team/team-11`, `team/team-12`, `team/team-13`, `team/team-14`, `team/team-15` |
| Testimonials | 10 | `testimonials/testimonials-1`, `testimonials/testimonials-2`, `testimonials/testimonials-3`, `testimonials/testimonials-4`, `testimonials/testimonials-5`, `testimonials/testimonials-6`, `testimonials/testimonials-7`, `testimonials/testimonials-8`, `testimonials/testimonials-9`, `testimonials/testimonials-10` |
| Bootstrap | 5 | `bootstrap4/about-team`, `bootstrap4/portfolio-one-column`, `bootstrap4/portfolio-two-column`, `bootstrap4/portfolio-three-column`, `bootstrap4/portfolio-four-column` |

### Active blocks

| Group | Count | Exact IDs |
| --- | --- | --- |
| Bootstrap | 9 | `bootstrap4/product-card`, `bootstrap4/user-online`, `bootstrap4/our-team`, `bootstrap4/login-form`, `bootstrap4/about-team`, `bootstrap4/pricing-1`, `bootstrap4/loading-circle`, `bootstrap4/block-quote`, `bootstrap4/subscribe-newsletter` |

### Optional landing blocks

| Group | Valid IDs |
| --- | --- |
| Contact form | `contact-form/contact-form-1`, `contact-form/contact-form-appointment`, `contact-form/contact-form-reservation` |
| Post | `post/post-1`, `post/posts-1` |
| Product | `product/product-1`, `product/products-1` |
| Reusable | Empty reference only |
| Subscribe | `subscribe/notify-1`, `subscribe/subscribe-1` |

### Page style declarations

| ID | Page stylesheet under demo/landing | Local evidence |
| --- | --- | --- |
| `base/an` | `css/styles/base/an.css` | CSS, SCSS and thumbnail absent |
| `base/gold-dark` | `css/styles/base/gold-dark.css` | SCSS and thumbnail present, CSS absent |
| `base/ideea` | `css/styles/base/ideea.css` | CSS, SCSS and thumbnail absent |
| `base/marcellus` | `css/styles/base/marcellus.css` | SCSS and thumbnail present, CSS absent |
| `base/visionary` | `css/styles/base/visionary.css` | CSS, SCSS and thumbnail absent |

Style presets are toggled with the frame’s `vvvebjs-theme-style` link. All 171 landing-section thumbnails resolve locally. Five legacy section thumbnails and nine active block thumbnails point to external hosts. No remote preview availability was assumed.

## Pages

The default file manager has 44 landing pages and seven other demos. Paths below are relative to `old-app/`. The new-page dialog offers `new-page-blank-template.html`, `demo/narrow-jumbotron/index.html` and `demo/album/index.html`. All three are present.

| Folder | Key | Title | Page file |
| --- | --- | --- | --- |
| / | `index` | Home page | `demo/landing/index.html` |
| / | `contact` | Contact us page | `demo/landing/contact.html` |
| / | `blank` | Blank page | `demo/landing/blank.html` |
| / | `error404` | Page not found | `demo/landing/error404.html` |
| / | `error500` | Server error | `demo/landing/error500.html` |
| / | `index-blog` | Index blog | `demo/landing/index-blog.html` |
| / | `index-landing` | Index landing | `demo/landing/index-landing.html` |
| / | `index.coming-soon` | Coming soon | `demo/landing/index.coming-soon.html` |
| / | `index.maintenance` | Under maintenance | `demo/landing/index.maintenance.html` |
| email | `email-new` | New | `demo/landing/email/order/new.html` |
| email | `email-new.txt` | New txt | `demo/landing/email/order/new.txt.html` |
| email | `email-reset` | Reset | `demo/landing/email/user/reset.html` |
| email | `email-reset.txt` | Reset txt | `demo/landing/email/user/reset.txt.html` |
| email | `email-signup` | Signup | `demo/landing/email/user/signup.html` |
| email | `email-signup.txt` | Signup txt | `demo/landing/email/user/signup.txt.html` |
| user | `user-edit` | Edit | `demo/landing/user/edit.html` |
| user | `user-reset` | Reset | `demo/landing/user/reset.html` |
| cart | `cart-cart` | Cart | `demo/landing/cart/cart.html` |
| checkout | `checkout-checkout` | Checkout | `demo/landing/checkout/checkout.html` |
| checkout | `checkout-confirm` | Confirm | `demo/landing/checkout/confirm.html` |
| checkout | `checkout-order` | Order | `demo/landing/checkout/order.html` |
| content | `content-archive` | Archive | `demo/landing/content/archive.html` |
| content | `content-category` | Category | `demo/landing/content/category.html` |
| content | `content-index` | Blog homepage | `demo/landing/content/index.html` |
| content | `content-page` | Page | `demo/landing/content/page.html` |
| content | `content-post-image-header` | Post image header | `demo/landing/content/post-image-header.html` |
| content | `content-post-image-hero` | Post image hero | `demo/landing/content/post-image-hero.html` |
| content | `content-post` | Blog post | `demo/landing/content/post.html` |
| content | `content-tag` | Tag | `demo/landing/content/tag.html` |
| content | `content-user` | User | `demo/landing/content/user.html` |
| product | `product-category` | Category | `demo/landing/product/category.html` |
| product | `product-index` | Shop page | `demo/landing/product/index.html` |
| product | `product-manufacturer` | Manufacturer | `demo/landing/product/manufacturer.html` |
| product | `product-product` | Product | `demo/landing/product/product.html` |
| product | `product-vendor` | Vendor | `demo/landing/product/vendor.html` |
| search | `search-index` | Search page | `demo/landing/search/index.html` |
| user | `user-address` | Address | `demo/landing/user/address.html` |
| user | `user-comments` | Comments | `demo/landing/user/comments.html` |
| user | `user-downloads` | Downloads | `demo/landing/user/downloads.html` |
| user | `user-index` | Dashboard | `demo/landing/user/index.html` |
| user | `user-login` | Login | `demo/landing/user/login.html` |
| user | `user-orders` | Orders | `demo/landing/user/orders.html` |
| user | `user-profile` | Profile | `demo/landing/user/profile.html` |
| user | `user-signup` | Signup | `demo/landing/user/signup.html` |
| / | `narrow-jumbotron` | Jumbotron | `demo/narrow-jumbotron/index.html` |
| content | `album` | Album | `demo/album/index.html` |
| content | `blog` | Blog | `demo/blog/index.html` |
| content | `carousel` | Carousel | `demo/carousel/index.html` |
| content | `offcanvas` | Offcanvas | `demo/offcanvas/index.html` |
| ecommerce | `pricing` | Pricing | `demo/pricing/index.html` |
| ecommerce | `product` | Product | `demo/product/index.html` |

**Other supplied HTML outside the default list.** Relative to the landing folder, excluding source and block fragments.

`about.html`, `blank-breadcrumb.html`, `cart/compare.html`, `checkout/checkout-digital-minimal.html`, `checkout/checkout-digital.html`, `checkout/checkout-minimal.html`, `content/category-page.html`, `content/index-one-column.html`, `content/page-toc.html`, `content/post-one-column.html`, `download.html`, `email/order/update.html`, `email/order/update.txt.html`, `index-excerpts.html`, `index-full-hero.html`, `index-hero-full.html`, `index-nav-hero.html`, `index-no-sidebar.html`, `index-slider.html`, `portfolio.html`, `pricing.html`, `product/tag.html`, `services.html`, `user/address/edit.html`, `user/order-tracking.html`, `user/order.html`, `user/order/order.html`, `user/orders/order.html`, `user/reset/reset.html`, `user/return-form.html`, `user/wishlist.html`.

## Endpoints

**Legacy behavior and intended replacement.** The right column maps the planned migration. The Phase A HTTP table covers accounts and the [Phase E HTTP table](docs/PHASE-E.md#api) covers storage. All routes start with `/api`. Legacy PHP uses plain-text responses for many operations, and scan returns JSON. Move request construction into frontend services and validation into both tiers.

| Legacy operation | Parameters and evidence | Proposed route |
| --- | --- | --- |
| GET editor.html | Static shell, defaultPages and templates | React shell and bundled read-only templates |
| GET editor.php | Replaces the default list with a filesystem glob for my-pages and demo HTML | GET /pages, GET /pages/:id |
| GET selected HTML file | Iframe load and view link | GET /pages/:id/preview, isolated and authorized |
| POST save.php | file, html. Truncates HTML to 2 MiB, checks PHP patterns, forces html extension, creates folders | PUT /pages/:id. Reject oversize with a clear size error, never truncate |
| POST save.php | file, startTemplateUrl. Reads a local template instead of submitted HTML | POST /pages with a fixed template ID, title, logical folder and filename |
| POST save.php?action=rename | file, newfile. The UI also sends duplicate but PHP always renames | PATCH /pages/:id and separate POST /pages/:id/duplicate |
| POST save.php?action=delete | file. Removes the file | DELETE /pages/:id after confirmation |
| POST save.php?action=saveReusable | type, name, html. Writes a block or section | POST /blocks and GET /blocks filtered by kind. Scope by owner |
| GET save.php?action=oembedProxy | url. Seven string prefixes, server fetch, JSON response | POST /oembed with provider and public URL. Returns plain metadata |
| GET scan.php, optional POST | mediaPath only read via POST. Folder tree includes name, type, path, items or size | GET /media with owner and logical folder filters |
| POST upload.php | Multipart file, mediaPath, onlyFilename. Extension list ico, jpg, jpeg, png, gif, webp. Returns a filename or path | POST /media and authenticated GET /media/:id/content |
| Media rename/delete | Gallery calls HTML-oriented rename and delete endpoints. Rename body also needs correct encoding | PATCH /media/:id and DELETE /media/:id |
| POST /save.php in save.js | Express static helper uses a 200 MB form parser and handles HTML writes only | Retire, use the PHP behavior above as the functional reference |
| POST api.openai.com/v1/completions | Legacy browser call, prompt and text response, old instruct model and empty key in shell | POST /ai. Server calls Responses and validates returned fragments |
| None in old app | Account lifecycle and health | POST /auth/register, /auth/login, /auth/refresh and /auth/logout, GET /auth/session, /auth/me and /health |

**Static and optional endpoints**

- GET `resources/google-fonts.json`, remote Google Fonts CSS and font hosts. GET `resources/line-awesome.html`, `resources/svg/icons/{set}/index.html` and `resources/svg/separators/{set}/index.html`. SVG changes can fetch an asset URL. Restrict custom inputs to approved sources and sanitized content.
- The old ZIP plugin issues GETs for CSS, JavaScript and images. Carousels use local Swiper files. Chart.js and Lottie use remote scripts. Forms, maps, video, social and payment links are page content, not app API endpoints.
- Optional Openverse requests use `api.openverse.engineering/v1/auth_tokens/token/` and `/v1/images`. Verify current provider support before any optional port. Search supports metadata, licenses, filtering and pagination.
- Optional server controls query `/admin/?module=editor/editor&action=productsAutocomplete`. The generic autocomplete control can request a configured URL with parameters. The TinyMCE example names `postAcceptor.php`. Neither service is supplied.
- The save drawer references an unexpanded CMS admin path ending in `index.php?module=editor/editor&action=save`. The dashboard uses the same placeholder root. The dormant Config loader names `default.json`. Demo checkout JavaScript uses a configurable regions URL. These are outside the standalone PHP handlers.

### Embed routing

The generic embed accepts URL and size fields. The old resolver tries a provider URL and falls back to a proxy if the direct response fails. Its separate transformation list covers YouTube, Vimeo, Google Maps and Dailymotion. The PHP prefixes are www.youtube.com, www.vimeo.com, www.x.com, x.com, publish.twitter.com, www.twitter.com and www.reddit.com over HTTPS. They cover only a subset of provider URLs. Even the Vimeo endpoint uses a different hostname.

The following are the exact 31 distinct endpoints behind 53 rules in `libs/builder/oembed.js`. These are inventory entries, not an authorization list or a claim of availability.

| Provider endpoint | Rules |
| --- | --- |
| `https://www.youtube.com/oembed` | 6 |
| `https://vimeo.com/api/oembed.json` | 2 |
| `https://www.dailymotion.com/services/oembed` | 2 |
| `https://www.flickr.com/services/oembed/` | 2 |
| `https://api.smugmug.com/services/oembed/` | 1 |
| `https://www.scribd.com/services/oembed` | 1 |
| `https://publish.twitter.com/oembed` | 6 |
| `https://soundcloud.com/oembed` | 1 |
| `https://www.slideshare.net/api/oembed/2` | 1 |
| `https://embed.spotify.com/oembed/` | 1 |
| `https://api.imgur.com/oembed` | 1 |
| `https://issuu.com/oembed_wp` | 1 |
| `https://app.mixcloud.com/oembed/` | 1 |
| `https://www.ted.com/services/v1/oembed.json` | 1 |
| `https://animoto.com/oembeds/create` | 1 |
| `https://www.tumblr.com/oembed/1.0` | 1 |
| `https://www.kickstarter.com/services/oembed` | 2 |
| `https://www.reverbnation.com/oembed` | 1 |
| `https://www.reddit.com/oembed` | 1 |
| `https://speakerdeck.com/oembed.json` | 1 |
| `https://api.screencast.com/external/oembed` | 1 |
| `https://read.amazon.com/kp/api/oembed` | 3 |
| `https://read.amazon.co.uk/kp/api/oembed` | 2 |
| `https://read.amazon.com.au/kp/api/oembed` | 2 |
| `https://read.amazon.cn/kp/api/oembed` | 2 |
| `https://read.amazon.in/kp/api/oembed` | 1 |
| `https://www.someecards.com/v2/oembed/` | 3 |
| `https://www.tiktok.com/oembed` | 2 |
| `https://www.pinterest.com/oembed.json` | 1 |
| `https://www.wolframcloud.com/oembed` | 1 |
| `https://api.anghami.com/rest/v1/oembed.view` | 1 |

### Production acceptance conditions

- Use a server-derived user ID on every read, write, preview, file and block request. Check cross-user requests, expiring access, refresh rotation, revocation, sign-out and an expired session during editing. Treat database IDs as identifiers only. Validate inputs, request sizes and rate limits on the backend, with client feedback.
- Keep page names as metadata. Use generated storage keys, bounded paths and isolated volumes for uploads. Verify decoded type, allowed image formats, byte count and dimensions. Handle partial writes and orphan removal. Keep raw SVG out of the image upload path unless independently sanitized.
- Keep editable Bootstrap HTML in a script-inert iframe. Validate markup, URL schemes, CSS and embed sources whenever loading, saving, reopening, pasting, importing or accepting AI output. Use a separate sandboxed preview for permitted runtime scripts with no parent privileges, account tokens or shared storage. Apply CSP and restrictive network policies. Avoid combining same-origin access and arbitrary script execution.
- For oEmbed, construct endpoints from approved provider definitions. Validate protocol, hostname, port, DNS results, connection address, redirects, duration, size and response type. Reject local or private destinations and unsafe embeds. Proxy failures must leave the previous content intact.
- Keep keys in backend environment variables, separate public Vite settings, and ship examples without secrets. The backend uses the [Responses endpoint](https://developers.openai.com/api/docs/guides/migrate-to-responses/) and configurable [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) by default. Use bounded responses, timeouts, safe errors and an explicit disabled state when unconfigured.
- Require persistent MongoDB and media volumes, frontend/backend/database health checks and clean startup on Windows and Unix. Include `docker-compose.yml`, `.env.example`, `start.sh`, `start.bat`, setup and test instructions in Phase A. Preserve license and copyright records, and mark each adapted file.

## Review record

| Gate | Result | Next evidence required |
| --- | --- | --- |
| Source inventory | Completed, limitations recorded | [Checks and exceptions](docs/CHECKS.md) and [license review](docs/LICENSES.md) |
| Choices O1–O8 and missing style sources | Scope recorded | O3, O7 and the selected CSS options from O8 are implemented. Two original preset sources were available. |
| A · 28 December 2026 | Approved | Clean ZIP extraction, production build and 16 tests passed. See [test commands and deployment limits](docs/PHASE-A.md). |
| B · 28 December 2026 | Approved | 26 tests passed after a clean ZIP extraction. UI and engine results are in [Phase B](docs/PHASE-B.md). Container execution remains unverified. |
| C · 28 December 2026 | Approved | 43 tests passed from a clean extraction. [Canvas walkthrough and tests](docs/PHASE-C.md). Saving is scheduled for E. |
| D · 29 December 2026 | Approved | 57 tests passed from a fresh ZIP extraction. [Inspector walkthrough and verification](docs/PHASE-D.md). |
| E · 29 December 2026 | Approved | [Content management, storage tests and limitations](docs/PHASE-E.md). |
| F · 29 December 2026 | Awaiting review | [Source, export, provider checks and test results](docs/PHASE-F.md). |

### Phase F implementation notes

| ID | Implemented scope and limits |
| --- | --- |
| F1 | CodeMirror 5 in the HTML and custom CSS tray and selected-element dialog. Selection marking, find, format, line numbers, wrapping, stale draft checks and undo. Server validation rejects executable markup. |
| F2 | Detached HTML output retains the doctype, page CSS and preset. Copy HTML or download it. Packaged scripts can run in a separate opaque-origin preview. User scripts remain disabled. |
| F3 | Website ZIP includes current edits and optionally other saved pages, nested paths, local media, CSS dependencies, WOFF2 fonts, runtime files and notices. Missing files, links and external resources appear in the export notes. |
| F4 | Backend-only Responses requests. Explicit prompt content, response history in the open dialog, append or replace, clear, undo and disabled state. Controlled responses were used for testing. |
| F5 | Session recovery in the editor, new-page shortcut, save drawer, dialogs and per-provider metadata lookup. A provider response cannot supply executable content. No CMS backend was added. |

**Phase F verification** · 93 tests passed from the clean extraction, including 21 backend, 15 frontend unit and 57 Chromium tests. See [release checks and remaining limits](docs/PHASE-F.md#verification).

### Phase E implementation notes

| ID | Included in this release | Boundary |
| --- | --- | --- |
| E1 | Search, filter, expand and collapse, local previews, category and quick insertion, the nine additional Landing blocks, and two undoable presets. | 180 thumbnail files. Missing thumbnails use icons. An, Ideea and Visionary lack original sources. |
| E2 | Select and reveal sections and children, edit labels, drag to reorder, undo, redo and confirm deletion. | Section ordering uses direct body children. Mobile users can use the selection toolbar. |
| E3 | 51 original page entries plus the empty Bootstrap starter, nested logical folders, page search, new page from saved or built-in templates, rename, duplicate, preview, reload and confirmed delete. | Demo pages are static. Scripts, unsupported styles and remote assets are removed or substituted. No live CMS, commerce actions or email sending. |
| E4 | Save, Save as, Ctrl/Cmd+S, undo across the save point, stale-write detection, and named reusable blocks or sections with local styles. | Built-in templates are protected. Users may use any saved copy as a starter. Saving is explicit. |
| E5 | Private uploads, folder navigation, URL hash, breadcrumbs, search, multi-image gallery insertion, file names, dimensions, sizes, rename and confirmed deletion. Openverse search and credit metadata. | JPEG, PNG, GIF and WebP uploads are converted to WebP. Video uses URL controls and SVG uses the separate vector picker. Two external previews returned 502. Original images remain externally hosted. |

**Phase E verification** · 74 tests passed from a clean extraction, comprising 16 backend, 11 frontend unit and 47 Chromium tests. The restart check preserved the saved page, preset, reusable section and exact uploaded image bytes. Separate phone and account-switch checks passed. Openverse returned two pages of results with intermittent thumbnail failures. Compose configuration passed validation. The Docker engine and Windows launcher were unavailable. See the [results and limitations](docs/PHASE-E.md#results).

### Phase D implementation notes

The original feature lists and script inventory remain the baseline. These historical notes describe the Phase D review package.

| ID | Implemented | Boundaries |
| --- | --- | --- |
| D1 | React inspector on either side. Content, Style and Advanced panels, conditional fields, reset buttons, typed values and reversible transactions. | Text fields edit plain text. The selection toolbar handles sanitized HTML. |
| D2 | Element, inline and shared class styling. Five width thresholds, default, hover, active and even states, page CSS, declarations and Bootstrap variables. | Rules accepts supported declarations. Full code editing is scheduled for F. |
| D3 | Image links, heading and list tags, options, grids, tables, gallery, flip box, tab pairs, accordion, slider, social links and SVG changes. | Swiper runs on disposable preview copies. Media uses URL fields until E. |
| D4 | Page title, keywords, description, section containers, backgrounds, parallax, overlays and six editable divider shapes. | YouTube backgrounds retain a URL and placeholder. |
| D5 | Chart.js and local Lottie canvas rendering, map and video settings, opt-in external previews, PayPal fields, Twitter and 27 presets plus generic embed. | No live checkout, general oEmbed fetching or third-party scripts inside the editable page. Provider content and remote delivery are unverified. |
| D6 | Font selection and cleanup, HEX, RGB and HSL, classes, 1,544 SVG shapes, 1,394 font icon entries, animation timing and replay. | Uses React controls and the Web Animations API. Web fonts require network access. |

**Verification details** · 9 backend, 11 frontend and 37 Chromium tests passed on Linux. Checks included 79 component IDs, 287 sample property inputs and 28 embed configurations. Compose validation passed. Docker startup, Windows, live providers and full HTML equivalence remain unverified. See the [Phase D verification record](docs/PHASE-D.md#verification).

### Phase C implementation notes

The original inventory remains the reference. The active data files now have 79 component, 176 section and 18 block insertion templates. These include the nine optional Landing blocks. Five style names remain browse-only. Each adapted markup and matching file has a modification notice. See [licenses and changes](docs/LICENSES.md).

| ID | Current implementation | Scope still pending |
| --- | --- | --- |
| C1 | Match by attribute, class, pattern or tag. Hover label, outline, path, inspector and selection toolbar track the live DOM. Preview hides editor controls. | Property widgets and component-specific behaviors belong to D. |
| C2 | Drag items and existing nodes, use before, after or inside indicators, reject cycles and incompatible children, cancel on Escape or outside drop, and support absolute positioning. | External widgets use local placeholders. Provider behavior belongs to later phases. |
| C3 | Use the contextual picker for explicit placement, add blank sections and insert templates before a top-level footer. The source view excludes temporary helpers. | Full page and section management belongs to E. |
| C4 | Move, select parent, duplicate with remapped IDs, confirm removal and edit or manually translate eligible text. | Saving a reusable element belongs to E. The AI action belongs to F. |
| C5 | Eight handles change image, figure and video dimensions or widget CSS sizes. The engine translates scaled viewport coordinates and watches the selection for layout changes. | Test on physical touch devices and other browser engines. |
| C6 | Inline editing supports text formatting, safe links, colors, fonts, size, alignment, line breaks, plain-text paste, finish and cancel. Chromium uses browser editing commands. | Complete HTML and CSS editing is reserved for F. The manual markup dialog is limited to basic text markup. |
| C7 | Per-document history keeps 100 completed changes. It restores position, sizing and edited content, invalidates redo branches and tracks a clean revision. Leaving or reloading prompts before discarding changes. | History for property styles and stylesheet edits will arrive with those controls. Persistent save checkpoints belong to E. |

**Verification.** Clean installs, Vite production build, 9 backend tests, 11 frontend unit tests and 23 Chromium tests passed. The catalog test checked all 273 insertion templates in the DOM. The cancellation test also passed four repeated executions. The account and upload directory survived a local process restart. The shell script and both Compose configurations validated. Docker Engine and Windows execution remain unverified. See the [Phase C test record](docs/PHASE-C.md#verification). The previous phase records below describe the corresponding earlier builds.

### Phase B implementation notes

The workflow table above describes the original behavior. The evidence below distinguishes what was exercised from later editing requirements.

| ID | In this checkpoint | Deferred scope |
| --- | --- | --- |
| B1 | Home loads first. Four template routes, search, section names, selection path, layer tree, read-only style list and source tray. Late requests cancel on switch. Broken and mismatched files produce a retry action. | The other 47 original page entries and writable page records belong to E. Writable CSS belongs to F. |
| B2 | User-resizable panels, collapsible rails, modal drawers at 1030 px and below, Inspect on the left when the right panel closes, movable and resizable navigator with left docking. | Only the desktop shell floats the navigator. |
| B3 | Preview, fullscreen, reload, new-tab preview, hidden-element display, navigator, Light/Dark/System, viewport and zoom controls and a read-only Save options drawer. | Undo, redo and free positioning in C, saving in E and downloads in F. Unavailable actions stay disabled. |
| B4 | Five exact source breakpoint widths, same-device reset, fit, 10–100% manual zoom and outline recomputation. | Pointer manipulation at each scale in C. |
| B5 | Stored theme, keyboard focus return, dismissible notices, no-result messages, loading, integrity failure and retry. | Unsaved warnings and successful write states require mutable content. |
| B6 | Expandable DOM-based layer tree, hover outlines from the list, jump, click-to-inspect, parent controls and breadcrumbs. A test-only inserted section appeared in the tree and disappeared after reload. | Full component matching and editing tools in C and D. |

The browser automatically starts on a smaller viewport for phones and tablets. The editor can browse the 79 resolved components, 176 sections, 9 active and 9 extra blocks, and 5 style names. These are metadata entries. The original registration and script tables remain the unmodified baseline for comparison. Openverse and the additional CSS controls stay scheduled with their related features.

**Verification.** Ran clean npm installs, `npm test` in both packages, `npm run build`, `npm run test:e2e`, a local process restart check, `sh -n start.sh` and Compose config validation with and without the example environment. The suites passed 9 API, 5 frontend unit and 12 browser tests. Also opened the editor under Vite development mode. Docker Engine and Windows were unavailable. [Deployment limits and test details](docs/PHASE-B.md#verification).

### Phase A implementation notes

- Modified this inventory, the project README and the licensing review for Phase A. The legacy source files and their original notices remain unchanged.
- Added register, login, logout, refresh, session discovery, profile and readiness endpoints. Added read-only, authenticated metadata routes for pages, reusable entries and media. The exact paths and validation rules are in [the API table](docs/PHASE-A.md#http-api).
- Confirmed general and credential limits, duplicate handling, direct expiration checks, single-use token rotation, concurrent refresh behavior, replay rejection, logout and data isolation using a real MongoDB test instance.
- Ran the compiled React interface through a local Nginx proxy and Express in Chromium. Verified sign-in, dark mode, recovery from a missing access cookie, two tabs, an API failure and responsive layouts. Verified the same session and file directory across local process restarts.
- Validated Compose with default and sample settings. Container execution and named-volume behavior still require a Docker engine. The user-facing editor, file mutations, uploaded assets and plugin operations belong to later phases.
