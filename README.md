# CSMS Frontend

React/TypeScript frontend for Coffee Shop Management System. This step implements the technical bootstrap: Vite, React Router, Tailwind, Axios configuration, an anonymous authentication Context, a startup placeholder and a 404 page. Business screens, authentication flows and business API calls are not implemented.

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

Open [localhost:5173](http://localhost:5173). Port 5173 is strict: an occupied port causes startup failure rather than silently selecting another port. The placeholder works without Gateway/backend/Neon and sends no business requests.

## API configuration

```dotenv
VITE_API_BASE_URL=/api
```

The default `/api` uses the public Nginx Gateway in the final same-origin deployment. In development Vite forwards `/api` to `http://localhost:8080`, the planned public Gateway. No individual backend port is used. This task does not configure that Gateway; requests will fail until it exists. The placeholder does not call it. A separate remote API base URL must identify the public Gateway and include `/api`, for example `https://<PUBLIC_GATEWAY_HOST>/api`; configure that Gateway's CORS later if origins differ.

All VITE_* values are embedded into browser assets at **build time** and are public. Never put database URLs, credentials, private keys, JWTs or Internal Service Tokens here. Frontend has no Neon configuration and never calls `/internal`. Changing container environment after image build does not change the bundled API URL: rebuild with the intended public build argument. See [Vite environment documentation](https://vite.dev/guide/env-and-mode).

## Commands

```sh
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run preview
```

Production files are generated in ignored `dist/`; preview is [localhost:4173](http://localhost:4173). `npm run format` formats owned files; copied canonical docs and lockfile are excluded. No unit-test runner or business integration suite is added in this phase. See [initialization report](docs/frontend_initialization.md) for actual verification results and remaining limits.

## Feature organization

```text
src/
├── api/client.ts                 # public Gateway Axios instance; no calls yet
├── contexts/                     # anonymous auth Context/provider scaffold
├── features/auth/types.ts        # public login wire types only
├── hooks/useAuth.ts
├── layouts/AppLayout.tsx
├── pages/                        # initialization and 404 pages
├── routes/AppRoutes.tsx
├── types/api.ts                  # public response/error/pagination envelopes
├── App.tsx
├── main.tsx
├── styles.css
└── vite-env.d.ts
public/coffee.svg
```

Create `features/users`, `menu`, `tables`, `orders`, `billing` when those features are approved; likewise add components/assets/utils only when used. Do not fill the scaffold with unused business screens or empty classes. Component filenames use PascalCase; hooks use useXxx; non-component modules use kebab-case. Read [AGENTS.md](AGENTS.md) for role rules, wire type conventions, JWT handling and Definition of Done.

AuthProvider currently contains an anonymous value only. No login/logout action, JWT persistence, request interceptor, permission guard or protected route exists. MANAGER/STAFF restrictions remain backend-enforced when business features are added. UI state must not be treated as authorization.

## Docker

```sh
docker build --build-arg VITE_API_BASE_URL=/api -t csms-frontend .
docker run --rm -p 8081:80 csms-frontend
```

Open [localhost:8081](http://localhost:8081) for standalone static preview. The multi-stage Dockerfile builds using Node 24.21.0 and serves `dist/` using Nginx. `nginx.conf` supports history routing via index.html fallback; missing compiled assets return 404. `/api` and `/internal` return 404 in this standalone static server: API routing belongs to the separate outer Gateway owned by infrastructure. No shared Compose or API Gateway is created here.

For a separately hosted public Gateway, provide its URL as a build argument instead of `/api`. The frontend can still render without it, but business API integration requires the Gateway and approved APIs to be implemented. `.dockerignore` excludes .env, keys, docs, Git and local dependencies from build context.

## Canonical documentation

Authoritative source: [DUT-KTPM/infrastructure](https://github.com/DUT-KTPM/infrastructure), readable locally at [../infrastructure](../infrastructure/README.md). The previous csms-infrastructure name was corrected by the user; no repository with that local name is needed.

Complete reference material, including FR/BR/UC and all five approved OpenAPI contracts, is copied under [docs/reference](docs/reference/SOURCE.md). Follow the focused reading guidance in AGENTS.md. The source manifest records the canonical base commit and per-file hashes, explicitly identifying uncommitted source changes. Business and historical initialization docs remain reference material; only this repo's technical frontend scaffold is implemented here. Refresh approved source docs/contracts first, then affected snapshots; do not edit copies independently.

No backend source changes, live database access, business screens, shared Gateway/Compose, commit or push are part of this frontend initialization step.
