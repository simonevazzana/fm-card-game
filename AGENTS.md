# AGENTS.md

## Project

pnpm workspace monorepo for a stats-based card game using Football Manager data.

- `apps/web`: React 19 + Vite 6 PWA
- `apps/server`: Fastify 5 + Socket.IO + PostgreSQL (`pg`) server
- `packages/protocol`: shared Socket.IO event names, payload types, and Zod schemas (no Socket.IO dependency)
- `packages/game-engine`: pure deterministic game logic
- `data-import`: Python scripts for Football Manager data extraction
- `infra/docker-compose.yml`: PostgreSQL 18 for local development

## Commands

Run from the repository root unless noted.

```bash
pnpm dev           # build shared packages, then run web + server in parallel
pnpm dev:web       # web only (does not build shared packages)
pnpm dev:server    # build shared packages, then server only
pnpm build         # build all workspace packages recursively
pnpm build:packages # build protocol + game-engine
pnpm lint          # lint every workspace package
pnpm typecheck     # build shared packages, then typecheck every workspace package
pnpm start:server  # run compiled server from apps/server/dist
pnpm db:migrate    # apply apps/server/migrations/*.sql via schema_migrations
```

Target a single package with pnpm filters, e.g. `pnpm --filter @fm-card-game/server lint` or `pnpm --filter @fm-card-game/web typecheck`.

There are currently no test scripts or CI workflows.

## Key constraints and gotchas

- Shared packages export compiled `dist/`, not source. Build them before typechecking or starting dependent packages. Root `dev`, `dev:server`, and `typecheck` already run `build:packages`; package-level scripts do not. Root `pnpm build` relies on pnpm dependency ordering.
- All packages are ESM (`"type": "module"`) and TypeScript uses `NodeNext`, so relative imports need `.js` extensions (even in `.ts` files).
- Code style is StandardJS: no semicolons, single quotes (including JSX props), and a space before function parentheses. `apps/web` enforces this with `neostandard`; `apps/server`, `packages/protocol`, and `packages/game-engine` still use stock ESLint recommended configs, so fix style manually there.
- `neostandard` is pinned to `0.12.0` in `apps/web` because the current Node 22.3 does not support newer versions (they require Node >=22.13).
- The server loads `apps/server/.env` with `process.loadEnvFile` relative to `process.cwd()`, so start the server via its pnpm scripts (or from `apps/server`). Environment variables are validated with Zod in `src/config/env.ts`; update `.env.example` when adding config.
- PostgreSQL is required for `/ready`, not for startup or `/health`. `buildApp(config, providedDb)` accepts an injected `Database` for tests/scripts. Tables are managed by `apps/server/migrations/`; run `pnpm db:migrate` after schema changes (tracked in `schema_migrations`).
- Auth is Google OAuth with a JWT in an `HttpOnly` cookie (`fm_token`, signed via `@fastify/jwt`); `registerAuthGuard` in `src/http/auth.ts` protects every route except explicit `PUBLIC_PATHS` (`/health`, `/ready`, `/auth/google`, `/auth/google/callback`, `/auth/logout`). Protected handlers read `request.user` (`sub` = Google subject). Put protected application endpoints under `/api/*`, and authenticate Socket.IO handshakes too. Google OAuth needs `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` in `apps/server/.env`; without them `/auth/google` returns 503.
- Socket.IO shares the Fastify HTTP server and port, and uses the same `CORS_ORIGINS` setting as HTTP. Socket event names, types, and validation schemas belong in `packages/protocol` so web and server stay in sync.
- The web PWA icons are generated from `apps/web/public/logo.svg` via `pnpm generate:pwa-assets`; do not hand-edit generated icons.
- Ignore build/derived artifacts (`dist/`, `dev-dist/`, `*.tsbuildinfo`, Python `__pycache__/`). They are gitignored.
