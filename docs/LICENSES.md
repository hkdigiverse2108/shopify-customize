# Third-party inventory

## Phase F additions

Modified on 29 December 2026 for BlockNest. The tools and engine adapters are new implementations. The site generator adds local runtime dependencies on a detached copy. The export includes license notices and the upstream credits.

| Material | License and changes |
| --- | --- |
| [CodeMirror 5](../frontend/public/licenses/codemirror.txt), [js-beautify](../frontend/public/licenses/js-beautify.txt) | MIT. Code editing, syntax, find and formatting. |
| [JSZip](../frontend/public/licenses/jszip.txt) and [dependencies](../frontend/public/licenses/jszip-dependencies.txt) | JSZip is used under the MIT option. Browser ZIP assembly only. |
| [Bootstrap](../frontend/public/licenses/bootstrap.txt), [Popper](../frontend/public/licenses/popper.txt), [AOS](../frontend/public/licenses/aos.txt) | MIT. Unmodified distribution files under [runtime](../frontend/public/runtime/). Popper is bundled with Bootstrap. |
| [Swiper](../frontend/public/licenses/swiper.txt), [Chart.js](../frontend/public/licenses/chartjs.txt), [kurkle/color](../frontend/public/licenses/kurkle.txt), [Lottie](../frontend/public/licenses/lottie.txt) | Local distribution files with the same notices as the Phase D rendering dependencies. BlockNest provides the initialization code and Orbit sample. |
| [Landing images](../frontend/public/landing/img/) and styles | Two unmodified local SVG backgrounds from Landing. The generated site rewrites dependency paths and uses WOFF2 copies of the supplied fonts. See [Landing](LANDING-LICENSE.txt), [Inter](../frontend/public/licenses/landing-inter.txt) and [Icons8 notice](../frontend/public/licenses/line-awesome-notice.txt). |
| [Backend dependencies](../backend/package-lock.json) | PostCSS 8.5.35 and ipaddr.js 2.5.0 declare MIT in the packages. Used on the server for CSS parsing and address checks. |

## Phase E additions

Modified on 29 December 2026 for BlockNest. Retain the [VvvebJs license](../LICENSE), [Landing license](LANDING-LICENSE.txt), [Bootstrap MIT notice](../frontend/public/licenses/bootstrap.txt) and [upstream credits](UPSTREAM-CREDITS.md).

| Material | Origin and changes |
| --- | --- |
| [Starter catalog](../frontend/src/features/pages/pages.json) | The 44 Landing and seven VvvebJs demo pages plus the separate empty Bootstrap starter are adapted from the supplied projects by Ziadin Givan and contributors. Each JSON snapshot has a change notice. The Bootstrap examples retain MIT attribution. Scripts, unsupported embeds and unreviewed remote resources are removed or replaced. |
| [Preview files](../frontend/public/landing/screenshots/) and [color swatches](../frontend/public/landing/demo/img/) | Original thumbnails and blue, green and navy GIF swatches from the supplied Landing tree under its repository license. Individual photo and trademark rights are not itemized. Review or replace demo assets before publishing. |
| [Gold dark and Marcellus](../frontend/public/landing/css/styles/) | Compiled from the supplied Landing SCSS with change notices and a corrected IBM Plex Sans family name. Remote fonts load on demand. No new font binaries are embedded. |
| [API dependencies](../backend/package-lock.json) | The installed package metadata identifies parse5 8.1.1 and multer 2.5.0 as MIT and sharp 0.35.6 as Apache-2.0. Packages and platform libraries are installed by npm. Preserve their notices when distributing container images or binaries. |

Openverse images remain external. The search dialog exposes the source, creator, license and terms for each returned result. Check the work and required attribution before publication. The app supplies no license for third-party works.

## Phase D additions

Modified on 29 December 2026. Source notices from VvvebJs and Landing remain in the data files and [upstream credits](UPSTREAM-CREDITS.md). The inspector and engine modules are BlockNest implementations.

| Material | License and changes |
| --- | --- |
| [Property registries](../frontend/src/features/properties/data/) and [templates](../frontend/src/features/components/markup/components.json) | Adapted from the supplied VvvebJs and Landing definitions. Copyright 2017 Ziadin Givan and contributors, Apache 2.0. Converted property metadata, targets, supported choices, placeholders and local widget defaults. |
| [Line Awesome by Icons8](https://icons8.com/line-awesome) | [MIT text](../frontend/public/licenses/line-awesome.txt) and [supplied notice](../frontend/public/landing/fonts/line-awesome/NOTICE.txt). Extracted paths from the supplied Line Awesome gallery into the [local shape catalog](../frontend/public/catalog/vectors.json), converted basic polygons and rectangles to paths, retained a built-in subset and mapped icon names to existing WOFF2 font glyphs. Credit Icons8 on public pages and check brand rights before publication. |
| Google Fonts | Only catalog names are bundled. Selecting a remote family requests its stylesheet and font files from Google. Check the chosen family's license before redistributing files. |
| Chart.js 4.5.1 and @kurkle/color 0.3.4 | MIT. See [Chart.js notice](../frontend/public/licenses/chartjs.txt) and [color notice](../frontend/public/licenses/kurkle.txt). Loaded through a local bundle. |
| lottie-web 5.13.0 | [MIT](../frontend/public/licenses/lottie.txt). The light canvas renderer uses an original [BlockNest sample animation](../frontend/public/animations/orbit.json). |
| Swiper 14.5.0 | [MIT](../frontend/public/licenses/swiper.txt). Its JavaScript and CSS load on demand for slider preview. |

## Phase C additions

Modified on 28 December 2026 for the BlockNest editing workflow. The source references remain [VvvebJs](https://github.com/givanz/VvvebJs) and the supplied [Landing revision](https://github.com/givanz/landing/tree/431a6509dc4b4f4d9a31e9dc9ec6c59a7494ebc5) by Ziadin Givan and contributors. Preserve the copyright notices, [Apache license](../LICENSE), [Landing license](LANDING-LICENSE.txt) and [upstream credits](UPSTREAM-CREDITS.md).

| Material | License and changes |
| --- | --- |
| [Component and block markup, plus sections by category](../frontend/src/features/components/markup/) | Adaptations of the supplied VvvebJs and Landing registrations. The JSON files carry modification notices. Scripts, remote embeds, event handlers and embedded stylesheets are omitted. Local demo images replace missing or remote assets. Remote widgets are represented by inert content. Some elements are wrapped to give an insertion one root. |
| [Component matching data](../frontend/src/engine/matchers.json) | Reduced to names, keys, matching rules and resize modes from the supplied registries. Modified for the independent JavaScript engine. |
| [DOMPurify 3.5.2](https://github.com/cure53/DOMPurify) | Copyright Cure53 and other contributors. Used under the [Apache 2.0 license](../frontend/public/licenses/dompurify.txt) for the manual HTML input. |
| Editor toolbar, thumbnails and sample media | Reuses the already documented Lucide icons, bundled Landing assets and the Phase A lake photograph. No new remote fonts or plugin bundles. |

The source inventory below remains historical. A provider placeholder does not convey permission to redistribute the provider's content. Before commercial publication, verify individual demo image, icon and trademark rights or replace those assets.

## Phase B additions

Modified for the BlockNest editor checkpoint on 28 December 2026. The source archive uses [VvvebJs](https://github.com/givanz/VvvebJs) with the supplied [Landing snapshot](https://github.com/givanz/landing/tree/431a6509dc4b4f4d9a31e9dc9ec6c59a7494ebc5). Preserve the original Apache license files, Ziadin Givan's copyright notices and [credits](UPSTREAM-CREDITS.md).

| Files under frontend/public | Attribution and changes |
| --- | --- |
| `landing/index.json`, `contact.json`, `blank.json` and `error404.json` | Modified snapshots of the corresponding Landing HTML files, by Ziadin Givan and contributors. Each has a change notice. Scripts, inline handlers, external loading, the map iframe and unsupported document directives were removed. Local paths were resolved, original inline property values are reapplied through the frame DOM, and missing menu artwork uses the supplied template logo. |
| `landing/css/style.bundle.css` and `custom.css` | Copied unchanged from the supplied theme. The bundle identifies Bootstrap 5.3.8 and retains its MIT header. [Bootstrap license](../frontend/public/licenses/bootstrap.txt). |
| `landing/fonts/inter` | Supplied WOFF2 assets with [the original OFL notice](../frontend/public/landing/fonts/inter/LICENSE.txt). |
| `landing/fonts/line-awesome` | WOFF2 assets for [Line Awesome by Icons8](https://icons8.com/line-awesome). [MIT license from Icons8](../frontend/public/licenses/line-awesome.txt) and [the bundled notice](../frontend/public/landing/fonts/line-awesome/NOTICE.txt). |
| `landing/demo/img` | Local logo and WebP assets from the supplied Landing snapshot for the four template previews. The theme has a repository-level Apache license. Individual photographer and trademark clearances are not itemized. Review or replace demo imagery before publishing a site commercially. |

The read-only catalog is derived from the registration inventory. The new JavaScript engine and JSX are original implementations. The legacy CMS, PHP handlers, third-party JavaScript plugins and the optional icon catalogs remain outside the new runtime.

## Phase A additions

Modified for BlockNest Phase A on 28 December 2026. The original licensing review follows this section. The new React and server files were created for this rebuild. The upstream license and copyright documents are unchanged.

| Material | Origin and license | Use |
| --- | --- | --- |
| BlockNest symbol and canvas illustration | Original SVG and CSS authored for this project | Product mark and illustrative sign-in artwork |
| Inter and Manrope | Fontsource variable packages 6.0.1 and 6.0.0, SIL Open Font License 1.1 | Local Latin WOFF2 assets, notices in [Inter](../frontend/public/licenses/inter.txt) and [Manrope](../frontend/public/licenses/manrope.txt) |
| Lucide React 1.96.0 | ISC with the included MIT notice for Feather-derived work | [Complete icon notices](../frontend/public/licenses/lucide-react.txt) |
| Alpine lake photograph | [Luca Bravo on Unsplash](https://unsplash.com/photos/brown-house-near-body-of-water-zAjdgNXsMeg), [Unsplash License](https://unsplash.com/license) | [1080-pixel source](https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1080&q=85) saved as `frontend/public/alpine.jpg` for the illustrative site and screenshots |
| React, React DOM, Scheduler and Zod | MIT | Original license texts under [public/licenses](../frontend/public/licenses/) are included with the web build |
| Express, Mongoose, cookie-parser, Helmet, express-rate-limit and Zod | MIT per the installed package metadata | Dependencies restored from the backend lockfile. The source ZIP excludes node_modules. |
| Vite, React plugin, Supertest and mongodb-memory-server-core | MIT per installed package metadata | Build and test dependencies |
| Playwright test | Apache 2.0 | Browser test dependency. No browser binary is redistributed. |

The Compose configuration references Node.js, Nginx and MongoDB images. The ZIP contains no Docker images, database server binaries, live credentials or test accounts. Dependencies keep their own notices and licenses.

## Original snapshot review

This review covers the supplied versions and their bundled notices. It records evidence and release decisions for BlockNest. The audit ZIP carries the source license files and credits. No font, icon catalog, script bundle, photograph, video or template is repackaged in it.

## Source and code notices

| Material | Evidence | Treatment in the rebuild |
| --- | --- | --- |
| VvvebJs and Landing | Both top-level LICENSE files, both package manifests and Landing README say Apache 2.0. VvvebJs source headers identify Copyright 2017 Ziadin Givan. | Preserve [editor license](../LICENSE) and [theme license](LANDING-LICENSE.txt), original notices and [credits](UPSTREAM-CREDITS.md). Identify adapted files, source and modifications. Keep React and replacement server files distinguishable. |
| `demo/landing/theme.php` | The PHP header says AGPL-3.0-or-later, copyright 2022 Ziadin Givan. A separate theme description says Apache 2.0. | Omit the CMS-only PHP file. Use declarative template assets with clear provenance. |
| `libs/autocomplete/autocomplete.js` | File header says LGPL-3.0-or-later, copyright 2008 Ziadin Givan. | Implement equivalent React controls independently. Keep this code out of the new bundle unless distribution terms are addressed. |
| `builder.js` micro-templating | John Resig MIT credit inside the Apache-licensed file. | React takes over templating. Preserve upstream notices on any retained engine sections. |
| Bootstrap and Popper | Shell Bootstrap 5.3.3, landing Bootstrap 5.3.1 and Popper 2.9.2 report MIT in the shipped scripts. | Preserve applicable notices for compiled assets. Keep page-level CSS distinct from the React shell. |
| CodeMirror | 5.65.14 core and mode/search headers identify MIT. The formatting helper lacks the same explicit banner. | Pin known releases and retain notices. Verify the separate formatter or replace it before shipping. |
| Coloris and legacy picker | Momo Bassit MIT banner, alternate Bootstrap Colorpicker 3.3.0 MIT banner. | Default to Coloris. Do not ship the inactive broken adapter. |
| JSZip and FileSaver | JSZip 3.7.1 header offers MIT or GPLv3. FileSaver source points to MIT. | Retain MIT notices and check included compression dependencies at the selected version. |
| Swiper | 11.0.5 header says MIT, copyright Vladimir Kharlampidi. | Preserve notice if retained. |
| Animate On Scroll | Local bundles lack an obvious version banner. [Upstream AOS](https://github.com/michalsnik/aos) identifies MIT. | Use a pinned verified copy with its notice. |
| jQuery | Local 3.7.0 banner points to OpenJS licensing. Several older demos reference a different external version. | Do not bring legacy jQuery into the React UI. Verify any page-side script version independently. |
| Widget dependencies | Chart.js, bodymovin/Lottie, external animation data, Holder.js, third-party embeds, form and social endpoints. | Check chosen release notices, asset rights and provider terms before enabling. Do not treat an external script as permission to host its content. |
| Legacy snippets | `blocks-bootstrap4.js` credits [Bootsnipp](https://bootsnipp.com/license), whose snippet page lists MIT. Start Bootstrap is another source of remote previews. | Attribute identified snippets, verify each preview or replace with a locally generated screenshot. Never request embedded example URLs with credential-like parameters. |
| Inter | `demo/landing/fonts/inter/LICENSE.txt` gives SIL OFL 1.1 and copyright 2016 The Inter Project Authors. | Keep the font license and notice with distributed font files. |
| Icon fonts and web fonts | Bundled Ionicons credit, Line Awesome notice and upstream [Icons8 MIT text](https://github.com/icons8/line-awesome/blob/master/LICENSE.md). Google Fonts JSON is a list of names. | Match font files to their released versions. Retain notices, honor bundled credit requests, check each downloaded family separately. |
| Local UI icons, separators and media | `libs/builder/icons/`, `resources/svg/separators/digital-red-panther/`, landing media and external images have mixed or incomplete per-asset attribution. | Use independently drawn or verified UI assets. Hold individual unverified images and separator packs until rights are confirmed. No remote availability guarantee. |

## SVG library evidence

Each directory is below `resources/svg/icons/`. Counts measure SVG start tags in the supplied index and do not deduplicate variants. “Picker” reflects the options of `elements/svg-image`. A bundled pack can be absent from the picker. The attached upstream credits provide historical context. Conflicting or unclear evidence stays flagged until resolved.

| Pack | SVG tags | Picker | Evidence files | Finding |
| --- | --- | --- | --- | --- |
| `150-outlined-icons` | 150 | Yes | readme.txt | Readme links to Freebiesbug. Credits say CC BY without version. Verify attribution terms. |
| `77_essential_icons` | 77 | Yes | readme.txt | Bryn Taylor. Attribution specified in the readme, CC BY 4.0 in credits. |
| `ant-design-icons` | 789 | Yes | LICENSE, README.md | MIT. Preserve Ant UED notice. |
| `boxicons` | 1578 | Yes | LICENSE, README.md | README separates CC 4.0 SVGs, OFL fonts and MIT code. Confirm the exact SVG license variant. |
| `clarity-icons` | 1115 | Yes | LICENSE, NOTICE.txt, README.md | MIT. Include the separate VMware NOTICE. |
| `coreui-icons` | 1583 | Yes | LICENSE, README.md | SVGs under CC BY 4.0, fonts OFL 1.1, code MIT. |
| `css.gg` | 704 | Yes | LICENSE, README.md | MIT. Retain copyright. |
| `dripicons` | 200 | Yes | LICENSE, readme.txt | LICENSE is BY-SA 4.0, readme says BY 4.0. Resolve the discrepancy before use. |
| `elegant-font` | 360 | Yes | gpl_license.txt, mit_license.txt | MIT and GPL files present. Confirm intended option and keep the selected text. |
| `eva-icons` | 490 | Yes | LICENSE.txt, README.md | MIT, Akveo. |
| `feather` | 286 | Yes | LICENSE, README.md | MIT, Cole Bemis. |
| `font-awesome` | 1612 | Yes | LICENSE.txt | Free license separates CC BY 4.0 icons, OFL fonts and MIT code. |
| `heroicons` | 460 | Yes | LICENSE, README.md | MIT, Refactoring UI. |
| `iconoir` | 1007 | Yes | LICENSE, README.md | MIT, Luca Burgio. |
| `iconsax` | 5396 | Yes | license.txt | Custom terms restrict template and UI kit use and redistribution under a new name. Hold unless permission covers this product. |
| `ikonate` | 283 | Yes | LICENSE, README.md | MIT readme. Included notice credits Cole Bemis. Verify pack provenance. |
| `ionicons` | 1332 | Yes | LICENSE, readme.md | MIT, Ionic. |
| `jam-icons` | 940 | Yes | LICENSE, README.md | MIT, Michael Amprimo. |
| `linea` | 715 | Yes | read_me.txt, style.css | CC BY with a specific attribution request. Retain author credit. |
| `lineawesome` | 1544 | No | LICENSE.txt | Bundled text requests an Icons8 link for public use. Retain upstream notice and attribution. |
| `material-design` | 6673 | Yes | LICENSE, README.md | Pictogrammers terms distinguish Apache 2.0 and separately licensed glyphs from MIT code. |
| `octicons` | 476 | Yes | LICENSE, README.md | MIT notice. Check any mark-specific terms for brand artwork. |
| `olicons` | 678 | Yes | README.md | README allows personal and commercial use. Credits say CC BY. Verify distribution and attribution. |
| `open-iconic` | 223 | Yes | ICON-LICENSE, README.md | MIT for SVG, separate from font licensing. |
| `pe-icon-7-stroke` | 202 | Yes | read-me.txt | Pixeden resource terms restrict redistribution. Hold this catalog unless expressly authorized. |
| `remix-icon` | 2271 | Yes | README.md | Bundled README references Apache 2.0. Confirm the exact snapshot before distribution. Credits cross-link this pack with Unicons. |
| `system-uicons` | 420 | Yes | LICENSE | Public-domain dedication in the supplied Unlicense text. |
| `tabler-icons` | 1518 | Yes | LICENSE, LICENSE.txt, README.md | MIT. Two included copies of the notice. |
| `themify` | 352 | Yes | readme.txt | Readme says OFL for fonts and MIT for code. Check SVG and brand exceptions. |
| `unicons` | 1905 | Yes | LICENSE, README.md | Apache 2.0 in the bundled license. Retain attribution and applicable notices. |

## Before shipping

Keep a per-file record of provenance, license, attribution, changes and inclusion in the downloadable site. Check both the editor bundle and its exported HTML assets. A license review for the future React and Express dependencies will require their actual lockfiles. Where rights are uncertain, use a verified replacement or keep the asset unavailable. This audit makes no blanket clearance claim.

GitHub Studio uses @babel/parser for literal JSX import. See [Babel parser MIT license](BABEL-PARSER-LICENSE.txt).
