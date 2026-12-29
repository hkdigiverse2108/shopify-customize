# Phase F · Code, exports and optional services

29 December 2026 · [Start BlockNest](../README.md) · [Acceptance plan](../PARITY.md) · [Engine contract](ENGINE.md#phase-f--source-and-export) · [Notices](LICENSES.md)

## Try the editor

1. Open the Home template and select the heading. Click the code icon in the bottom bar or press **Ctrl+E**. The HTML viewer highlights the selected markup when there is an exact match. Choose **Edit HTML**, press **Ctrl+F** and search for the heading. Change its text, apply, undo and redo.
2. In the same tray choose **CSS → Edit CSS**. Paste the example below, choose **Format source** and apply. The CSS viewer shows computed properties for the selected element. The editable buffer holds your page rules. Inspector rules remain separate and can take precedence.
3. Choose **Save → Save as new page**, set a name and folder and reload it. Ctrl+S or Cmd+S in CodeMirror applies a draft. Outside CodeMirror it saves the page. A change to the canvas during a source edit invalidates the draft. Copy any work you need, cancel and reopen the editor.
4. Select an element and choose **More element actions → Edit element code**. Replace it with a single valid element. Try undo. Inline scripts, event handlers, arbitrary frames and imported stylesheets are refused. Keep the original Landing stylesheet in page HTML.
5. To try the session dialog, use a test account. Sign out in another tab, then submit an edit in the first tab. Sign in again with the same account and retry. Keep the original tab open while doing this. Unsaved edits are held in memory.

```css
h1 {
  letter-spacing: 0.04em;
}

@media (max-width: 576px) {
  h1 { font-size: 2rem !important; }
}
```

## Export a working site

Open **Export website** in the top bar, or use **View options → Download ZIP** on smaller screens.

| Format | What it does |
| --- | --- |
| ZIP | Packages the current canvas including applied, unsaved edits. Optionally include the other saved pages in the account. Their latest saved revisions are used. Review private pages and images before sharing. |
| HTML | Copy or download the current document with styles and script references. Paths to local assets and authenticated images depend on the running app. |
| Preview | Turn on **Run JavaScript** to start the packaged scripts in a disposable sandbox. Turn it off to discard the preview. No user scripts or external player frames run there. |

Extract the ZIP first. Open the HTML file listed at the top of the included README and keep the asset and license folders alongside the pages. For hosting, upload the contents with their relative paths intact. The exported website has no BlockNest login, database, editor or AI service. Forms still need destinations. Set links to actual saved filenames. Links to demo pages that you have not included are listed in the report.

The exporter recursively resolves CSS resources relative to the file that contains them. It stores local images, WebP uploads, WOFF2 fonts and required scripts once. It includes Bootstrap and adds AOS, Chart.js, Lottie and Swiper when needed. Missing required scripts or the main stylesheet stop export. Missing optional files are omitted and recorded. Landing references two unavailable testimonial decorations, `up-quote.png` and `down-quote.png`. The export notes identify those paths.

Remote images, Google fonts and external players require network access. Supported maps and video providers use sandboxed players in the exported website. Other provider entries can become external links. Provider restrictions can still prevent playback. Retain credits and confirm your rights to all third-party material before publishing. Export limits are 60 pages, 16 MB of HTML, 700 local assets and 80 MB of asset data. Export one page at a time for larger libraries.

## AI and embeds

Leave `OPENAI_API_KEY` empty for an offline assistant state. To enable generation, follow [configuration](../README.md#configuration). The key is read on the backend. The configured model defaults to [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) and must be available to your OpenAI project.

Select an element and choose **More element actions → AI assistant**. Write a prompt such as “Make a Bootstrap pricing card with three benefits and a signup link.” **Insert element content** explicitly adds the selected HTML to the prompt. Review it first. The backend sends the prompt and its fixed formatting instructions to the Responses API with storage disabled. Requests may incur API charges. Review generated HTML before using **Append inside** or **Replace selection**. Undo reverses insertion. The dialog keeps up to ten responses in memory. Close it or choose **Clear history** to discard them.

To check a provider, add **vimeo** from the Components library, choose **Content**, supply an HTTPS video URL and click **Check embed details**. The metadata service uses an allowlist for 27 provider groups, checks DNS results and the connected address, and refuses redirects. It ignores provider HTML and returns text. The time limit is eight seconds and the response limit is 256 KiB. Providers can require credentials, limit requests, remove endpoints or decline specific resources. The editor preserves the supplied URL on failure.

### Authenticated API

The routes use the same cookie session, account checks and same-origin protections as [page storage](PHASE-E.md#api). Request bodies are JSON. Limits below are per minute, per IP and API process. The shared library limiter also applies.

| Method and route | Input and response | Limit |
| --- | --- | --- |
| GET `/api/ai` | Returns a boolean `enabled` flag. The flag indicates configuration only. | Shared limit |
| POST `/api/ai` | `prompt` of 2–12,000 characters. Returns a validated HTML fragment. Timeout 45 seconds. | 8 |
| POST `/api/oembed` | `provider` and `url`. Returns provider, title and author strings. | 20 |
| POST `/api/validate` | `kind` of page, fragment or css and a `source` string. Returns validated source. | 60 |

A page can contain up to 2 MiB of HTML. A fragment is limited to 512 KiB. Page CSS is limited to 128 KiB and 2,000 declarations. Use ordinary selectors, declarations and responsive media groups. Set background images through the inspector. The parser normalizes markup and removes comments and unsupported attributes. These safeguards, adapted templates and optional runtime files mean exported markup can differ byte for byte from the legacy source.

## Verification

From the extracted project, use a separate test database and leave the assistant key blank for the disabled-state test. Install the dependencies in the respective directories.

```sh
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
```

The backend tests start isolated MongoDB instances. Set `MONGOMS_SYSTEM_BINARY` to a compatible local mongod if automatic downloads are blocked. To run the browser tests, start the application in another terminal, then run `npm run test:e2e` from the frontend. The test target defaults to the local server on port 8080. Set `BLOCKNEST_URL` to use another local origin and `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an installed Chromium. Use a disposable database as tests create accounts and saved content.

### Release results

The clean extraction passed all 93 tests, including 21 backend tests, 15 frontend unit tests and 57 Chromium tests. The production build, Compose configuration with default and example settings, and shell syntax checks passed. Chromium exercised page edits, rollback, isolated preview, HTML downloads, metadata retry, session recovery and ZIP extraction. An exported site opened offline with its private image and Bootstrap interaction. A separate 360 × 780 dark-mode touch check exported two identically named pages in different folders and retained their links, CSS and preset. Restarting MongoDB and Express preserved the session, CSS, page, preset, section and uploaded WebP bytes.

The app ran as local Linux processes with Node.js 24, Nginx and MongoDB 7. Docker Engine and Windows startup were unavailable. AI responses were simulated because no key was configured. The live Vimeo lookup returned no details, so the provider success and retry cases used controlled responses. The unavailable An, Ideea and Visionary presets are documented in the feature inventory.
