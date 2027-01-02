# Delivery partner setup

The store includes manual shipping and a configurable Selloship adapter. It starts with shipping off. The tests use an in-process simulator. Your account's endpoint paths, fields, success codes and callback authentication still need to be confirmed with the provider. The mappings in this guide describe BlockNest's inputs and outputs.

## Set up a test store

1. Use a disposable website and synthetic addresses with no production orders. Sandbox operations update that website's real records, including stock and payment status. Leave automatic booking off on a production store until verified.
2. Supply environment settings to every API server and worker that accesses the same database. Use the same private encryption key across restarts and back it up securely. Generate one with the following local command.

   `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`

3. Copy the value to SHIP_SECRET_KEY in your private deployment environment. Set SHIP_SANDBOX_BASE to your trusted HTTPS sandbox API root. Leave SHIP_LIVE_BASE empty for local testing. Configure SHIP_CONTRACT_JSON for the provider or for a relay you operate. Use a URL without credentials, query or fragment. Restart the server after changes.
4. Sign in as the shop owner. Open Delivery & payments → Delivery settings & logs. Select Sandbox, enter credentials and fill in the parcel, pickup and return details. Set a separate webhook signing secret if using callbacks. Save with shipping off. Test the connection. Enable shipping and save only after verification. Leave password and signing secret blank to retain saved values. Changing mode requires separate credentials and a fresh signing secret if one was stored. Changes to the server URL or contract require another connection test.
5. Check a rate with two valid PIN codes. The checker shows a provider quote in rupees. Set customer-facing delivery charges under Cart rewards. Place a COD test order with a state and PIN. Open Orders → Manage to book and inspect a waybill, fetch a manifest, sync status or request a return pickup. Verify every status against the carrier. Cancellation of a waybill leaves the store order open. Cancel the store order separately if necessary.
6. The main server runs the order worker automatically. For a standalone exported server, use RUN_STORE_JOBS=1 on the worker deployment. Run one worker for each set of stores. With automatic booking enabled, COD, confirmed Razorpay payments and externally paid manual orders enter the queue. The worker checks the queue approximately every 15 seconds. Transport failures require review. If a request times out, or a worker stops during booking, first look up the order at the carrier to avoid duplicate dispatch. Reconcile the tracking details before trying again. A stuck processing lock after a crash needs operator review.
7. In the activity list, check successful and failed calls by order, AWB or operation. Product data and customer addresses are excluded from the log. Logs are filtered to the last 15 days and expire in MongoDB. Keep tracking links and telephone details private.

## Adapter contract

Every action sends an HTTPS POST with a nine-second timeout. Automatic redirects are disabled. The default authentication is HTTP Basic with username and password. Use `bearer` for a Bearer token, `token` for a raw Authorization value or `body` to add username and password to the input fields. Use `format` set to `form` for URL-encoded forms. The default request format is JSON. Booking, cancellation and reverse pickup include an Idempotency-Key. Verify the provider honours the key or deduplicate in your relay.

| Action | Default path | Input and expected response |
| --- | --- | --- |
| test | test | vendor_id. Require authenticated success. |
| rate | shipping_charges | from, to, kg, method (cod or prepaid), amount in rupees, vendor_id. Return charge in rupees. |
| book | waybill | Shipment object. Return awb, optionally courier, tracking_url and order_id. |
| sync | waybillDetails | order_id, awb, attempt, vendor_id. Return status and optionally the matching awb. |
| manifest | manifest | Same request as sync. Return url as a secure HTTPS link. |
| cancel | cancel | Same request as sync. Require confirmed success. |
| reverse | reversePickup | Shipment object including the outgoing awb. Return the reverse pickup awb. |

A shipment has order_id (the BlockNest order number), attempt, awb, vendor_id, service_type, courier_id, courier, weight_grams, length_cm, width_cm, height_cm, pickup, return_address, customer, amount, cod and items. Items include name, pack, quantity, price in rupees and hsn. The pickup object has name, phone, email, line1, line2, pin, city, state and id. The customer has name, phone, optional email, address, optional landmark, pin, city, state and country. Use the provider's required units and send only the fields it needs.

Successful mapped responses are HTTP 2xx JSON containing a success flag and a data object. The adapter also accepts the first row of a data array. The following illustrative mapping expects a rate response with an ok flag and a price. Replace these example fields with confirmed account values. A dollar-prefixed string reads a dotted path from the source. An omitted action uses the default mapping.

```json
{
  "auth": "bearer",
  "paths": { "rate": "fee" },
  "requests": {
    "rate": { "origin": "$from", "destination": "$to", "weight": "$kg", "value": "$amount", "payment": "$method" }
  },
  "responses": {
    "rate": { "success": "$ok", "data": { "charge": "$price" } }
  },
  "statuses": { "moving": "shipped" },
  "webhook": { "order_id": "$order_id", "awb": "$awb", "status": "$status" }
}
```

Set the mapping as one compact JSON string. In a .env file wrap it in single quotes to preserve dollar signs. Use a trusted server-side relay if the account needs token exchange, non-POST requests, conversions or another signature scheme. The relay must authenticate incoming requests and verify the original provider signature before forwarding.

## Webhook

Copy the public store URL from the editor. The endpoint is POST /api/webhooks/selloship/order-status on the website host. Send application/json and X-Selloship-Signature containing the 64-character hex HMAC-SHA256 of the exact raw body using that store's webhook signing secret. The default payload contains order_id, awb and status. The order number must be the BlockNest reference. Mapped statuses include shipped, out for delivery, delivered and returned. A delivered COD order is marked collected. Use returned only for a confirmed return to origin after dispatch. The order and AWB must match and duplicate state changes are ignored. Reverse pickup booking alone does not refund a customer.

## Local checks

In backend, run `node --test --test-name-pattern="shared packs" test/operations.test.js`. It starts a temporary database and uses simulated HTTPS responses for credential checks, rates, dispatch, tracking, signed callbacks, rejected updates, return handling, rebooking and reverse pickup. The browser smoke test in STORE-ADMIN.md also verifies the editors and the connected storefront. Set TEST_MP4 to an absolute path to a short test MP4 to include the video upload in the browser check.
