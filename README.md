# RivonPay

A public fintech sandbox. React, Vite, TypeScript, React Router, Tailwind, Lucide, Recharts and self-hosted Inter run alongside Hono, Zod and Cloudflare D1 on Workers with static assets. The Cloudflare Vite plugin is pinned to major 1 for Wrangler JSON configuration compatibility.

## Local review

Use Node 24 and npm. Run from C:\git\RivonPay in PowerShell.

```powershell
npm.cmd ci
npm.cmd run db:migrate
npm.cmd run db:seed
npm.cmd run dev -- --port 5186 --strictPort
```

Visit http://localhost:5186/login to sign in or /demo/merchant for a read-only sample. Public merchant previews are fictional. Admin access requires an authorized session. Development uses the default local DB binding. Seed inserts are idempotent and dates stay anchored to the first seed. For older snapshots use a custom range around the original seed date. Run migrations before seeding. The local state is ignored by Git.

With the server running, use a second terminal. Tests use installed Chrome via Playwright and refresh the contact, login and admin screenshots in docs. Set BROWSER_CHANNEL to msedge to use installed Edge. TEST_URL overrides the server URL for local tests.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

## Source map

- src/main.tsx and layouts handle routing and navigation. pages and components contain public, merchant and admin views. styles/base.css owns tokens. config/content.ts contains pricing and policy wording.
- src/hooks, services and types handle API loading and shared data contracts.
- worker/index.ts registers GET handlers and security headers. validation and services check requests. repositories/demo.ts owns SQL. providers/payment.ts declares a disabled future boundary.
- database/migrations and database/seeds provide strict demo tables, three fictional businesses and 480 transactions. Merchant scope is M1. The admin view intentionally covers all stores. Pricing uses fictional basis points from the seed. Estimated commission rounds per successful payment to nearest paise. Settlements illustrate gross daily batches. Refunds are independent examples, not reconciled ledger entries.
- public/icons contains the wave mark. public/openapi.json describes the API. tests/demo.test.mjs exercises local routes and browser flows. docs contains previews, deployment guard and project status.


## Hosted team sandbox

The official host is https://rivonpay-demo.rivonpay1.workers.dev. Team members use /register with their business name, email, Telegram username, domain or HTTPS website, test-only password and explicit acceptance of /terms. Keep the email and password for login. Verify the emailed code within ten minutes. Use Forgot password on /login to reset by email or Settings to change the password with the current credential. Apply migration 0007_password before deploying this version and retain TEAM_AUTH. Admins see website and consent history in Users Tool → View account. The original owner controls Telegram and delegated admin roles. Approval does not enable payments. Sessions last up to one hour. Anonymous users can still see shared sample merchant data.

The /api/local path is retained for compatibility. The Worker permits local loopback development and the HTTPS origins listed in src/config/hosts.ts, including rivonpay.co.in and www.rivonpay.co.in. New sandbox passwords require at least eight characters. The hosted Worker uses D1 sessions and a separate TEAM_AUTH secret. Never upload .dev.vars. Do not log passwords, proofs or session values. For hosted sign-in the browser derives a password proof using Web Crypto PBKDF2 with SHA-256, 600000 iterations and the normalized sandbox identity. Treat the proof as a password. The Worker stores a keyed verifier. The sandbox has no identity verification and is not production authentication. The public queue is limited to 500 applications. Test data persists until removed. No banking or live customer data is permitted.

## Email and sandbox orders

Configure RESEND_API_KEY and RESEND_FROM as runtime secrets on rivonpay-demo before deployment. Use a sending-only Resend key scoped to a verified domain and a From address on that domain. Keep TEAM_AUTH intact. For local email testing put those two additional values in the ignored .dev.vars only. The automated tests mock delivery. Run node tests/worker-smoke.cjs after building for an isolated Worker and D1 test.

Apply 0006_verification before releasing. Old pending applicants must re-register with the same email and verify it. Existing approved accounts remain active. Codes allow five attempts, one send every 30 seconds and five per hour per address. No application is created until verification. An expired code or a changed form requires a new code.

Approved accounts can generate server credentials under API Integration. Keep the secret when first displayed. See /developers for the JSON contract. Checkout and event history are sandbox only. The URL is a label for simulation. No external webhook requests or automatic retries run. Rotating keys invalidates both secrets and old signatures will no longer verify with the current key.

## Merchant sandbox balances

Apply 0008_fees before releasing the ledger. The owner sets each verified pending or approved merchant's fee in Admin Console → Users Tool. Enter a percentage from 0 to 100 with up to two decimals. Default and historical fees start at zero. At successful checkout the Worker snapshots the current rate and D1 calculates fees in integer paise with half-up rounding. The read-only ledger shows only the current merchant’s orders. Gross receipts use India calendar days. Available balance excludes extra payments and deducts historical fees and recorded completed sandbox withdrawals. No live payouts, provider connections or withdrawal creation are included.

Download public/rivonpay-api.pdf from /developers or API Integration. To rebuild it after API changes, run node docs/build-api.mjs with Chrome and the project dependencies installed. Commit the generated PDF with its source.

## Updating the existing demo

1. Verify the authorized account with Wrangler whoami and check rivonpay-demo, binding DB, and the existing TEAM_AUTH secret. Preserve the secret across deployments. Do not seed over existing team data. Run npm run db:migrate locally and npm run db:seed for local fixtures.
2. With the seeded local server running on port 5186 run npm run typecheck, npm run lint, npm test and npm run build. Tests refresh screenshot fixtures. Review git status and the staged diff. Never stage secrets, actual user records or local databases.
3. After explicit release approval apply pending migrations with npx wrangler d1 migrations apply DB --env demo --remote. Push reviewed changes to main only when ready for the linked Cloudflare build to run.
4. Check the linked build before deploying again. For manual deployment set CLOUDFLARE_ACCOUNT_ID to the verified account and RIVONPAY_APPROVED to fictional-demo, then run npm run deploy. The script checks the generated Worker name, D1 binding and rate limit. Initial provisioning only can use RIVONPAY_SECRETS_FILE pointing to a private Wrangler JSON secret file outside the repository.
5. Verify /api/health, /register, /terms and /api/local/session. Verify a fictional application reaches pending review and unauthorized users cannot read applications. Configure a verified support handle before sharing. Keep the source repository private where possible.

## Limitations

The home page uses illustrative USD examples. API, reports and QR checkout retain integer INR paise. No real funds, foreign exchange or provider connection. Before commercial launch obtain legal review, provider agreements, proper customer verification, tenant isolation, anti-abuse controls, monitoring and reconciliation. Replace the team login system with reviewed production authentication.
