# BlockNest Store · Stage 1

A full-stack visual website builder and store foundation built with **React 19**, **Vite**, **Express 5**, and **MongoDB 7**. BlockNest combines a drag-and-drop iframe editing engine, style & property inspector, live HTML/CSS code editor, media library, reusable blocks, optional AI fragment generation, and **React / ZIP / HTML** export — secured with owner-only administration and isolated customer accounts.

> [!NOTE]
> **Stage 1 Scope:** This checkpoint includes the visual page builder, owner/customer authentication, single-owner RBAC, and account recovery. Checkout, cart persistence, and order management are planned for subsequent stages (product/cart/checkout templates are currently design templates only).

---

## Table of Contents

- [Key Features](#key-features)
- [Tech Stack & Architecture](#tech-stack--architecture)
- [Project Structure](#project-structure)
- [Quick Start (Docker Compose)](#quick-start-docker-compose)
- [Owner Setup & Password Recovery](#owner-setup--password-recovery)
- [Local Development (Without Docker)](#local-development-without-docker)
- [Environment Variables](#environment-variables)
- [Testing](#testing)
- [Documentation Index](#documentation-index)
- [Credits & Licensing](#credits--licensing)

---

## Key Features

- **Visual Drag-and-Drop Editor:** Drag sections, widgets, and reusable blocks from the **Library** onto the canvas, inspect and edit styles/attributes in real time, and manage the DOM tree via **Layers**.
- **51+ Starter Templates:** Includes Landing home pages, 51 editable script-free default pages, and an empty Bootstrap 5 starter.
- **Live Code Editing:** Press `Ctrl+E` to edit page HTML or switch to **CSS → Edit CSS** for custom stylesheets (`Ctrl+S` applies changes to the canvas). Use **More element actions → Edit element code** to replace individual elements.
- **React, ZIP & HTML Export:** Export any selection of pages as a standalone **React** project (`npm install && npm run dev` / `npm run build`), a self-contained **ZIP** archive (with styles, runtime files, and local images), or static HTML.
- **Media Library & Reusable Blocks:** Upload and manage WebP-reencoded images scoped to the owner account, and save any element as a reusable component in **Library → Reusable**.
- **Optional AI Assistant:** Generate HTML/UI fragments directly inside the editor when `OPENAI_API_KEY` is configured on the backend.
- **Owner & Customer Isolation:** Public registration creates `customer` accounts (blocked from `/admin` and editor APIs with HTTP `403`). The single `owner` account is provisioned exclusively via CLI.

---

## Tech Stack & Architecture

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite 7, CSS Modules, Bootstrap 5, CodeMirror, JSZip, DOMPurify |
| **Canvas Engine** | Vanilla JS iframe engine (`frontend/src/engine`) publishing descriptors to React |
| **Backend** | Node.js (>= 22.14), Express 5, Mongoose 9, Zod 4, Sharp, Multer, Helmet |
| **Database & Storage** | MongoDB 7 (pages, revisions, presets, accounts, hashed refresh tokens) + local WebP uploads volume |
| **Reverse Proxy (Prod)** | Nginx (`frontend/nginx.conf`) serving static assets and proxying `/api` to Express |
| **Testing** | Node test runner (`node --test`), Supertest, MongoDB Memory Server, Playwright |

---

## Project Structure

```text
.
├── backend/                  # Express 5 API, Mongoose models, auth & owner CLI
│   ├── src/
│   │   ├── common/           # Environment validation (settings.js) & shared helpers
│   │   ├── controllers/      # Route handlers
│   │   ├── database/         # MongoDB connection & models
│   │   ├── Routes/           # Express route definitions
│   │   ├── validation/       # Zod request schemas
│   │   └── owner.js          # CLI for owner setup & password reset links
│   ├── test/                 # Backend unit & integration tests
│   ├── Dockerfile
│   └── package.json
├── frontend/                 # React 19 + Vite editor & storefront UI
│   ├── public/               # Static assets, fonts, runtime scripts, catalog snapshots
│   ├── src/
│   │   ├── App/              # App shell & routing
│   │   ├── components/       # UI components
│   │   ├── engine/           # Independent iframe editing engine
│   │   ├── features/         # Editor panels, inspector, export, media, AI
│   │   └── services/         # API client & session handling
│   ├── test/                 # Frontend unit tests
│   ├── tests/                # Playwright E2E test suite
│   ├── nginx.conf
│   ├── Dockerfile
│   └── package.json
├── docs/                     # Detailed phase walkthroughs, API contracts, licenses
├── .env.example              # Environment template
├── docker-compose.yml        # MongoDB + Backend + Frontend Compose stack
├── start.bat                 # Windows foreground launcher
├── start.sh                  # macOS / Linux foreground launcher
├── PARITY.md                 # Feature inventory & parity tracking
└── LICENSE                   # Apache 2.0 License
```

---

## Quick Start (Docker Compose)

### Prerequisites
- **Windows:** Docker Desktop with Linux containers enabled
- **macOS / Linux:** Docker Engine with Docker Compose v2

### 1. Configure Environment

Copy the example environment file and customize any values you need (optional for local HTTP):

```sh
cp .env.example .env
```

### 2. Start the Stack

Run in detached mode (recommended) or use `start.bat` (Windows) / `./start.sh` (macOS/Linux):

```sh
docker compose up -d --build
```

Verify all three services (`mongodb`, `backend`, `frontend`) are healthy:

```sh
docker compose ps
```

Check the readiness endpoint at `http://127.0.0.1:8080/api/health` — it should return `{"status":"ok"}`.

### 3. Stop or Upgrade

- **Stop containers (preserves database & uploads):**
  ```sh
  docker compose down
  ```
- **View logs:**
  ```sh
  docker compose logs --tail=80
  ```
- **Warning:** Adding `-v` (`docker compose down -v`) deletes the `database` and `uploads` volumes permanently.

---

## Owner Setup & Password Recovery

Public sign-up only creates **Customer** accounts. To claim the single **Store Owner** slot, run the setup CLI from a trusted terminal after the stack is healthy:

```sh
docker compose exec backend node src/owner.js setup you@example.com
```

1. Open the private setup link printed in your terminal within **15 minutes** (do not share it).
2. Set a password of at least **12 characters**.
3. Sign in at `http://127.0.0.1:8080` to access `/admin` and click **Open editor**.

### Password Reset

- **Via CLI (no email provider required):**
  ```sh
  docker compose exec backend node src/owner.js reset you@example.com
  ```
- **Via Self-Service Email:** Configure `PUBLIC_URL`, `MAIL_FROM`, and `RESEND_API_KEY` in `.env`, then restart with `docker compose up -d --build` to enable **Forgot password?** on the sign-in screen.

For full Stage 1 security & verification details, see [docs/STORE-STAGE-1.md](docs/STORE-STAGE-1.md).

---

## Local Development (Without Docker)

### Prerequisites
- **Node.js** `>= 22.14` (Node 24 recommended)
- **MongoDB 7** running locally on `127.0.0.1:27017`

Copy `.env.example` to `.env` if needed, or export variables directly in your shell. Start the backend and frontend in two separate terminals:

**Terminal 1 — Backend (port 4000):**
```sh
cd backend
npm ci
npm run dev
```

**Terminal 2 — Frontend (Vite dev server):**
```sh
cd frontend
npm ci
npm run dev
```

Both Vite (`vite.config.js`) and Nginx (`nginx.conf`) proxy `/api` requests to the Express backend on port `4000`.

---

## Environment Variables

All backend environment variables are validated at startup in `backend/src/common/settings.js`. Never commit `.env` or expose server secrets in frontend `VITE_*` variables.

| Variable | Scope | Default | Description |
| --- | --- | --- | --- |
| `WEB_PORT` | Compose | `8080` | Host loopback port for the frontend & `/api` proxy |
| `PORT` | Backend | `4000` | Express server port (`4000` in Compose) |
| `MONGODB_URI` | Backend | `mongodb://127.0.0.1:27017/blocknest` | MongoDB connection string (Compose uses `mongodb://mongodb:27017/blocknest` when blank) |
| `UPLOAD_DIR` | Backend | `./uploads` | Directory for re-encoded WebP uploads (`/app/uploads` in Compose) |
| `PUBLIC_URL` | Backend | `http://127.0.0.1:8080` | Public origin for owner setup & password reset links (`https://...` in prod) |
| `ACCESS_TTL_SECONDS` | Backend | `900` | Access cookie lifetime in seconds (`30`–`3600`) |
| `SESSION_TTL_DAYS` | Backend | `7` | Absolute refresh session lifetime in days (`1`–`90`) |
| `SECURE_COOKIES` | Backend | `false` | Set to `true` when serving over HTTPS |
| `TRUST_PROXY` | Backend | `0` | Proxy hop count (`0` or `1`; Compose sets `1`) |
| `OPENAI_API_KEY` | Backend | *(blank)* | Optional OpenAI API key for the editor's AI assistant |
| `OPENAI_MODEL` | Backend | `gpt-6.1-terra` | Model ID for AI fragment generation |
| `RESEND_API_KEY` | Backend | *(blank)* | Optional Resend API key for password recovery emails |
| `MAIL_FROM` | Backend | *(blank)* | Verified sender email address for Resend |

### Production Deployment Notes
For public deployments: provision authenticated MongoDB, terminate TLS, preserve the original `Host` header at your reverse proxy, set `PUBLIC_URL` to your HTTPS origin, set `SECURE_COOKIES=true` and `TRUST_PROXY=1`, and configure a shared rate-limit store before scaling to multiple API replicas.

---

## Testing

### Backend Unit & Integration Tests
Uses `mongodb-memory-server-core` (disposable in-memory MongoDB):
```sh
cd backend
npm ci
npm test
```

### Frontend Unit Tests
```sh
cd frontend
npm ci
npm test
```

### Frontend Playwright E2E Tests
> [!WARNING]
> Run E2E tests **only against a disposable test database**. Never run write tests against live data.

```sh
cd frontend
BLOCKNEST_URL=http://127.0.0.1:8080 \
BN_TEST_OWNER=owner@example.com \
BN_TEST_PASSWORD=your-test-password \
npm run test:e2e
```
*(Optional: set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use a custom Chromium binary.)*

---

## Documentation Index

- [Store Stage 1 Guide](docs/STORE-STAGE-1.md) — Owner setup, account recovery, permissions, and roadmap
- [React Export Walkthrough](docs/REACT-EXPORT.md) — Exporting and running a standalone React app
- [Engine Contract](docs/ENGINE.md) — Iframe editing engine architecture
- [Feature Inventory](PARITY.md) — Catalog parity & approval gates
- Phase Walkthroughs: [Phase A](docs/PHASE-A.md) · [Phase B](docs/PHASE-B.md) · [Phase C](docs/PHASE-C.md) · [Phase D](docs/PHASE-D.md) · [Phase E](docs/PHASE-E.md) · [Phase F](docs/PHASE-F.md)

---

## Credits & Licensing

Based on [VvvebJs](https://github.com/givanz/VvvebJs) and [Landing](https://github.com/givanz/landing) by Ziadin Givan and contributors (Copyright 2017 Ziadin Givan).

- Licensed under the **Apache License 2.0** — see [LICENSE](LICENSE).
- Third-party asset, font, icon, and template notices are preserved in [docs/LICENSES.md](docs/LICENSES.md), [docs/LANDING-LICENSE.txt](docs/LANDING-LICENSE.txt), and [docs/UPSTREAM-CREDITS.md](docs/UPSTREAM-CREDITS.md).
