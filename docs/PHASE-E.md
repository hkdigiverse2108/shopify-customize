# Phase E · Pages, reusable content and media

29 December 2026 · [Start BlockNest](../README.md) · [Acceptance plan](../PARITY.md) · [Engine commands](ENGINE.md#persistence-and-library-commands)

## Try the release

1. Open **Pages → New page**. Choose a starter, enter a name such as Summer store and set the folder to `Store/Summer`. Leave the filename blank to derive it from the name. You can also start from a saved page. The **Templates** group keeps the four familiar pages at the top. Open **More templates** for the rest.
2. Edit the title or heading, choose **Library → Styles → Gold dark** and save with **Ctrl+S** or **Cmd+S**. Reload. The content, selected preset and responsive rules should return. **Undo** after a save marks earlier edits as unsaved. **Redo** returns to the saved state. Browser refresh starts a fresh undo history.
3. Try **Pages → … → Duplicate**. It copies the last saved version. **Save → Save as new page** captures the current canvas, including unsaved changes. The original stays in place. Rename or move a copy with **Rename**, preview it with **View**, then try cancelling a delete.
4. Open the same saved page in two tabs. Save different edits from each tab. The second save should show a conflict. Choose **Save as new page** in the second tab and supply a unique name or filename to keep both versions.
5. Drag the grip beside a page section and drop above or below another section. Select a section, choose **More element actions → Save as reusable**, and give it a name. Insert it from **Library → Reusable**. Try editing one copy and undoing the insertion.
6. Select an image, choose **Content → Choose from media** and create a folder. Drag an image into the gallery, rename it and select **Use image**. On a Gallery component choose **Add from media** to insert multiple checked files. The page needs a save after insertion. Deleting a file removes it from every page that references it.
7. Return to the workspace, sign out, and register a separate test account. Its private library starts empty. Return to your first account, choose **Open editor** and select the saved page in **My pages**.
8. To test persistence on a Docker host, stop and restart the same Compose project without deleting its volumes. Reopen the page and check the reusable section and uploaded image. Back up both volumes together.

## API

All paths below are relative to `/api`. Use the same-origin account cookies and include `X-BlockNest: 1` on writes. The editor sends its current account ID in `X-BlockNest-Owner` to detect a change of account in another tab. The authenticated session determines ownership on the server. The client retries an expired access session once after refresh.

| Endpoint | Operations |
| --- | --- |
| `/library` | GET page, reusable item and folder metadata for this owner. |
| `/pages` | GET metadata or POST a page with name, filename, folder, template ID, HTML, structured rules and optional preset. |
| `/pages/:id` | GET content, PUT a new content snapshot, PATCH name, filename and folder or DELETE a page. |
| `/pages/:id/preview` | GET the saved snapshot as JSON for a sandboxed preview. |
| `/pages/:id/duplicate` | POST new metadata and source revision. The server copies saved content and styles. |
| `/blocks` and `/blocks/:id` | GET the list, optionally filtered by kind, or an individual item. POST a block or section to the collection. PATCH its name or DELETE by ID. |
| `/folders` | GET or POST a nested logical folder under the pages or media area. |
| `/media` | GET image metadata with an optional folder filter. POST one multipart image with fields `file` and `folder`. |
| `/media/:id` and `/media/:id/content` | PATCH the name and folder, DELETE the file or GET its private WebP bytes from the content path. |
| `/openverse` | POST a query, license, aspect and page. Search is limited to the fixed image search endpoint. |
| `/openverse/:imageId/thumbnail` | GET a re-encoded preview for a valid Openverse UUID. The backend constructs the URL on one fixed host and rejects redirects. |

Updates, duplication and deletion require the last server revision. A stale revision or duplicate path produces 409. Unknown and other-user records return 404. The server validates metadata, HTML, links, inline styles, structured CSS and chart data. The editor reconstructs the page inside an iframe with scripts and forms disabled.

## Limits and differences

- Page HTML is limited to 2 MiB. Reusable HTML is limited to 512 KiB and a single root element. A record can contain up to 4,000 style rules. Logical folders can be six levels deep. Folder names never become physical upload paths.
- Upload up to 12 files in one selection. Each JPEG, PNG, GIF or WebP is limited to 5 MiB, 16 megapixels and 100 frames. The backend checks the file signature and decoder, then writes a new WebP up to 8 MiB under a random key. Original bytes and metadata are discarded. Keep original images separately. SVG, video and document uploads are unavailable.
- Per-process rate limits include 30 uploads, 15 Openverse searches and 300 general library requests per minute per IP. Private image delivery and Openverse thumbnails have separate limits. Provider thumbnails are capped at 1 MiB input and 4 megapixels. Only the resized WebP is sent to the browser. Account credentials retain their previous limits.
- All 51 default page entries are adapted for the script-free Bootstrap canvas. The empty Bootstrap starter is also included. Local assets replace unavailable or remote resources where possible. Inert examples omit live scripts, unsupported inline styles, missing media and CMS functionality. Page markup is normalized for safe storage. Byte-for-byte equality with the original demos is unverified.
- Editor theme and page styles are separate. Gold dark and Marcellus have supplied sources. An, Ideea and Visionary remain disabled. Missing thumbnails use icons. Remote fonts need a network connection.
- Openverse results link to their original hosts. Check source rights, copy the credit and include it visibly when publishing. The image field preserves credit metadata. Remote originals stay on their source websites. If an external preview fails, the source and terms links remain available.
- Source editing, downloadable website archives, AI and remaining plugin work require Phase F. This release ZIP contains the BlockNest project.

## Verification

Run the following from a fresh extraction. Use a disposable test database and upload directory for browser tests. Those tests create accounts and content. The backend tests use a separate temporary MongoDB instance. Set `MONGOMS_SYSTEM_BINARY` to your installed MongoDB 7 executable if needed.

```sh
cd new-app
docker compose config --quiet
docker compose --env-file .env.example config --quiet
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

Start the stack before the browser command. The default browser target is http://127.0.0.1:8080. Use `BLOCKNEST_URL` for a different local origin or `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` for an existing Chromium installation.

### Results

The extracted release passed **74 automated tests** on Linux. The checks used Node.js 24.24.0, MongoDB 7.0.26, Nginx 1.26.3 and Chromium 158. The packaged source matches the clean installation. Only the verification documents were finalized afterward.

| Check | Result |
| --- | --- |
| Backend | 16 passed. Includes account separation, renewal and expiry, conflicting writes, duplicate paths, invalid input, image conversion and removal, and provider response handling. |
| Frontend unit tests | 11 passed. Includes history, component lookup, drop rules, account forms and canvas sizing. |
| Chromium | 47 passed. Includes the 273 insertion entries, property handling for 79 components, save recovery, gallery undo, reusable content and all 52 template save and reopen checks. |
| Installation | Fresh npm installs, Vite production build, production-only backend install, shell syntax and Compose configuration with defaults and with the example environment all passed. |
| Restart | With the same storage paths, MongoDB and Express were stopped and restarted. The session, page, preset, reusable section and exact uploaded WebP bytes were retained. |
| Mobile and account switch | A separate 360 × 780 touch-emulated run created a page, uploaded an image, applied Marcellus and switched accounts. The second account saw an empty library. After signing back in, the first account could start a copy from the saved page. |
| Reusable section | A separate run saved a hero section, renamed it, inserted it into an empty page and deleted the library record. The inserted copy still appeared after saving and reopening the page. |
| Live Openverse | Two pages of 12 results each returned for a landscape search with the CC0 filter. Source and license links matched the responses. Thumbnails loaded on both pages, with two individual preview requests returning 502. Search also timed out during an earlier run. Controlled tests cover saved credit metadata. |
| Archive | Checked ZIP integrity, local Markdown links, both preset stylesheets, all template digests and local image paths, 180 thumbnail files, license retention and absence of runtime data and environment secrets. |

The restart, mobile, reusable section, live provider and archive checks are separate from the 74 tests. The application ran as local processes on loopback. The Docker engine and Windows launcher were unavailable, so image builds, container startup, named-volume behavior under Docker and the batch launcher remain unverified. External image and font availability depends on the source hosts.
