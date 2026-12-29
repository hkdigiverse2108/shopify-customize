# Phase A verification

**28 December 2026 · Ready for local review**

The approval covers Docker, accounts, login and the backend foundation. The new code is independent of the legacy PHP runtime. The existing feature inventory still defines later phases.

## What ran

| Check | Result | Coverage |
| --- | --- | --- |
| Express and Mongoose | 9 of 9 passed | Configuration, readiness, guest and authenticated sessions, hashed storage, normalized and duplicate email, login, expiry, refresh race, logout, input rejection, cross-origin rejection, HTTP limits and two-user data isolation |
| Frontend validation | 3 of 3 passed | Name and email normalization, preserved password whitespace, length checks, missing fields and unknown keys |
| Chromium end-to-end | 4 of 4 passed | Register, clear the access cookie, reload and rotate refresh, logout, wrong password, sign back in, mobile errors, keyboard focus, password visibility, dark mode, two-tab sign-out and network failure recovery |
| Clean install and build | Passed | ZIP extraction, npm ci in both packages, Vite production build and backend reinstall with only runtime packages |
| Local service restart | Passed | Created an account through Nginx, retained both cookies, restarted Node and MongoDB against the same storage, fetched the same public profile and checked a temporary file in the upload directory |
| Compose v2.39.4 | Configuration passed | Validated the default configuration and the sample environment. Resolved the mongodb, backend and frontend services. Unix script passed shell syntax validation. |
| Docker Engine and Windows | Unverified | No Docker daemon or Windows shell was available. Actual container builds, Docker health transitions, named-volume mounts and Windows batch startup need a Docker host. |

The local run used Node.js 24, MongoDB 7.0.26, Nginx 1.26.3, Vite 7 and Chromium 158. The local Nginx run used the supplied proxy and security configuration with local paths, a local backend address, two worker processes and local logging. Browser checks used the compiled frontend and real HTTP requests. Only the connection-error scenario deliberately interrupted a request. The mobile test used a resized Chromium viewport. The responsive checks covered 320, 390, 768, 861, 1024 and 1440 pixels.

An early backend test failed while reinitializing Mongoose models on reconnect. A bounded query buffer fixed that case. The clean run repeated the test. Vite reported two removable third-party comment annotations in Zod. The bundle completed and the browser tests used that bundle.

## Repeat the checks

Run each block from the project root. Use Node.js 24. The backend suite starts an isolated real MongoDB process and removes its temporary database. The first run may download a MongoDB binary. Set `MONGOMS_SYSTEM_BINARY` to an existing compatible mongod executable if needed.

```sh
cd backend
npm ci
npm test
```

```sh
cd frontend
npm ci
npm test
npm run build
```

With a test instance of the app running on port 8080, run the following in a separate terminal. Playwright creates randomly named test accounts under example.com in that instance. Use a test database. For another local port, set `BLOCKNEST_URL` to its full origin in your shell.

```sh
cd frontend
npx playwright install chromium
npm run test:e2e
```

For the remaining Docker check use a Docker host, run `docker compose up --build -d --wait`, check `docker compose ps`, create an account, run `docker compose down` and start again. Reload the same browser tab before the session expires. Check the account is still present and all three services reach healthy status. Keep the volumes intact.

## HTTP API

All paths begin with `/api`. Use a same-origin client. POST requests require JSON, the header `X-BlockNest: 1` and no unexpected fields. Express limits JSON to 8 KiB. Registration and sign-in share a 20-request limit per IP per 15 minutes. Refresh allows 30 requests per minute and the general API allows 180 per minute per IP. Health probes use a separate route.

| Method | Path | Request and response |
| --- | --- | --- |
| GET | `/health` | Reports readiness of MongoDB and upload path, with 503 when unavailable |
| POST | `/auth/register` | Send name, email and password. Creates an account and session, returns 201 and public profile |
| POST | `/auth/login` | Send email and password. Returns profile with session cookies |
| GET | `/auth/session` | Returns profile or null and indicates whether a refresh cookie was presented |
| GET | `/auth/me` | Requires valid access. Returns only id, name and email in the user object |
| POST | `/auth/refresh` | Send an empty object. Atomically rotates both tokens without extending the absolute deadline |
| POST | `/auth/logout` | Send an empty object. Revokes the session, clears cookies and returns 204 |
| GET | `/pages`, `/blocks`, `/media` | Owner-scoped total, owner ID and up to 50 metadata records, newest first. Excludes HTML and file storage keys |

Passwords use Node scrypt with an independent 16-byte salt and parameters N=32768, r=8, p=3. Each token contains 32 random bytes. The database holds SHA-256 digests. Both cookies use HttpOnly and SameSite Strict. The refresh cookie is scoped to the auth routes. Protected reads check expiration directly, independently of the MongoDB TTL cleanup schedule. The frontend retries an unauthorized protected read once after restoring the session. Browser storage holds only the theme and a cross-tab change timestamp.

The read-only metadata endpoints establish the data boundary before the editor is added. There are no PHP routes, HTML upload handlers, preview frames, AI calls or third-party media requests in this build.

Design references include the OWASP [Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) guides. These tests cover the listed cases and do not constitute an independent security audit.
