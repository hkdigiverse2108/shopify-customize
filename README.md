# BlockNest Websites

## Start here

Extract this ZIP into a new folder. Install Node.js 24 with npm, stop the old servers, then open **start.bat** or run **npm start**. Keep the terminal open. First launch downloads dependencies and may download MongoDB. Open http://localhost:5173/ and use **Create an account** or **Sign in**. You enter the editor directly. No terminal owner setup is needed.

For an upgrade, back up your database and uploads first. Keep the existing MONGODB_URI in backend/.env and copy backend/uploads. If using the previous managed database, stop it and copy the private .local folder too. Database startup upgrades the email and product slug indexes to support separate websites. Keep secrets private. A replica set is required for transactions.

## Try the included shampoo store

1. Open Upload Code and select examples/Root-and-Ritual.zip directly. Leave the inner ZIP compressed.
2. Check Import 2 catalog products to create the sample stock and enable cash on delivery with a ₹20 fee. Click Create 7 editable pages.
3. Open Pages → Root-and-Ritual. Select a page, edit a heading with Edit text and save. Code shows live JSX and a searchable project tree.
4. Preview lets you inspect the design. Browser preview builds a separate local website from the current page and its saved siblings. Reopen Browser preview after design edits. Orders placed there are real database records and reduce stock.
5. Open Store admin and sign in with the creator account. In Orders look for the same order number. A 100 ml Daily Balance shampoo costs ₹100 in this sample. The default COD total is ₹120.
6. For another store, edit the first line of BlockNest-AI-Prompt.txt and paste the entire prompt into your AI. Import its response through AI Prompt. Your store name, palette and typography style the built-in protected dashboard. Add products and enable payment methods in Store admin.

Static HTML and literal JSX become editable elements. Dynamic components need compatible sandbox imports and expose props only. Uploaded backend scripts stay inactive. Use the generated Express backend for checkout. Review your source for private information before publishing.

## Your website and its admin

1. Use drag and drop, Upload Code, or **AI Prompt**. Copy the prompt to your preferred AI, paste its JSON result, preview and create the pages.
2. Save each website's pages in its own folder. Open a saved page in that folder before adding products. Root pages and templates use your default store. A different folder means a separate catalog, payment settings, orders and published design. Moving pages between folders does not move store data.
3. Click **Store admin** in the toolbar or View options. Sign in on the website with the same creator email and password. Use the sidebar for Products, Orders placed, Orders shipped, Customers, Low stock and Payments. Add products and publish them. Set the COD fee in rupees. Razorpay requires server-side test credentials.
4. Place the live store components on your pages. Use **Push → Local server → Review changes → Push locally**. The local website address appears in Push. Each new site gets a unique .localhost address on port 8081. Add /admin to that address to sign in. Chrome or Edge is recommended.
5. For a separate runnable website select **Code → Download full stack**. Use the included project README and the same MongoDB and uploaded files. Open http://127.0.0.1:8090/admin after building and starting the generated Express server. Keep backend/website.json. Frontend-only downloads do not include the admin server. Uploaded server source remains inert.

## Push your website to GitHub

[See the GitHub button and repository field in the editor](docs/screens/BlockNest-GitHub-Setup.png)

1. Create or choose a repository you control. For the simplest local setup, create a [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new) for only that repository. Select **Contents → Read and write**, choose an expiration date, and leave other permissions at their defaults.
2. With BlockNest running, double-click **connect-github.bat** or run **npm run github** in another terminal. Enter your BlockNest account email, then paste the token at the hidden input and press Enter. Never send the token in chat or put it in the Git URL. The CLI validates the account and saves the token encrypted in MongoDB. The local encryption key is in **.local/github.key** unless configured separately.
3. In the top toolbar, click **GitHub** near Preview. If you opened it before connecting, select **Refresh**. Paste **https://github.com/OWNER/REPO** or **OWNER/REPO** and click **Add repository**. You can also choose a previously added repository. To create one in the editor you need additional permissions. Connecting and adding an existing repository does not push a commit.
4. Choose a branch or create one from the selected branch. Save edits to keep your draft. Check whether to include other pages from this folder. Set the commit message, select **Review changes**, check the destination, changed files and removals, then **Push to GitHub**. View the commit link after success. An empty repository is initialized with a README commit before the website commit.
5. The generated project lives under **blocknest/**. Keep your own code outside that folder. BlockNest stops if the remote branch changed or an untracked blocknest/ exists. It never force-pushes. If you encounter a conflict, review it on GitHub and choose a clean destination or merge manually outside BlockNest. A successful push to PRODUCTION_BRANCH (default main) also builds the local site. Other branches are GitHub-only. This project has no public hosting configured.
6. To disconnect, use **GitHub → Disconnect** and revoke the token in GitHub settings. An alternative GitHub App setup is below.

## Upload React or MERN code

Open **Upload Code → React / MERN**. Select files or a ZIP. Use **frontend/src/App.jsx** for your React entry and **backend/** for Express source. The client can also be in client/ and server code in server/. Review the file list and select the correct browser entry. Choose a mode and click **Add to page** or **Attach source files**. Save your page.

- **Editable JSX** converts supported literal JSX into normal editable page elements. HTML and supported CSS can also be imported. Subsequent edits change the generated files. The original imported sources remain a reference.
- **Custom Block** bundles a default-exported React component or a browser entry in a sandboxed preview. Use React, React DOM, relative modules and imported CSS. Declare simple props with a comment such as **// @blocknest-props {"title":"Welcome"}**. Edit these props in the Inspector and test the block in Preview.
- **Keep source files only** attaches text for review. Uploaded server code is never executed and third-party npm packages are not installed. Network requests from sandboxed blocks are disabled. To work with your own API, review and integrate it separately outside the generated folder. Store blocks use the generated Express API.
- Use **Code → Generated file** to inspect generated React, CSS, Node files and the originals under **imports/**. **Live JSX** follows the selected element. Use the checkmark to finish an inline edit. Complete project files refresh after each committed design change. **Download full stack** produces the same project layout used by GitHub.
- ZIP limit 32 MiB. Up to 180 text sources of 512 KiB each and 4 MiB combined. Supported extensions include html, css, js, jsx, ts, tsx, json, cjs and mjs. Omit dependencies, build outputs, credentials and lockfiles. Website ZIPs support up to 24 JPEG, PNG, WebP or GIF images within 5 MiB each and 20 MiB total. Check your source for secrets before uploading and again before pushing. Pattern checks cannot catch every secret.
- To restore a generated design from this workspace, upload **blocknest-studio.json** or a generated ZIP. This restores the saved design snapshot, not subsequent manual changes to the generated files. Uploaded media and custom blocks still use the original workspace IDs.

## Use any AI with your library

Open **Upload Code → AI prompt & JSON**. Describe your website and select **Copy AI prompt**. Or open [BlockNest-AI-Prompt.txt](BlockNest-AI-Prompt.txt) and replace the bracketed first-line brief. Paste the prompt into your AI and copy the JSON reply. Paste it into **AI response**, then click **Preview design**. Check the pages, name a new folder and choose **Create editable pages**. Undo is available in that dialog before opening the homepage. This workflow needs no API key in BlockNest. It uses the real component, section and block IDs in this build. Invalid output must be corrected before import.

## Optional Docker installation

Run **docker compose up -d --build** instead of the Node launcher. Register or sign in at http://127.0.0.1:8080/. Use the separate site link from Push.

## Upgrade an existing Docker project

Back up the database, uploads and previous project before switching. Keep the old folder intact. Use **docker compose down** from there to stop it. Keep the same Compose project name and volumes. The default project is **blocknest**, with volumes **blocknest_database** and **blocknest_uploads**. If you used different names or an external URI, check those before starting. Re-enter your private settings in a local .env based on .env.example. No original user data is bundled.

The bundled MongoDB 7 service now starts as a single-member replica set named **bn** for order transactions. The backend initializes only the built-in database address. External MongoDB connections need a transaction-capable replica set. A standalone local mongod cannot place orders. Existing HTML pages are readable and convert to the new design format on Save. For bulk conversion, stop editing and run the check first.

~~~sh
docker compose exec backend node src/design/migrate.js check
docker compose exec backend node src/design/migrate.js apply
~~~

The second command is optional. It backs up pre-conversion documents to page_backup_v1 and skips converted records. The **restore** mode restores only matching, unchanged revisions from that backup. It cannot restore a page independently overwritten with Save. Use a full database backup for a complete restore.

## Try a face wash store

1. In **Manage products**, add a product, image and a variant such as 100 ml. Set the price to ₹40, add stock and publish the product.
2. In **Payments**, enable **Cash on delivery**, enter **20** for the extra charge, and save. Both methods start disabled. An empty fee means zero.
3. Return to the editor tab. Open a template or a blank page. Insert **Library → Components → Online store → Product details**. The same group contains Product list, Product card, Product price, Add to cart, Cart and Checkout. The decorative store templates still need live blocks for selling.
4. Select the product element in the canvas. Use **Action color** to style its buttons. Save the design as a page. For a multipage site, keep the pages in one folder, use index.html for your homepage and link to their filenames.
5. In **Push**, select **Local server**, optionally include other saved pages from that folder, review the file changes and choose **Push locally**. Each release replaces the entire published site. Save separately to keep the draft. Preview disables order placement.
6. Open the published site, add one item and start checkout. The total is ₹60. In the editor change the price to ₹100 and confirm **Live data: applies immediately**. Checkout should now ask you to confirm ₹120. Disabling COD removes the choice. If all methods are disabled, checkout displays **Payments unavailable**.
7. Enable COD again, place a test order using Indian contact details and open **Admin → Orders**. Refresh immediately or wait for the automatic refresh. Open the order to see items, address, website, phone, timestamps, charge and total. Use search and the status filter before exporting CSV. The Customers tab includes guest histories grouped by email.
8. Pack, ship and deliver the COD order. Delivery marks cash collected. Pending COD orders can be cancelled and return stock. Recording a COD refund is bookkeeping only. Settle the money with the buyer separately. Razorpay refunds are processed externally and reported by signed events. Revenue counts paid orders. Low stock means five units or fewer per variant.

Changing a color, page title, layout or design image affects the published site on the next Push. Product edits and payment settings apply immediately. The database retains each order's prices and charge. **Roll back** switches to the previous built design and leaves business data untouched. The release panel shows build results. Builds are retained in the uploads volume.

## Code and generation

Use **View generated code** or **Ctrl+E → React / Node** for generated files. The generated view is read-only. The existing HTML and CSS tabs still edit the page. **Export website → React → Download full stack** produces a second ZIP for the website you built. It contains frontend, backend, .env.example, README and migration instructions. The original React-only and static exports are also available. A static host alone cannot process orders.

For the separate website, open the generated blocknest/ folder and run **npm run setup** followed by **npm run build**. Copy backend/.env.example to backend/.env, set the database URI and absolute shared uploads directory. From blocknest/ run **npm start**. Open http://127.0.0.1:8090. Keep the local launcher running when using its database. The exported Express server serves customers. Administration is served by the generated website at /admin. Keep one background job runner. MongoDB in the default Compose stack is private. The simplest way to use that data locally is Push. For a separate process use a reachable private replica set and shared uploads. Never expose the database publicly.

The generator uses the page tree and the existing template and SEO export pipeline. It does not need an AI provider. It generates JSX and CSS Modules plus a storefront runtime. Catalog values, stock and checkout settings come from the API. No .env, account database, live order data or product photo volume is exported.

## Optional connections

For optional settings, copy .env.example to .env beside docker-compose.yml. Keep it private. Restart the launcher or rebuild Compose after a configuration change.

- **Razorpay** accepts test credentials only. Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET. Enable the method in Payments. The webhook path is **/api/store/razorpay/webhook**. The handler supports payment.captured, order.paid and refund.processed. A provider cannot call a loopback URL. A reachable HTTPS webhook endpoint is required to test external delivery. No live charges are enabled.
- **Email** uses RESEND_API_KEY and MAIL_FROM with an authorized sender. The owner account email receives alerts. Customer confirmation and owner alerts queue on COD placement or confirmed online payment. Without credentials no email leaves the app. Adding credentials later can send queued notifications, so use a disposable database for test orders.
- **GitHub** is optional. Configure a GitHub App with callback http://localhost:5173/api/github/callback for Node or http://127.0.0.1:8080/api/github/callback for Docker and install it on selected repositories. Grant contents read/write and metadata read. Repository creation needs additional permission. Set GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and GITHUB_TOKEN_KEY. Generate the last value once with the command below. Keep and back it up privately. In Push, connect the app, refresh, choose a repository and branch, review files and commit. Reconnect if access expires. The editor writes under **blocknest/**. Keep hand-written files in a separate **custom/** folder outside that tree. If another commit appears, inspect it and use a separate branch. The app refuses to force-push. A successful editor push to PRODUCTION_BRANCH also builds locally. External commits do not trigger a hosted deployment. No domain, public server or GitHub Actions runner is configured.

~~~sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

- **AI Generate** offers New website and Edit current page. Configure OPENAI_API_KEY and OPENAI_MODEL for the Responses API, or set AI_PROVIDER=ollama with a reachable OLLAMA_URL and an installed OLLAMA_MODEL. When enabled, the selected provider receives your prompt and a limited outline for edits. The assistant accepts structured designs, validates them and shows a static preview. Accept explicitly. Existing-page changes use Undo. For new sites, **Undo site creation** is available before leaving the result dialog and only for unmodified pages. Supported edits change text and colors or add sections. The separate legacy AI fragment tool still uses OpenAI.

## Architecture and data

| Location | Role |
| --- | --- |
| frontend/src/engine | Plain JavaScript iframe, selection, dragging, resizing, history and JSON serialization. React handles panels and dialogs. |
| frontend/src/features/studio and services | Binding controls, source viewer, exports, Push, import and AI. The storefront runtime is shared with generated sites. |
| backend/src/design | Schema conversion, migration, AI proposals and atomic page groups. |
| backend/src/store | Cart, quotes, stock transactions, order history, payment verification, event streams, notifications and standalone store entry. |
| backend/src/release | GitHub App connection, file diffs, virtual esbuild compilation, release selection and rollback. |
| backend/src/database, controllers, Routes, helper and validation | MongoDB models, catalog, owner sessions, existing page APIs and validation. |

- **Page** stores owner, folder, filename, metadata, revision and design. Design v1 contains a root, CSS, responsive rules and preset. Each element has an ID, type, props, optional inline style, optional binding and ordered children. Text is stored as a string. Existing DOM tools work on a projection of this tree. Committed edits rebuild the snapshot. Legacy readers receive rendered HTML.
- **Product** stores publication status, images, slug and variants with IDs, price in paise and stock. **Cart** stores variant quantities for guests or customers. **PaymentSettings** stores enabled methods, the COD fee in paise and the revision. The server recalculates each quote and repeats the check inside an order transaction.
- **Order** stores a unique request key, number, source, customer details, immutable line prices, charges, statuses, payment references, history and mail state. **PaymentEvent** records webhook identities. **User**, **Session**, recovery tokens, folders, media and reusable blocks retain their existing roles.
- **Release** and **Live** track built versions. **GitAccount** and **GitBranch** store encrypted access and tracked heads. Custom components and undo groups are scoped to the owner. Runtime credentials stay on the server.

## Verification and license

See [PARITY.md](PARITY.md) for the test record and [docs/CHANGES.md](docs/CHANGES.md) for the source inventory. Earlier phase documents describe historical checkpoints. For development run npm ci and npm test separately in backend and frontend with Node 24. Backend tests use disposable MongoDB instances and require a MongoDB binary. The frontend browser catalog test is **npx playwright test tests/catalog.spec.js** with Chromium installed. Run write tests only against a disposable store.

Based on [VvvebJs](https://github.com/givanz/VvvebJs) and [Landing](https://github.com/givanz/landing) by Ziadin Givan and contributors. Copyright 2017 Ziadin Givan. Retain [LICENSE](LICENSE), change notices, [upstream credits](docs/UPSTREAM-CREDITS.md), [Landing license](docs/LANDING-LICENSE.txt) and [third-party notices](docs/LICENSES.md) when redistributing the relevant work. Local Studio uses esbuild under its [MIT license](docs/ESBUILD-LICENSE.md). React, React DOM and scheduler notices are also included under frontend/public/licenses.
