# GHL PayPal / Google Pay backend
Sandbox-first Express API. Node 22+. No credentials are bundled.

## Setup (PowerShell)
```
npm install
Copy-Item .env.example .env
npm run dev
```
Open http://localhost:5000/api/health. Fill in sandbox credentials when received. Run `npm test`.

## API contract
- GET /api/health: readiness information.
- POST /api/paypal/create-order: empty JSON body; returns id and proof. Amount is server controlled.
- Frontend: use PayPal Google Pay SDK config and confirmOrder with returned id and Google payment method data; handle payer action as documented by PayPal. Never send the client secret to GHL.
- POST /api/paypal/capture-order: JSON {"id":"PAYPAL_ORDER_ID","proof":"PROOF_FROM_CREATE"}. Only show success when paid is true. Retain proof for retries. Capture uses a stable PayPal idempotency key.
- POST /api/paypal/webhook: verifies PayPal signature using configured webhook ID. Currently logs verified event metadata only.

## Before production
This is a starter backend, not a production-certified payment system. Add persistent checkout/order records tied to customer or invoice, durable create-order idempotency, webhook event deduplication and reconciliation, monitoring, distributed rate limiting, and authenticated GHL updates. CORS is not authentication. Configure trusted proxy settings for your hosting topology, HTTPS, secret storage, and production domain allowlist. Do not enable live payments until authorized. Verify merchant eligibility and Google Pay production approval; Affirm/Klarna are not guaranteed by this API. No frontend SDK implementation is included. Test pending, declined, duplicate and interrupted payments. Do not log payment tokens or credentials.

PayPal documentation: https://developer.paypal.com/v5/google-pay/integrate/ and https://developer.paypal.com/docs/api/orders/v2/ .
