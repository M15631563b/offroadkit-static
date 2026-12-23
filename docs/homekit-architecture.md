# HomeKit architecture and readiness

## Current structure

- `/homekit/` — HomeKit storefront landing page.
- `/homekit/product/car-key-holder.html` — product detail and inquiry page for the two key-holder designs.
- Product photo slots are intentionally placeholders until the two approved HomeKit product photos are added. Existing `/images/ResizedImage_...` files were inspected and found to be OffroadKit vehicle photos, so they are not used in HomeKit.
- The Worker redirects `/homekit` to `/homekit/` and serves the actual static HomeKit page from the `ASSETS` binding. The product detail URL is served by the normal static asset fallback.
- Both HomeKit URLs are included in the Worker-generated sitemap.

## Product and pricing policy

The current product page shows indicative prices only. They are explicitly labelled as experimental and not final sale prices. Do not connect these values to checkout, product feeds, structured `Offer` data, or paid advertising until the owner confirms the final price, dimensions, materials, stock and fulfilment terms.

The two product designs must remain visually separate:
1. Vehicle rear/body design.
2. Wooden-garage design with a model car.

Do not use a generic mockup as a substitute for the supplied product photos.

## What is ready in the repository

- HomeKit route and static page structure.
- Product detail page with two separate model cards and WhatsApp inquiry links.\n- OffroadKit checkout now applies server-side checks for required customer fields, email, phone, postal code, allowed shipping methods and request size; product prices continue to be calculated from the server-side price table.
- Separate photo slots for the two product variants; no unrelated OffroadKit image is displayed.
- Canonical URLs and Persian RTL metadata.
- Sitemap entries for the HomeKit landing and product page.
- Worker route that serves the maintained static HomeKit page rather than the old temporary no-index placeholder.

## Remaining work before a real HomeKit checkout

- Confirm final product details, dimensions, materials, manufacturing lead time, stock and final prices.
- Add a product catalogue data source with stable IDs, variant identifiers and inventory rules.
- Implement a separate HomeKit cart/order flow; do not reuse OffroadKit vehicle-specific checkout fields.
- Add server-side price calculation and order validation for HomeKit products.
- Add order persistence and payment status handling with D1 only after the schema and migration have been reviewed.
- Add order lookup and cancellation/refund operations with authorization and audit logging.
- Add admin-only product and order management. No public endpoint may expose customer addresses, phone numbers or order records.
- Add automated tests for price tampering, duplicate submissions, invalid quantities, payment callback replay, failed payment, and unavailable storage.

## Cloudflare deployment boundary

`wrangler.jsonc` declares the Worker and D1 binding, but repository configuration alone cannot confirm the live Cloudflare state. Before production deployment, verify the Worker service, asset binding, D1 database ID, applied schema, secrets and environment variables in the actual Cloudflare account. Keep Torob disabled until its authentication and order-export tests pass.

## Acceptance checks

- [ ] `/homekit/` returns the HomeKit landing page, not the temporary placeholder.
- [ ] The two correct HomeKit product photos are uploaded and displayed separately after user confirmation.
- [ ] Both image URLs return successful responses.
- [ ] HomeKit pages appear in `/sitemap.xml`.
- [ ] OffroadKit homepage, product pages, cart and payment routes are unchanged.
- [ ] No unconfirmed price is treated as a final checkout amount.
- [ ] No production deployment occurs without explicit approval and live environment verification.
