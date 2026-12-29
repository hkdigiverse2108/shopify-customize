# Original-source checks

**Scope** · Offline archive inspection, registry execution and targeted JavaScript checks. This is the baseline for comparison during implementation. The results below belong to the supplied VvvebJs snapshot.

## Input integrity

| Input archive | Entries including folders | SHA-256 |
| --- | --- | --- |
| `WebBuilder(1).zip` | 600 | `b959b443ac0f4c260f89aa32a6b0a0c2c4fdc227c752d02749793dfdf273c7c6` |
| `landing-431a6509dc4b4f4d9a31e9dc9ec6c59a7494ebc5.zip` | 1085 | `e546f2b6f26fe18a05fb9f086cc517456df33ee1f2b80523776e9b04e07d1163` |

Both ZIP CRC checks passed. The uploaded editor Git metadata points to `1acbab7ebfe3e7b004f1f18c039d26550fc04bd8`. Its index records a mode-160000 submodule at `demo/landing` with ID `431a6509dc4b4f4d9a31e9dc9ec6c59a7494ebc5`. The landing ZIP comment matches this ID. The manifest fingerprints the actual files, independent of the recorded revision.

The audit read 1,418 files excluding the Git database, including editor source, HTML partials, generated pages, media, SCSS, libraries, build manifests and license files. HTML templates and assets were parsed automatically. Behavior tracing focused on the built shell, editor modules and backend handlers. No upstream code was edited.

## Checks performed

| Check | Actual result |
| --- | --- |
| HTML parsing and script classification | 35 active local script sources found, all present. Two executable inline scripts. Nine commented references and 37 script templates. |
| Node.js syntax parsing | 69 standalone JS files and 2 inline shell scripts checked. All 35 active script files and both inline scripts parsed. One inactive Bootstrap Colorpicker adapter failed. |
| Registry extraction | Ran builder and catalog registrations in shell order using Node.js with stand-ins for browser APIs. Extracted default page data before GUI startup. Evaluated server and extra block files separately after taking a baseline snapshot. No network or persistent writes from the legacy scripts. |
| Default pages | 51 unique paths exist. All three new-page template choices also resolve. |
| Palette | 80 referenced IDs, 79 resolved, 36 additional registered IDs. No missing section or active block registration. |
| Inherited properties | 4,768 active property rows including inherited repeats. All resolve to a known input definition. Additional optional server rows are distinguished by their component IDs. |
| Page references | Resolved script src, stylesheet href, image and media sources and posters against each page’s base URL. 25 distinct missing local asset paths across the default pages. CSS imports, inline URLs, srcset, external availability and runtime requests are outside this check. |
| Browser | The installed Chromium launcher pointed to a missing executable. No visual or end-to-end tests ran. |
| Services | PHP requests, database, authentication, AI, third-party embeds and Docker startup were not executed. There is no BlockNest implementation in this checkpoint. |

## Isolated legacy checks

Node.js exercised the original matching, cleanup and history methods with minimal node-shaped objects and event stand-ins. These results describe individual functions only.

| Check | Observed result |
| --- | --- |
| Heading matches h2 | Pass |
| Bootstrap button class lookup | Pass |
| Remove insertion helper | Pass |
| Remove helper stylesheet | Pass |
| Preserve ordinary Bootstrap markup | Pass |
| Undo text edit | Pass |
| Redo text edit | Pass |
| Discard redo branch after edit | Pass |
| Reset undo list | Pass |
| Move restoration to last position | Error |
| Restore clean state after undoing the only change | Mismatch |

The move test sets an old parent and a null old sibling, then requests undo. The original branch appends a variable named `node` instead of `mutation.target`. The clean-state test adds one edit, undoes it and reads `hasChanges()`. It still returns the history length even when the undo cursor is back at its initial position. Preserve redo history while tracking the saved position independently.

## Source discrepancies to test against

| Source area | Evidence and target handling |
| --- | --- |
| Component lookup | `html/btn-link` is listed but absent. The palette loader skips it. The registered `html/btn` already emits a styled link and exposes a link class. Keep the original distinction. The table-body matcher is registered twice and the later definition wins. |
| Property keys | The original repeats keys, including grid columns, slides-per-view and animation delay. Use stable row IDs so multiple controls survive React rendering. Some unlisted elements are only star-icon placeholders. |
| Reusable save | `builder.js` guards the network call with `typeof saveUrl` although the shell initializes `saveReusableUrl`. Test persistence across a hard reload. |
| File operations | PHP rename ignores the duplicate flag. Page deletion checks a different page field than the initial page definitions. Some handlers inspect JSON-like fields on plain text. Refresh the UI only after confirmed writes. |
| Media | The picker permits multiple files but the upload handler reads the first. Add-selected takes one checked item. Media rename posts a plain object, and both media actions use HTML-only file routes. The hard-coded media path changes at startup. Confirm paths from nested pages. |
| Event names | Some iframe, selection, style and HTML export events are emitted as `Vvveb.*` but subscribed to as `vvveb.*`. Normalize the bridge and test focus in shell, iframe, text fields and code editors. |
| Toolbar | `showChanges` and `searchPages` appear as GUI actions with no matching methods. Bootstrap can open the drawer independently. Its sample product rows and template URL are CMS placeholders. |
| Theme and assets | All five preset CSS targets are absent. Only Gold dark and Marcellus have source SCSS and local thumbnails. The unlisted PDF and Embed matchers reference missing icons. The five legacy section previews and nine interactive block previews depend on remote hosts. |
| Styling isolation | Seven older demos directly link to the original editor CSS. Extract the Bootstrap rules they require instead of carrying the full shell into the frame. Test frame styling at all five widths. |
| Media and security | Some example URLs contain credential-like query fields. Never send, copy or log these strings. Use placeholders or cleared, locally licensed assets. The optional Openverse configuration must be replaced if requested. |
| Code and preview | The legacy run-JS flag changes the body update path without providing an execution boundary. Rendering supplied or AI-produced HTML as trusted UI would violate the production requirements. |
| No commerce inference | Several storefront and account pages depend on absent Vvveb CMS scripts. Their visual templates are included. Their forms and sample content do not establish a working commerce backend. |

## Missing page-linked scripts and styles

The full [asset matrix](page-assets.csv) includes media paths, external hostnames and the affected page IDs. “Absent” means the resolved local path is missing. A similarly named vendor file may exist elsewhere.

| Category | Unresolved path | Pages |
| --- | --- | --- |
| script | `demo/landing/js/popper.min.js` | 38 |
| script | `js/app.js` | 38 |
| script | `js/app/cart.js` | 38 |
| script | `js/app/checkout.js` | 1 |
| script | `js/app/filter.js` | 3 |
| script | `js/app/theme.js` | 38 |
| script | `js/libs/glightbox/glightbox.min.js` | 38 |
| script | `js/vendor/popper.min.js` | 2 |
| style | `demo/landing/css/fonts.css` | 38 |
| style | `js/libs/glightbox/glightbox.css` | 38 |

## Syntax coverage

| File or inline source | Node syntax result |
| --- | --- |
| `demo/landing/blocks/blocks.js` | OK |
| `demo/landing/gulpfile.js` | OK |
| `demo/landing/js/aos.js` | OK |
| `demo/landing/js/bootstrap.min.js` | OK |
| `demo/landing/js/cart.js` | OK |
| `demo/landing/js/checkout.js` | OK |
| `demo/landing/js/jquery.min.js` | OK |
| `demo/landing/js/service-worker.js` | OK |
| `demo/landing/js/theme.js` | OK |
| `demo/landing/js/vvvebjs.js` | OK |
| `demo/landing/scss/bootstrap/tests/jasmine.js` | OK |
| `demo/landing/scss/bootstrap/tests/sass-true/register.js` | OK |
| `demo/landing/scss/bootstrap/tests/sass-true/runner.js` | OK |
| `demo/landing/sections/sections.js` | OK |
| `demo/landing/styles/styles.js` | OK |
| `demo/offcanvas/offcanvas.js` | OK |
| `gulpfile.js` | OK |
| `import-script.js` | OK |
| `js/bootstrap.min.js` | OK |
| `js/popper.min.js` | OK |
| `libs/aos/aos.js` | OK |
| `libs/autocomplete/autocomplete.js` | OK |
| `libs/bootstrap-colorpicker/js/bootstrap-colorpicker.min.js` | OK |
| `libs/builder/blocks-bootstrap4.js` | OK |
| `libs/builder/builder.js` | OK |
| `libs/builder/components-bootstrap4.js` | OK |
| `libs/builder/components-bootstrap5.js` | OK |
| `libs/builder/components-common.js` | OK |
| `libs/builder/components-elements.js` | OK |
| `libs/builder/components-embeds.js` | OK |
| `libs/builder/components-html.js` | OK |
| `libs/builder/components-server.js` | OK |
| `libs/builder/components-widgets.js` | OK |
| `libs/builder/inputs.js` | OK |
| `libs/builder/oembed.js` | OK |
| `libs/builder/plugin-ai-assistant.js` | OK |
| `libs/builder/plugin-aos.js` | OK |
| `libs/builder/plugin-bootstrap-colorpicker.js` | Unexpected token ')' |
| `libs/builder/plugin-ckeditor.js` | OK |
| `libs/builder/plugin-codemirror.js` | OK |
| `libs/builder/plugin-coloris.js` | OK |
| `libs/builder/plugin-google-fonts.js` | OK |
| `libs/builder/plugin-jszip.js` | OK |
| `libs/builder/plugin-media.js` | OK |
| `libs/builder/plugin-tinymce.js` | OK |
| `libs/builder/section.js` | OK |
| `libs/builder/sections-bootstrap4.js` | OK |
| `libs/builder/undo.js` | OK |
| `libs/codemirror/lib/clike.js` | OK |
| `libs/codemirror/lib/codemirror.js` | OK |
| `libs/codemirror/lib/css.js` | OK |
| `libs/codemirror/lib/formatting.js` | OK |
| `libs/codemirror/lib/htmlmixed.js` | OK |
| `libs/codemirror/lib/search.js` | OK |
| `libs/codemirror/lib/searchcursor.js` | OK |
| `libs/codemirror/lib/xml.js` | OK |
| `libs/coloris/coloris.js` | OK |
| `libs/coloris/coloris.min.js` | OK |
| `libs/jszip/filesaver.js` | OK |
| `libs/jszip/filesaver.min.js` | OK |
| `libs/jszip/jszip.js` | OK |
| `libs/jszip/jszip.min.js` | OK |
| `libs/media/media.js` | OK |
| `libs/media/openverse.js` | OK |
| `libs/swiper/swiper-bundle.min.js` | OK |
| `save.js` | OK |
| `scss/bootstrap/tests/jasmine.js` | OK |
| `scss/bootstrap/tests/sass-true/register.js` | OK |
| `scss/bootstrap/tests/sass-true/runner.js` | OK |
| `editor.html L2335` | OK |
| `editor.html L2422` | OK |
