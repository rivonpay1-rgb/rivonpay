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
