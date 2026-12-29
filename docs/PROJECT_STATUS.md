# RivonPay sandbox

1. Initialized Vite, design tokens, wave mark, responsive navigation and shared controls.
2. Public pages, carousel, API examples and local practice forms implemented.
3. Merchant views, filters, charts, transaction drawer and current-page CSV implemented against API contract.
4. Admin sidebar, aggregate analytics, merchant and revenue views implemented.

5. Local D1 schema, repeatable fixtures, public GET endpoints, validation and OpenAPI added.
6. Local build, type check, lint and four integration groups passed. Chrome widths 360, 768 and 1440. All 11 public routes and both overviews tested at each width. Both eight-link sidebars exercised at 360. Verified 11 GET paths, invalid requests, pagination, merchant scope, search, CSV and deployment guard rejection. No physical phone test, remote resources or deployment. See README for approval gates.

## Initial file inventory

- .env.example
- .gitignore
- AGENTS.md
- README.md
- database/migrations/0001_demo.sql
- database/seeds/demo.sql
- docs/PROJECT_STATUS.md
- docs/admin.png
- docs/deploy.mjs
- docs/home.png
- docs/merchant.png
- index.html
- package-lock.json
- package.json
- public/_headers
- public/icons/wave.svg
- public/openapi.json
- src/components/admin/metrics.ts
- src/components/charts/Analytics.tsx
- src/components/common/Table.tsx
- src/components/common/ui.tsx
- src/components/merchant/Overview.tsx
- src/components/public/Code.tsx
- src/components/public/Demo.tsx
- src/config/content.ts
- src/hooks/useDemo.ts
- src/layouts/Portal.tsx
- src/layouts/Public.tsx
- src/main.tsx
- src/pages/admin/Admin.tsx
- src/pages/merchant/Workspace.tsx
- src/pages/public/Home.tsx
- src/pages/public/Info.tsx
- src/services/api.ts
- src/styles/base.css
- src/styles/portal.css
- src/styles/public.css
- src/types/demo.ts
- tests/demo.test.mjs
- tsconfig.json
- vite.config.ts
- worker/index.ts
- worker/providers/payment.ts
- worker/repositories/demo.ts
- worker/services/filters.ts
- worker/validation/query.ts
- wrangler.jsonc
7. Local sandbox update. Contact form with review and editing, temporary fictional sign-in, eight merchant options and four admin options (Summary, Users Tool, Account Details, API Management). Public read-only routes retained. No real authentication, submissions or remote changes.

8. Local application review with Telegram, accounts and active QR profiles. Added transaction plots, illustrative gross profit and simulated checkout with OpenAPI. Verified both review outcomes and profile switching locally. Hosted release unchanged.
9. Local admin sign-in via ignored development bindings. Local review reads and decisions require a server session. Hosted sandbox remains separate.
10. Unified login and merchant landing page. Admin Console appears only for authenticated local administrators. Browser tests use simulated session responses for privileged UI coverage. Six test groups, typecheck, lint and build passed.

11. Local owner-only role management for approved applications. Verified grant, separate login and revocation in isolated browser contexts against the local routes with in-memory SQLite.

12. Local self-selected sandbox passwords, approval status page and owner-managed support Telegram. Existing accounts retained.

13. Public team sandbox release. Website and terms acceptance, shared D1 sessions, hosted sign-in, USD homepage examples, animated order tour and fraud prevention. Supersedes earlier local-only release notes.
14. Team registration accepts business contact details and website paths with versioned consent. Financial data and payment workflows remain simulated. All eight test groups, lint, typecheck and build passed.

15. Email verification via Resend before review, sandbox order API, QR simulations and signed event replay. Local browser and isolated Worker/D1 tests use mock email. Pending release steps include sender setup, migration 0006, deployment and a real inbox test.

16. Verified prior rollout and added email password recovery, authenticated password changes, session invalidation and branded registration and recovery emails. Local tests passed with mock email. Migration 0007 and release pending.

17. Added exact HTTPS origins for rivonpay.co.in and www.rivonpay.co.in while retaining workers.dev. Eight-character minimum across registration, recovery and settings. Local tests, typecheck, lint, build and Worker simulation passed. DNS, custom domains and deployment pending.

18. Local release ready for migration 0008_fees. Added merchant fee snapshots, isolated transaction history, daily reports and completed withdrawal totals. Added 30-second email resend, removed sample login and published a three-page API guide in the local build. All nine test groups, typecheck, lint, build, Worker/D1 smoke and deploy dry run passed. Email tests mocked. Confirm sending-domain DNS before relying on live OTP. No live payments or payouts.

19. Owner fee controls now cover verified pending and approved merchants independently of approval. Browser tests confirmed persistence after refresh and unchanged pending status. All nine test groups, typecheck, lint, build and local Worker/D1 smoke passed. Live BharatPe remains disconnected pending provider specifications.

## Random QR simulation
Migration 0009 adds bounded, atomic adjusted amount reservations and unique fictional references. Test checkout generates its own receipt and checks merchant, order, amount, time and success before applying the current fee once. No BharatPe access, live UPI QR or external payment verification.
Local D1 migration, Worker smoke, typecheck, lint, build and nine browser/API tests passed. Additional receipt mismatch and replay checks passed in the targeted hosted simulation. PDF regenerated. No remote changes.
