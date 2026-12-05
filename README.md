# CSMS Frontend

React/TypeScript frontend for Coffee Shop Management System. The User Service screens cover login and logout for Manager and Staff, plus employee account management for Manager.

Menu Service screens cover product browsing for both roles and product management for Manager.

## Install and run

Use Node.js **24.21.0 LTS** and npm **11.19.0** (same as backend scaffolds; see .nvmrc/.node-version).

```sh
npm install
```

Optional PowerShell local configuration:

```powershell
Copy-Item .env.example .env
```

```sh
npm run dev
```

Open [localhost:5173](http://localhost:5173). The app opens the login screen. Vite requires port 5173 to be free.

## User Service screens

| Route      | Who can use it              | Actions                                                                                                                   |
| ---------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `/login`   | Manager and Staff           | Sign in with an employee account                                                                                          |
| `/account` | Signed-in Manager and Staff | View their profile, status and timestamps, and sign out                                                                   |
| `/users`   | Signed-in Manager           | List, search, filter, and paginate employee accounts. Create accounts, edit names and roles, and lock or unlock accounts. |

Manager creates employee accounts after signing in. The token lives in React memory. Reloading the page requires signing in again. User Service checks current account status and role on protected requests.

To use these screens with real accounts, start [User Service in business mode](../user-service/README.md#start-business-mode), provision the initial Manager, and run the [public Gateway](../infrastructure/gateway/README.md). The login screen loads while the services are offline, and submitting credentials then displays a connection error.

## Menu / Products screens

- `/products`: signed-in Manager and Staff can search by name, filter by fixed category and selling status, and browse pages of 20 products. Manager can create products here.
- `/products/:productId`: both roles can read product details; Manager can edit information/prices and confirm stopping or resuming sales.

Menu uses only the five public product endpoints through the shared Gateway Axios instance. Searches use `search`; category is DRINK/CAKE/SNACK. A new product is AVAILABLE. There is no delete or category management action. Prices are safe positive integer VND; names contain 1–150 Unicode code points. Information PATCH sends only changed fields and rejects an empty body; status uses its dedicated endpoint. Optional text distinguishes omitted values (unchanged), `null` (no description/image), and empty strings. The form's “Không có mô tả/ảnh” choices explicitly send `null`.

Backend checks current roles and account status. As with employee management, UNAUTHORIZED, ACCOUNT_LOCKED and FORBIDDEN end the local session. Form inputs remain available after other request errors. Menu price/status edits do not change historical order snapshots. To exercise real product requests, run Menu Service in business mode along with User Service and the public Gateway.

No test runner or `test` script is installed. Verify with typecheck, lint, format:check and build, plus browser checks against a running Gateway or explicitly mocked public responses. Mock checks do not establish live backend integration.

`node scripts/verify-menu.mjs` runs focused offline assertions for form validation, changed-field PATCH bodies, the five public requests, response validation and error-code messages. It uses existing Vite and Node libraries without contacting a backend or adding a test framework.

## API configuration

```dotenv
VITE_API_BASE_URL=/api
```

The default `/api` uses the public Nginx Gateway in same-origin deployments. In development Vite forwards `/api` to the public Gateway at `http://localhost:8080`. A separate API origin must identify the public Gateway and include the `/api` path. Configure CORS on the Gateway for the frontend origin when using separate origins.

All VITE_* values are embedded into browser assets at **build time** and are public. Never put database URLs, credentials, private keys, JWTs or Internal Service Tokens here. Frontend has no Neon configuration and never calls `/internal`. Changing container environment after image build does not change the bundled API URL: rebuild with the intended public build argument. See [Vite environment documentation](https://vite.dev/guide/env-and-mode).

## Commands

```sh
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run preview
```

Production files are generated in ignored `dist/`. The static preview runs at [localhost:4173](http://localhost:4173). `npm run format` formats owned files. Copied canonical docs and the lockfile are excluded.

## Feature organization

```text
src/
├── api/client.ts                 # public Gateway Axios instance and error messages
├── contexts/                     # authentication session and context
├── features/auth/                # public authentication API and wire types
├── features/users/               # employee API and account form
├── features/menu/                # public product DTOs, API, validation and form
├── hooks/useAuth.ts
├── layouts/AppLayout.tsx
├── pages/                        # route pages, including product directory/details
├── routes/AppRoutes.tsx
├── types/api.ts                  # public response/error/pagination envelopes
├── App.tsx
├── main.tsx
├── styles.css
└── vite-env.d.ts
public/coffee.svg
```

Component filenames use PascalCase, hooks use useXxx, and other modules use kebab-case. Read [AGENTS.md](AGENTS.md) for role rules, wire type conventions and JWT handling.

## Docker

```sh
docker build --build-arg VITE_API_BASE_URL=/api -t csms-frontend .
docker run --rm -p 8081:80 csms-frontend
```

Open [localhost:8081](http://localhost:8081) for standalone static preview. The multi-stage Dockerfile builds using Node 24.21.0 and serves `dist/` using Nginx. `nginx.conf` supports history routing via index.html fallback; missing compiled assets return 404. `/api` and `/internal` return 404 in this standalone static server: API routing belongs to the separate outer Gateway owned by infrastructure. No shared Compose or API Gateway is created here.

For a separately hosted public Gateway, provide its URL as a build argument. `.dockerignore` excludes .env, keys, docs, Git and local dependencies from the build context.

## Canonical documentation

Authoritative source: [DUT-KTPM/infrastructure](https://github.com/DUT-KTPM/infrastructure), readable locally at [../infrastructure](../infrastructure/README.md). The previous csms-infrastructure name was corrected by the user; no repository with that local name is needed.

Complete reference material, including FR/BR/UC and all five approved OpenAPI contracts, is copied under [docs/reference](docs/reference/SOURCE.md). The source manifest records the canonical base commit and per-file hashes. Refresh approved source docs and contracts before updating affected snapshots.
