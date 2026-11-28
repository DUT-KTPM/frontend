# AGENTS.md — CSMS Frontend

## Scope and sources

Repository: DUT-KTPM/frontend, a sibling of infrastructure and five independent backend repositories. Current authorized work is **Frontend Project Initialization only**. The latest user instruction authorizes this scaffold even where older workspace/reference instructions say frontend is not initialized. No business screens, complete authentication, dashboard, CRUD, order or payment implementation. Do not modify backend source, shared Gateway or Compose. Do not commit/push without a new user request after review.

The canonical source is **DUT-KTPM/infrastructure**, locally `../infrastructure/docs/`. The user previously corrected the accidental name csms-infrastructure: use infrastructure, not another clone or repository. Read `../infrastructure/AGENTS.md` when available. For independent work, `docs/reference/` preserves the canonical root AGENTS.md, README.md and docs/; `docs/reference/SOURCE.md` and source-manifest.json identify the source base commit and exact working-tree SHA-256 hashes. Those copies are read-only references; old phase reports describe their historical scope, not the current implementation. Update approved contracts in infrastructure first, coordinate consumers/providers and refresh snapshots. Do not edit copied contracts independently.

Before implementation read reference docs/requirements/ (FR, BR, NFR and overview), use_cases/ (list/specifications/diagrams), strategic_ddd/ubiquitous_language.md, microservices-design/ (architecture, deployment, communication, consistency), and api-doc/README.md, api_conventions.md, integration_flows.md plus all five API Markdown/OpenAPI specifications. Only their **public** operations may be consumed. Clean Architecture layer rules in shared docs apply to backends; frontend uses the feature organization below.

## Technology and structure

React, TypeScript strict mode, Vite, React Router declarative mode, Axios, Tailwind CSS via the official Vite plugin, React Context for authentication, ESLint/Prettier, npm with package-lock.json. Use Node 24.21.0 LTS and npm 11.19.0, matching the backends. Inspect package.json for exact pinned versions/scripts. No Next.js, Redux, extra state manager/UI/form library or new design pattern without a demonstrated approved need.

- `src/api/`: shared public Gateway Axios instance; future transport/error mapping only.
- `src/features/{auth,users,menu,tables,orders,billing}/`: feature-owned components, hooks, public request/response DTO types and API functions when implemented. Only auth types exist now; create other directories when needed.
- `src/contexts/`: authentication Context/provider; `src/hooks/`: genuinely shared hooks.
- `src/components/`: reusable presentation components when needed; `src/layouts/`: shared shell.
- `src/pages/`: route-level pages; `src/routes/`: route composition and future UI route guards.
- `src/types/`: shared public envelope types; `src/utils/`: focused pure helpers when needed.
- `src/assets/`: imported assets when needed; `public/`: files served unchanged. No empty class/directory just to fill a template.
- App.tsx composes routes; main.tsx wires StrictMode, BrowserRouter and AuthProvider. Do not import backend Domain/NestJS/ORM code.

Component/page/provider files and exported components use PascalCase (`AppLayout.tsx`). Hooks use `use` + PascalCase (`useAuth.ts`). Other TypeScript files use kebab-case (`auth-context.ts`, `client.ts`, `types.ts`). Types/interfaces use PascalCase, variables/functions camelCase; wire enum values preserve exact UPPER_SNAKE_CASE. Use type-only imports, typed props, unknown at untrusted boundaries; avoid any and unsafe assertions. Keep hooks compliant with React rules and Fast Refresh exports separated from Context values/helpers.

## Business Rules and permissions (future UI)

MANAGER and STAFF are independent roles. Hiding/disabling UI is usability only; backend authorizes every protected request using current account role/status. Never let a frontend role claim override the API.

| Public action                                       | MANAGER | STAFF |
| --------------------------------------------------- | ------- | ----- |
| Login/logout; view products, tables, orders/history | Yes     | Yes   |
| List/create/update/lock users and assign roles      | Yes     | No    |
| Create/update products and selling status           | Yes     | No    |
| Add tables                                          | Yes     | No    |
| Edit tables, deactivate/reactivate                  | Yes     | Yes   |
| Create order; add/update/remove items; cancel       | No      | Yes   |
| Preview checkout and confirm payment                | No      | Yes   |
| List/view invoices; view daily revenue              | Yes     | No    |

ProductCategory is fixed DRINK/CAKE/SNACK; no category management. Table states AVAILABLE/OCCUPIED/INACTIVE; do not offer deactivate on occupied tables or arbitrary status updates. At most one OPEN order/table; additions use the existing OPEN order. Order states OPEN/PAID/CANCELLED, terminal read-only; checkout lock blocks editing/cancel, empty order cannot be paid. Positive integer quantities and VND values; preserve server historical price/name snapshots. Distinct prices remain distinct lines; handle PRODUCT_PRICE_CHANGED and VERSION_CONFLICT by fetching/reconfirming instead of silently replaying mutation. Only CASH/BANK_TRANSFER manual confirmation; immutable invoice, no refund or external payment UI.

Preserve stable client orderId on create retry and checkout UUID Idempotency-Key on payment retry. No blanket Axios retry interceptor for mutations. Known paymentRecorded=true / manualReconciliationRequired=true means payment is already recorded: do not offer charging again or infer that HTTP 503 means unpaid. Ambiguous timeout may require manual reconciliation, not automatic compensation or new checkout IDs. No progress polling, recovery workflow or automatic crash recovery. Daily revenue is JSON integer; handle REVENUE_OVERFLOW as an error, never round or replace the contract with strings. Pagination page=1/limit=20/max=100. No inventory, reservations, takeaway, kitchen states, promotions, multibranch or unapproved MVP function.

## Authentication and JWT

AuthProvider currently supplies only an anonymous Context value; useAuth checks provider wiring. There is no login API call, persistent token storage, refresh flow, guard or authorization implementation in this phase. Do not imply otherwise in UI or tests.

Future auth follows the public login contract: Bearer JWT RS256, issuer csms-user-service, audience csms-api, 30-minute expiry (expiresIn=1800). Client-side logout clears local auth state/token; public logout returns 204 without server revocation. No sessions/refresh-token mechanism. A decoded JWT is a UI hint, not proof of valid authorization. Backend verifies signature/expiry/current role/ACTIVE status. Do not call internal auth-status from the browser. Never store passwords in Context/storage, log JWTs, embed JWT private keys or add persistent token storage before its implementation is explicitly approved. Attach future bearer credentials only to the intended public Gateway instance. Handle expired/401/locked-account responses by clearing state and returning to appropriate UI once authentication screens are in scope.

## Public contracts, DTOs and API calls

- Axios base URL is `VITE_API_BASE_URL`, default `/api`; all VITE_* values are public build-time values. Only a public Gateway origin/path is valid configuration, never service ports 3001–3005, Neon or an internal route. Vite development proxy forwards /api to the planned Gateway at localhost:8080; do not proxy individual services.
- Business API functions belong to their feature and reuse src/api/client.ts; use relative paths (`/products`, not `/api/products` which doubles the prefix). No browser request to /internal, database credentials, Internal Service Token or X-Service-* authentication headers. No direct backend source import, ORM/database connection, fetch bypass or secret environment variable.
- This repo's nginx.conf serves static files and SPA history routing only; the overall Nginx API Gateway remains infrastructure-owned and is not configured here. Its /api and /internal paths return 404 rather than SPA HTML. In the eventual deployment, the outer Gateway routes public API and frontend paths appropriately.
- API success is `{data}`, paginated data adds meta; 204 has no body. Errors `{error:{code,message,details}}`. Keep nullable distinct from optional, UUID/date-time strings, integer constraints and exact enum values. Public login DTOs and shared envelopes are the only starter wire types; derive later DTOs from relevant approved public OpenAPI schemas, not entities/internal DTOs. TypeScript types do not validate untrusted JSON at runtime.
- Handle errors by error.code, not parsing message. Do not render raw Axios config, request headers, stack or full payloads. Show pending/error/empty/success states, disable duplicate submit and use accessible feedback when implementing forms. Preserve entered non-sensitive form values on failure. Do not claim those business UI states are implemented in the placeholder.
- Use native form controls and focused validation: required fields, schema lengths, integers, enum values, password minimum 8 on account creation. Login password requires nonempty, not the creation minimum. PATCH information bodies must contain at least one allowed property; optional fields alone do not reject {}. No unknown fields, silent coercion, invented endpoints or schema changes.

## Testing and Definition of Done

Run `npm install` (or npm ci for the reviewed lock), `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`. Start `npm run dev`: fixed port 5173 with strictPort; verify rendered placeholder, 404/back-home routing, mobile width, keyboard focus and no runtime console errors. `npm run preview` serves production assets on 4173 for local verification. No test runner is installed just for this static initialization; add focused feature tests with approved tooling when implementing actual behavior.

Check Docker build/run and deep-link SPA fallback if Docker Engine is available; otherwise report not run. Read README for build-time API base URL behavior. Keep .env/key files/node_modules/dist ignored while .env.example and package-lock.json are reviewable. Scan source and output for actual secrets; do not print them. Confirm backend repositories remain unchanged.

Done means the technical bootstrap builds/typechecks/lints, public Gateway boundary and documented permission rules are preserved, independent readable contracts have exact source provenance, all performed checks/results/limitations are reported, and no business screen or completed auth is added. Report created files and outstanding issues; never claim tests or integration succeeded when not executed. No automatic commit/push: wait for user review.
