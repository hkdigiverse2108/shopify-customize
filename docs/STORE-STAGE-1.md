# BlockNest Store · Stage 1 of 5

The store owner has exclusive access to /admin, the builder and all library, editing, preview, upload and tool APIs. Public sign-up creates a customer. Checkout and order management are scheduled for later stages. This checkpoint cannot take orders.

## Start on Windows

1. Back up both MongoDB and upload volumes first. Stop the earlier BlockNest stack without removing its volumes. Keep the same Docker Compose project name and any existing database URI. Extract this ZIP in a separate directory. Transfer your existing .env privately if you have one.
2. Open Docker Desktop. From the extracted new-app directory, run `docker compose up -d --build` and then `docker compose ps`. Wait until the three services report healthy. Alternatively, start.bat runs the app in the foreground. Use a second terminal for the next command.
3. Replace the example with the email of your existing BlockNest account to retain its pages. A new email starts an empty workspace.

```sh
docker compose exec backend node src/owner.js setup you@example.com
```

4. Open the private link printed in your terminal within 15 minutes. Do not share the link. Choose a new password of at least 12 characters. This step assigns the one owner slot and ends the account's other sessions. Before a setup link is used, repeating the command for the same email replaces its previous link.
5. Sign in at http://127.0.0.1:8080 with the same email and new password. You should reach /admin. Check the page, media and reusable counts, then click **Open editor**. The admin landing screen currently reports editor counts only.
6. Open a page and use **Save → Save as new page** to create Facewash/index.html. Reload and reopen it. Your existing records and their owner IDs are unchanged. Other existing users keep their records but have customer privileges. Nothing is transferred between accounts.

Only a trusted operator with server access should run the setup command. Registration or logging in first never grants administrative access. If you start fresh, use your own verified address for setup. Do not publish this development setup as a live shop.

## Check permissions and password reset

- Open a private browser window. Visiting /admin signed out should return you to the sign-in screen. Register another email. The account should show Customer account. It should get HTTP 403 on /admin and /api/pages. The legacy /#editor/index link must not show the editor to a shopper.
- Sign out and confirm that signing back in restores the right account. To reset a password without an email provider, use the private operator terminal. Verify the identity of the account holder before providing a link.

```sh
docker compose exec backend node src/owner.js reset you@example.com
```

- Set a new password. Try the old link again and verify that it fails. Old access and refresh credentials stop working.
- For self-service recovery, set PUBLIC_URL to the actual origin, MAIL_FROM to a verified sender email and RESEND_API_KEY to your server-side Resend key. Restart with docker compose up -d --build. Select **Forgot password?** on sign-in. Without provider configuration this shows a clear message. The CLI still works. For HTTPS use SECURE_COOKIES=true and retain the original Host at the reverse proxy. Use the correct port for PUBLIC_URL if you change WEB_PORT. For private local development, use the default HTTP address.
- Stop with docker compose down. Avoid -v because it deletes the local database and uploads.

## Architecture and testing

The editor retains the React/Vite frontend, CSS Modules, vanilla JS iframe engine, Bootstrap page output and React download. Node.js and Express use Mongoose with MongoDB 7. MongoDB stores page HTML, CSS, responsive rules, presets, file paths, revisions and account references. Image bytes use the uploads volume. The order system will extend this API. No Vvveb CMS, PHP server or other database is added.

Stage 1 adds a unique partial owner index, credential versioning, hashed single-use recovery links and separate customer access. The Nginx owner check is mirrored by the local Vite server. The Express API checks permissions independently. Only the CLI can create owner setup tickets. Old links pointing to an editor hash still require a valid owner session.

The backend and frontend each accept npm test after npm ci. Backend tests use disposable MongoDB. Set MONGOMS_SYSTEM_BINARY to an existing MongoDB 7 executable if needed. For editor Playwright tests, use only a disposable test database and provide BN_TEST_OWNER and BN_TEST_PASSWORD for its configured owner. Never run write tests on live data.

Verified locally with Node, MongoDB, Nginx and Chromium. The frontend production build passed. 22 backend and 19 frontend tests passed. A browser walkthrough covered setup, login, page save, logout and customer isolation. Docker Desktop, Windows launch, live email delivery and the full historical Playwright suite were not tested here.

## Approved sequence with a review after each stage

1. Database and accounts (this ZIP).
2. Products, photos, variants, prices, stock and database-backed product list and detail components.
3. Cart, guest and customer checkout, server totals, stock reservations, COD and Razorpay test mode. Verify checkout and raw webhook signatures, reconcile payment status, and use unique event, checkout and payment identifiers.
4. Order administration, order status history, search, filters, revenue, counts, low-stock dashboard and customers. Keep money status separate from shipping status so a shipped COD order is not automatically counted as paid.
5. Customer confirmations and owner alerts with retry and duplicate suppression.

Live commerce requires a deployed API and database. A React download alone cannot accept orders. Until a store integration is released, product, cart and checkout templates are designs only.

## Licensing

The builder retains VvvebJs and Landing credits, the Apache 2.0 license and third-party notices. Keep the license and applicable notices with distributed copies, identify changed files, and verify rights to demonstration photos, fonts and icons before publishing. See docs/LICENSES.md. No CMS or third-party commerce server has been bundled.
