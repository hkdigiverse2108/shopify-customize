See [Store admin setup](STORE-ADMIN.md) for live operations, checkout and integration settings.

# BlockNest Websites (Company Edition)

Visual website builder, React/MERN code studio, and multi-store e-commerce platform with local publishing, GitHub release sync, AI prompt import, and company/subadmin access management.

---

## Table of Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Quick Start (Local)](#quick-start-local)
- [Try the Sample Store](#try-the-sample-store)
- [Company & Subadmin Management](#company--subadmin-management)
- [Custom Domains](#custom-domains)
- [Upload Code & AI Prompt Import](#upload-code--ai-prompt-import)
- [Local Publishing, Full-Stack Export & GitHub](#local-publishing-full-stack-export--github)
- [Optional Docker Setup](#optional-docker-setup)
- [Environment & Optional Integrations](#environment--optional-integrations)
- [Architecture](#architecture)
- [Testing & Verification](#testing--verification)
- [License & Credits](#license--credits)

---

## Features

- **Visual Drag-and-Drop Editor:** Edit pages visually in an isolated iframe canvas with undo/redo history, responsive previews, and live JSX inspection.
- **Multi-Store E-Commerce:** Manage separate storefronts per folder with independent product catalogs, variants, stock transactions, Cash on Delivery (COD), Razorpay test payments, order lifecycle, and customer history.
- **Company & Subadmin Access:** Creators act as Super Admins for their companies, creating scoped subadmins with dedicated store admin links and instant access revocation.
- **Custom Domain Support:** Map custom hostnames with DNS TXT ownership verification and isolated storefront routing.
- **Code & AI Workflows:** Import static HTML/CSS, React/MERN ZIPs, or AI-generated JSON blueprints via [BlockNest-AI-Prompt.txt](BlockNest-AI-Prompt.txt).
- **Export & Release:** Publish locally on port `8081`, export a standalone full-stack React + Express app, or push generated code to GitHub.

---

## Prerequisites

- **Node.js** `>= 22.14` (Node.js 24 LTS recommended) with `npm`
- **MongoDB** (optional for local dev — `npm start` automatically launches a persistent local MongoDB replica set; external MongoDB connections must be a replica set for order transactions)
- **Docker & Docker Compose** (optional, for containerized deployment)

---

## Quick Start (Local)

1. Clone the repository and enter the project directory:

   ```sh
   git clone https://github.com/hkdigiverse2108/shopify-customize.git
   cd shopify-customize
   ```

2. Start the local database, backend API (`4000`), local store server (`8081`), and Vite frontend (`5173`):

   ```sh
   npm start
   ```

   *(On Windows, you can also double-click `start.bat`.)*

3. Open **http://localhost:5173/** in Chrome or Edge, then **Create an account** or **Sign in** to open the editor.

> [!NOTE]
> **Upgrading an existing project:** Stop previous servers and back up your database and `backend/uploads/` first. Keep your existing `MONGODB_URI` in `backend/.env` and preserve your `.local/` directory if using the managed local database.

---

## Try the Sample Store

1. In the editor, open **Upload Code** and select [`examples/Root-and-Ritual.zip`](examples/Root-and-Ritual.zip) directly (leave the inner ZIP compressed).
2. Check **Import 2 catalog products** to seed sample stock and enable Cash on Delivery (`₹20` default fee), then click **Create 7 editable pages**.
3. Open **Pages → Root-and-Ritual**, edit a heading, and save.
4. Use **Browser preview** to launch a separate local storefront built from the folder's saved pages. Orders placed there create real database records and decrement stock.
5. Open **Store admin** (sign in with your creator account) to inspect orders, products, stock, and payment settings.

---

## Company & Subadmin Management

Each creator acts as **Super Admin** for their own websites:

- **Create Subadmins:** Go to **Pages → Super admin**, select a company, and add a subadmin with a name, email, and password (minimum 12 characters).
- **Store Admin Link:** Share the company's `/admin` link and password privately. Subadmins sign in at the store link—not the builder—and can manage products, orders, customers, stock, and payments.
- **Scope & Revocation:** Subadmins cannot access the builder, domain settings, or staff management. Access can be reset or revoked from **Pages → Super admin** or **Store admin → Team and domain**; revocation takes effect on the next authenticated request.

---

## Custom Domains

1. Deploy the generated Express store using the same MongoDB replica set, website ID, and persistent `uploads/` directory.
2. In the deployed backend environment, configure:

   ```env
   PUBLIC_URL=https://yourdomain.com
   SECURE_COOKIES=true
   ```

3. Point DNS to your host with HTTPS enabled and forward the `Host` header unchanged through a trusted proxy.
4. In BlockNest **Custom domain**, save the hostname, add the displayed **DNS TXT** record, and click **Verify DNS**.
5. Once verified, the store admin link uses `https://yourdomain.com/admin` (and the original `/admin` redirects there). Use **Local admin** in the builder for recovery or **Disconnect domain** to clear the mapping.

---

## Upload Code & AI Prompt Import

### Upload React / MERN Code
Open **Upload Code → React / MERN** and select files or a ZIP archive (up to 32 MiB, 180 text files, 24 images):
- **Editable JSX:** Converts literal JSX, HTML, and supported CSS into editable page elements.
- **Custom Block:** Bundles a default-exported React component in a sandboxed preview. Declare editable props with:
  ```js
  // @blocknest-props {"title":"Welcome"}
  ```
- **Keep source files only:** Attaches uploaded server/client sources for reference without executing uploaded backend scripts.

### AI Prompt & JSON
Open **Upload Code → AI prompt & JSON** (or edit the first line of [`BlockNest-AI-Prompt.txt`](BlockNest-AI-Prompt.txt)), paste the prompt into any AI, and import the JSON response to preview and generate editable pages in a new folder.

---

## Local Publishing, Full-Stack Export & GitHub

- **Local Server:** Use **Push → Local server → Review changes → Push locally** to publish the folder's site to its `.localhost:8081` address (`/admin` for store management).
- **Full-Stack Export:** Select **Code → Download full stack** to export a standalone React + Express project (`npm run setup`, `npm run build`, `npm start` on `http://127.0.0.1:8090`).
- **GitHub Sync:**
  1. Create a [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new) with **Contents: Read and write** on your target repository.
  2. With BlockNest running, run `npm run github` (or `connect-github.bat` on Windows) and enter your BlockNest email and token.
  3. In the editor toolbar, open **GitHub**, add `OWNER/REPO`, review changes, and push. Generated files are placed under `blocknest/`.

---

## Optional Docker Setup

Start the full stack (including a single-member MongoDB 7 replica set named `bn`) with:

```sh
docker compose up -d --build
```

Open **http://127.0.0.1:8080/** to register or sign in.

For migrating legacy HTML pages inside Docker:

```sh
docker compose exec backend node src/design/migrate.js check
docker compose exec backend node src/design/migrate.js apply
```

---

## Environment & Optional Integrations

Copy [`.env.example`](.env.example) to `.env` (or `backend/.env`) and keep secrets private:

| Integration | Variables | Notes |
| --- | --- | --- |
| **Razorpay (Test)** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Webhook path: `/api/store/razorpay/webhook` (`payment.captured`, `order.paid`, `refund.processed`). |
| **Email (Resend)** | `RESEND_API_KEY`, `MAIL_FROM` | Sends order confirmations and owner alerts. |
| **GitHub App** | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_TOKEN_KEY` | Callback: `/api/github/callback`. Generate key with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |
| **AI Generate** | `OPENAI_API_KEY`, `OPENAI_MODEL` or `AI_PROVIDER=ollama`, `OLLAMA_URL`, `OLLAMA_MODEL` | Powers in-editor **New website** and **Edit current page** generation. |

---

## Architecture

| Directory | Responsibility |
| --- | --- |
| `frontend/src/engine` | Iframe canvas engine, selection, drag/resize, undo/redo history, and JSON serialization. |
| `frontend/src/features/studio`, `services` | Binding controls, code viewer, exports, Push, code/AI import, and shared storefront runtime. |
| `backend/src/design` | Design schema conversion, migration, AI proposals, and atomic page groups. |
| `backend/src/store` | Cart, quotes, stock transactions, orders, company/subadmin access, payments, and standalone store entry. |
| `backend/src/release` | GitHub integration, file diffs, virtual `esbuild` compilation, release selection, and rollback. |
| `backend/src/database`, `controllers`, `Routes` | Mongoose models, catalog/media APIs, authentication, and validation. |

---

## Testing & Verification

Run backend and frontend test suites separately:

```sh
# Backend unit & integration tests (uses mongodb-memory-server)
cd backend && npm test

# Frontend unit tests
cd frontend && npm test

# Frontend production build
cd frontend && npm run build

# End-to-end browser tests (requires Chromium)
cd frontend && npx playwright test
```

See [PARITY.md](PARITY.md) for the full test record and [docs/CHANGES.md](docs/CHANGES.md) for the source inventory.

---

## License & Credits

Licensed under the [Apache-2.0 License](LICENSE).

Based on [VvvebJs](https://github.com/givanz/VvvebJs) and [Landing](https://github.com/givanz/landing) by Ziadin Givan and contributors (Copyright 2017 Ziadin Givan). Retain [LICENSE](LICENSE), [upstream credits](docs/UPSTREAM-CREDITS.md), [Landing license](docs/LANDING-LICENSE.txt), [esbuild MIT license](docs/ESBUILD-LICENSE.md), and [third-party notices](docs/LICENSES.md) when redistributing.
