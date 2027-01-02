# BlockNest store administration

## Open the updated panel

1. Back up the previous folder, MongoDB database and upload directory. Unpack this project separately. Follow START-HERE.txt to retain your previous .local folder, uploads and private environment settings. Keep the previous website ID and database to see its history.
2. Install Node.js 24. Run start.bat on Windows or run `npm start` at the project root. The launcher installs dependencies and starts the local database if MONGODB_URI is empty. First launch needs internet access.
3. Open http://localhost:5173 and sign in. In Pages → Super admin select the company and open its admin link. Sign in with its creator account or a staff login assigned to that company. The store panel is at /admin on the store host.
4. Under Products, publish an item with a price and stock. Under Delivery & payments, enable COD for a test. Set any shipping charges under Cart rewards.
5. Add the Online store components in the editor, then rebuild the storefront. Re-export and redeploy both frontend and backend if the site was previously exported. An old deployed checkout will keep running the old code until updated. For a hosted store, preserve the Host header, forward /api and /admin to Express, turn off buffering for event streams and use HTTPS with secure cookies. Use MongoDB configured as a replica set.
6. Test on a disposable store. Keep Overview open and order from another browser. Confirm the order number, total, stock, status and customer history. Browser preview can create real orders and reduce stock. The embedded editor preview disables order submission.

## Connecting an uploaded design

A brand supplied through store-brand.json takes priority. The following example uses the supported format.

```json
{"name":"Forest Soap","accent":"#08635b","ink":"#073831","surface":"#faf8ef","type":"modern"}
```

The panel also looks for saved accent values, CSS colours and design rules when a brand is missing. Refresh the admin after design changes. Colours may be adjusted for contrast. Editorial and modern heading styles share a consistent admin layout.

Use the Online store components or equivalent HTML markers below. The connected runtime reads the current catalog and checkout settings from the same website's API. An arbitrary imported button, independent cart, external checkout or contact form needs to be replaced with the connected block or wired to the API. Orders from a separate Shopify account or an external site are not imported automatically.

| Component | Section marker |
| --- | --- |
| Catalog | `<section data-store="list"></section>` |
| Product with variants and reviews | `<section data-store="detail"></section>` |
| Cart | `<section data-store="cart"></section>` |
| Checkout | `<section data-store="checkout"></section>` |
| Customer tracking by email and order number | `<section data-store="tracking"></section>` |
| Questions | `<section data-store="faq"></section>` |
| Homepage reviews | `<section data-store="review"></section>` |
| Published CMS entries | `<section data-store="content"></section>` |
| Contact form | `<section data-store="inquiry"></section>` |
| Newsletter | `<section data-store="subscriber"></section>` |

## Daily workflows

- Ctrl K or Cmd K searches orders, buyers and products. The bell opens pending work. Select table rows to export them, or leave selections empty to export the filtered list.
- Orders → Manage shows the order, payment, history, shipment and print view. The full-screen manual editor supports a saved or new customer, optional email, shipping address, multiple packs, discounts and a category. COD must be enabled first. Already paid records a payment you received elsewhere and requires a reference. It does not take a payment. Store prices, discounts, free gifts and stock are checked on the server when confirming. Cancel pending COD orders or mark dispatched orders returned to release reserved stock. Mark delivered only after collection for COD. A manual COD refund flag records an external refund. It does not send money.
- Customers combines account details, checkout history and contact records by email. Manual sales without email are grouped by phone. Editing a contact changes the directory entry. Historical orders and account credentials stay intact.
- Revenue uses placed order totals for active COD and captured online orders and externally paid manual orders, including fees and after discounts. The collected figure is separate from COD due. Date filters use India time. Categories select entire orders containing the category. Reports estimate included GST on discounted merchandise only, using the product rates saved with each order. Orders without a rate contribute zero. Reconcile with invoices before tax filing.
- Coupons apply to eligible lines. Thresholds use the original cart subtotal. The extra cart discount applies after the coupon and the prepaid discount follows it. Flat amounts use rupees. Percent coupons use whole percentages. Zero disables a reward threshold. A free gift must be published and in stock. Disable or replace an unavailable gift to prevent eligible carts from being blocked.
- Reviews submitted by customers require approval. Inquiries support status changes and links to email or WhatsApp. Opening a reply link does not send a message. Newsletter signup stores addresses without sending campaigns. CMS entries appear in the content block. Full design editing stays in the builder. SEO metadata is served on the published Express site for / and top-level paths like /shop.html.
- The authenticated event stream refreshes the admin, with a 20-second fallback while the tab is visible. Cart tracking shows the newest 1,000 events. The admin loads store data for local filtering. Benchmark large catalogs or high order volumes before rollout.

## Product and checkout editors

- In Products, choose Add product or Edit. Use the navigation strip or phone section picker. The preview shows pricing and the current cover image. Save as a draft by switching off Publish to store.
- Upload up to eight photos, choose the cover and optionally upload an MP4 up to 40 MiB or add an HTTPS demo link. Keep the uploads folder persistent and allow the video plus multipart overhead through your reverse proxy. Comparison photos are separate from the gallery.
- Separate stock counts packs per option. Shared stock counts individual pieces. Selling two packs of five deducts ten pieces. Set the count explicitly when switching modes. Resolve open orders before changing modes or deleting an option. Untracked stock is intended for items without inventory limits.
- Enable viewing and sales information only where useful. Viewing counts represent active store sessions in the last 65 seconds. Sales count ordered packs on COD and paid orders in the last 24 hours, excluding free gifts, cancellations, returns and refunds.
- Add badges, steps, cautions, specifications, comparisons and linked products as needed. Empty sections stay hidden. Preview related products with another published item in stock.
- In Delivery & payments → Payment settings choose fixed rupee or percentage rules. A percentage COD fee uses discounted merchandise before shipping. Prepaid discounts apply to Razorpay and manual payments already received. Existing prepaid percentages under Cart rewards carry over until payment settings are saved. Test discounts on a sample order. Under Cart rewards, the preview excludes coupons and payment rules.

## External services

Keep secrets outside the ZIP. Razorpay defaults to test mode. Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET in the server environment. Configure /api/store/razorpay/webhook for payment.captured, order.paid and refund.processed. Restart the server, enable Razorpay, then use the connection test. Verify a sandbox checkout and webhook before switching to matching live credentials with RAZORPAY_LIVE=1. Keys are per server process. Use separate deployments for merchants with separate credentials. On a standalone deployment enable RUN_STORE_JOBS=1 for order expiry and optional order mail. Configure RESEND_API_KEY and MAIL_FROM for order emails.

Use Delivery & payments → Delivery settings & logs for package dimensions, pickup and return addresses, optional credential storage, a rate checker and the last 15 days of activity. See CARRIER-SETUP.md for the configurable Selloship adapter, provider mapping, signed webhook, worker and test commands. The default is disabled. The adapter has been exercised with a local simulator only. The Shipment button also supports entering a courier, AWB and tracking URL by hand.

## Local verification

Run `npm test` in backend and frontend separately. Run `npm run build` in frontend. The browser smoke test requires an unused port 8090, Chromium and installed dependencies in both folders. Run `npx playwright install chromium` from frontend or set CHROMIUM to your browser executable. Then run `node checks/browser.mjs` from backend. It creates a disposable database, registers a test store and checks website checkout, live updates, search, manual orders, mobile width and management forms.
