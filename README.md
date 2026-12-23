# OffroadKit + HomeKit

Static storefront and Cloudflare Worker for [offroadkit.ir](https://offroadkit.ir).

## Storefronts

- **OffroadKit**: vehicle, off-road and camping products.
- **HomeKit**: home and office accessories under `/homekit/`.
- HomeKit product pages live under `/homekit/product/`. The current car-key-holder page presents two separate product variants and uses the supplied product photos from `/images/`.

## Runtime

- Cloudflare Worker entry point: `worker.js`
- Static asset binding: `ASSETS`
- D1 binding: `DB` (declared in `wrangler.jsonc`)
- Order/payment endpoints: `/order-create`, `/pay`, `/pay-callback`
- Torob order endpoint: `/torob/v1/orders` (must remain disabled until live integration tests pass)

The presence of a D1 binding in `wrangler.jsonc` is configuration in source control; it does not prove that the production Worker has the binding or that the schema has been applied. Do not deploy or enable Torob based only on repository state.

## Development

Run the static HomeKit integrity check from the repository root:\n\n```sh\nnode scripts/check-homekit.mjs\n```\n\nBefore publishing changes, verify:
1. `/homekit/` serves `homekit/index.html` through the Worker asset binding.
2. Both product photos load independently on the HomeKit product page.
3. `/homekit/product/car-key-holder.html` is included in `/sitemap.xml`.
4. Existing OffroadKit routes, checkout and payment callback remain unchanged.
5. D1 schema and payment flows are tested in a non-production environment before production activation.

See [HomeKit architecture and readiness](docs/homekit-architecture.md) and [Torob order tracking](docs/torob-order-tracking.md).
