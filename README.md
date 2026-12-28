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

Visit http://localhost:5186/ and choose Sign In to switch demo roles. No credentials. Development uses the default local DB binding. Seed inserts are idempotent and dates stay anchored to the first seed. For older snapshots use a custom range around the original seed date. Run migrations before seeding. The local state is ignored by Git.

With the server running, use a second terminal. Tests use installed Chrome via Playwright and refresh the three screenshots in docs. Set BROWSER_CHANNEL to msedge to use installed Edge. TEST_URL overrides the server URL for local tests.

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
- database/migrations and database/seeds provide five strict demo tables, three fictional businesses and 480 transactions. Merchant scope is M1. The admin view intentionally covers all stores. Pricing uses fictional basis points from the seed. Estimated commission rounds per successful payment to nearest paise. Settlements illustrate gross daily batches. Refunds are independent examples, not reconciled ledger entries.
- public/icons contains the wave mark. public/openapi.json describes the API. tests/demo.test.mjs exercises local routes and browser flows. docs contains previews, deployment guard and project status.

## Approved demo deployment only

No automatic provisioning. Check the [Workers Free limits](https://developers.cloudflare.com/workers/platform/limits/) and [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) against expected use first. Remain on free plans. No R2 required.

1. Obtain approval for remote operations. Run `npx wrangler login` and `npx wrangler whoami`. Verify the correct account and set `$env:CLOUDFLARE_ACCOUNT_ID` to its actual ID. Review the seed and confirm the target contains only fictional data. Use a dedicated new database.
2. Run `npx wrangler d1 create rivonpay-demo`. In wrangler.jsonc add the returned UUID as the string property `database_id` alongside `database_name` in **env.demo.d1_databases[0]**. Leave the default development binding alone. Keep configuration valid JSON for the guard.
3. Run `npx wrangler d1 migrations apply DB --env demo --remote`, then `npx wrangler d1 execute DB --env demo --remote --file database/seeds/demo.sql`. Check with `npx wrangler d1 execute DB --env demo --remote --command "SELECT count(*) FROM demo_transactions"`. Expect 480.
4. After confirming the account, demo data and deployment approval, set `$env:RIVONPAY_APPROVED="fictional-demo"` and run `npm.cmd run deploy`. The script builds with CLOUDFLARE_ENV=demo and checks the generated binding before invoking Wrangler. Never deploy the default development build. Verify /api/health, deep links, demo data and headers after deployment.
5. Only after separate GitHub approval, create a **private** empty rivonpay repository. Review the staged files for secrets and local state, commit on main, add the approved remote and push main. For optional future continuous deployment, connect the existing rivonpay Worker under Settings → Builds to the private GitHub repository with access limited to this repo. Select main, root directory, Node 24, build command `npm ci && npm run typecheck && npm run lint`, deploy command `npm run deploy`. Configure verified CLOUDFLARE_ACCOUNT_ID and RIVONPAY_APPROVED in build settings only after authorizing automatic deploys. Use managed deployment credentials. Disable non-production deployments and protect main with reviews and seeded browser checks. Handle remote migrations separately before incompatible pushes.

See [Cloudflare environments](https://developers.cloudflare.com/workers/vite-plugin/reference/cloudflare-environments/), [D1 CLI](https://developers.cloudflare.com/d1/wrangler-commands/) and [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

## Boundaries and production prerequisites

All records are public examples. Roles are views, never authentication. Checkout animation does not create transactions. Forms validate fixed choices locally. CSV exports the displayed page. Payment links are planned. No provider, real funds, live keys, approvals, documents or outbound support messages. No security or regulatory certification is implied.

Before launch, confirm the authorised provider, legal and commercial agreements, taxes, pricing, onboarding, privacy and grievance contacts. Build a separate authenticated production API with tenant authorization, managed secrets, signed event verification, idempotency, an audited ledger, reconciliation, monitoring, backups and abuse controls. Review provider obligations and independently test security. A PostgreSQL repository can replace D1 behind the repository interface. A flag alone cannot turn on payment processing.