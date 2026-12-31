# FM Card Game

Stats-based card game, with players coming from my favourite saves on Football Manager.

## Repository layout

```text
fm-card-game/
├── apps/
│   ├── web/               # React + Vite PWA
│   └── server/            # Fastify + Socket.IO API
├── packages/
│   ├── game-engine/       # Shared pure rules and game helpers
│   └── protocol/          # Shared Socket.IO event types and Zod schemas
├── infra/
│   └── docker-compose.yml # PostgreSQL for local development
└── data-import/           # Football Manager data extraction scripts
```

### Web (`apps/web`)

```text
apps/web/
├── public/                # Logo source, generated PWA icons, favicon
├── src/
│   ├── auth/              # Session cookie signing and Google OAuth helpers
│   ├── components/        # Shared UI components
│   ├── db/                # PostgreSQL client, users repo, migrations
│   ├── http/              # Health, auth, and user routes
│   ├── App.tsx            # App shell, Google login, and username onboarding
│   ├── App.css
│   ├── index.css          # Design tokens and global styles
│   └── main.tsx
├── pwa-assets.config.ts   # Icon generation preset
├── vite.config.ts         # Vite + PWA manifest / service worker
└── index.html
```

### Server (`apps/server`)

```text
apps/server/
├── src/
│   ├── auth/session.ts    # Signed Google session cookie helpers
│   ├── config/env.ts      # Environment validation with Zod
│   ├── db/client.ts       # PostgreSQL pool + health ping
│   ├── db/users.ts        # users table queries
│   ├── db/migrate.ts      # SQL migration runner
│   ├── http/auth.ts       # Auth guard + /auth/* routes
│   ├── http/health.ts     # /health and /ready routes
│   ├── http/users.ts      # /api/users route
│   ├── realtime/socket.ts # Socket.IO connection and ping handlers
│   ├── app.ts             # Fastify app assembly
│   └── index.ts           # Startup and graceful shutdown
├── migrations/            # SQL schema migrations
├── .env.example
├── eslint.config.js
├── tsconfig.json
└── package.json
```

### Shared packages

- `packages/protocol` exports `SOCKET_EVENTS`, `PROTOCOL_VERSION`, event payload types, and Zod schemas. Both server and future web client should import the event names/types from here.
- `packages/game-engine` is for pure, deterministic game logic shared by both sides. It currently exports `GAME_ENGINE_VERSION` and a Fisher-Yates `shuffle` helper that accepts an injected random function.

## Prerequisites

- Node.js 22+
- pnpm 12+ (`npm install -g pnpm`)
- PostgreSQL 18+ (or Docker for the provided Compose file)

## Getting started

```bash
pnpm install
```

Start PostgreSQL:

```bash
docker compose -f infra/docker-compose.yml up -d db
```

If you prefer a native PostgreSQL install, create a `cardgame` database/user and point `DATABASE_URL` at it. The default connection settings match the Compose file.

Copy the server environment file and fill in your Google OAuth credentials:

```bash
cp apps/server/.env.example apps/server/.env
```

Create a **Web application** OAuth client in Google Cloud Console and add `http://localhost:3000/auth/google/callback` as an authorized redirect URI. Put the client ID and secret into `apps/server/.env`, and set a long random `JWT_SECRET` (`openssl rand -base64 48`).

Apply database migrations:

```bash
pnpm db:migrate
```

Start the web app and API together:

```bash
pnpm dev
```

- Web: `http://localhost:5173` (also available on your LAN via the Vite Network URL)
- API: `http://localhost:3000`
- Socket.IO: `http://localhost:3000/socket.io`

Run either side alone with `pnpm dev:web` or `pnpm dev:server`. Root scripts build the shared packages before starting the server so workspace imports resolve to the latest `dist`.

## Backend

### Environment

See `apps/server/.env.example`:

| Variable | Default | Notes |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `HOST` | `0.0.0.0` | Bind address |
| `PORT` | `3000` | HTTP and Socket.IO port |
| `LOG_LEVEL` | `info` | Pino/Fastify log level |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated browser origins; `*` allows all (local testing only) |
| `DATABASE_URL` | `postgresql://cardgame:cardgame@127.0.0.1:5432/cardgame` | PostgreSQL connection string |
| `DATABASE_POOL_SIZE` | `5` | Max PostgreSQL pool connections |
| `JWT_SECRET` | dev-only default | Secret used to sign JWT auth tokens and OAuth state cookies; set a long random value in production |
| `JWT_TTL_DAYS` | `30` | JWT lifetime in days |
| `PUBLIC_WEB_URL` | `http://localhost:5173` | Web app origin to redirect to after login |
| `GOOGLE_CLIENT_ID` | empty | Google OAuth 2.0 web client ID |
| `GOOGLE_CLIENT_SECRET` | empty | Google OAuth 2.0 web client secret |
| `GOOGLE_REDIRECT_URI` | `http://localhost:3000/auth/google/callback` | Must match an authorized redirect URI in Google Cloud Console |

`apps/server/.env` is loaded automatically when the server starts from `apps/server` (as pnpm scripts do).

### Authentication

Login uses Google OAuth 2.0 with a signed JWT stored in an `HttpOnly`, `SameSite=Lax` cookie (`fm_token`). On successful Google login the JWT is issued with the Google profile and the web app asks the player to choose a username, which is stored in the PostgreSQL `users` table via `POST /api/users`. New users start with `time_packs = 2` and `bronze_shards = 10`; all other counters start at `0`.

All backend routes except the public health and auth entrypoints require a valid JWT cookie and return `401` otherwise. Socket.IO handshakes validate the same JWT cookie. The Vite dev server proxies `/api` and `/auth` to `http://localhost:3000`.

- `GET /auth/google` — starts Google OAuth (redirects to Google).
- `GET /auth/google/callback` — exchanges the Google code, sets the JWT cookie, redirects to the web app.
- `GET /auth/me` — requires JWT cookie. Returns `{ google, user }`, where `user` is `null` until a username is created.
- `POST /auth/logout` — clears the JWT cookie.
- `POST /api/users` — requires JWT cookie. Body `{ "username": "..." }` (3-20 letters, numbers, underscores), creates the player row, returns `201` with `{ user }`.
- `GET /health` — liveness. Returns service status, protocol version, timestamp, and uptime. Works even when PostgreSQL is down.
- `GET /ready` — readiness. Runs `SELECT 1` against PostgreSQL. Returns `200` when ready and `503` with `database: down` when PostgreSQL is unreachable.

### Database

`apps/server/migrations/001_create_users.sql` creates the `users` table (`id` identity primary key, `google_sub` unique, `username` unique case-insensitively, `time_packs`, `gameplay_packs`, `bronze_shards`, `silver_shards`, `gold_shards`, `diamond_shards`, `special_shards`, `last_time_pack_claim`, `create_time`). `last_time_pack_claim` and `create_time` default to the account creation timestamp. Run `pnpm db:migrate` after starting PostgreSQL or after adding migrations.

### Socket.IO protocol

Connection events are defined in `packages/protocol/src/socket.ts`:

- On connection, the server emits `server:welcome` with `{ connectionId, serverTime, protocolVersion }`.
- Client emits `client:ping` with `{ sentAt: number }` (validated with Zod). The server replies with `server:pong` `{ sentAt, serverTime }` and also invokes the optional acknowledgement callback.
- Invalid payloads receive `server:error` with `{ code: 'INVALID_PAYLOAD', message }`.

`packages/protocol` intentionally has no Socket.IO dependency, so the same event maps and schemas can be used by the React client later.

### Scripts

```bash
pnpm build          # Build all packages and apps
pnpm lint           # Lint all packages and apps
pnpm typecheck      # Type-check all packages and apps
pnpm start:server   # Run the built server from apps/server/dist
pnpm db:migrate     # Apply PostgreSQL migrations
pnpm generate:pwa-assets  # Regenerate web icons from public/logo.svg
```

## Web PWA setup

- `vite-plugin-pwa` generates the web app manifest and Workbox service worker at build time.
- The service worker precaches the built shell for offline use and updates automatically.
- Installable icons are generated with `@vite-pwa/assets-generator` from `apps/web/public/logo.svg`.
- The layout uses `100dvh`, safe-area insets, and touch-friendly sizing for phone play.

## Data import

The existing Football Manager data scripts live in `data-import/`. Compose exposes PostgreSQL on `127.0.0.1:5432` with database/user/password `cardgame` so the importer can target it with matching `PG*` environment variables.
