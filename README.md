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
│   ├── components/        # Shared UI components
│   ├── App.tsx            # App shell and starter screen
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
│   ├── config/env.ts      # Environment validation with Zod
│   ├── db/client.ts       # PostgreSQL pool + health ping
│   ├── http/health.ts     # /health and /ready routes
│   ├── realtime/socket.ts # Socket.IO connection and ping handlers
│   ├── app.ts             # Fastify app assembly
│   └── index.ts           # Startup and graceful shutdown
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

Optionally copy and adjust the server environment file:

```bash
cp apps/server/.env.example apps/server/.env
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

`apps/server/.env` is loaded automatically when the server starts from `apps/server` (as pnpm scripts do).

### HTTP endpoints

- `GET /health` — liveness. Returns service status, protocol version, timestamp, and uptime. Works even when PostgreSQL is down.
- `GET /ready` — readiness. Runs `SELECT 1` against PostgreSQL. Returns `200` when ready and `503` with `database: down` when PostgreSQL is unreachable.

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
pnpm generate:pwa-assets  # Regenerate web icons from public/logo.svg
```

## Web PWA setup

- `vite-plugin-pwa` generates the web app manifest and Workbox service worker at build time.
- The service worker precaches the built shell for offline use and updates automatically.
- Installable icons are generated with `@vite-pwa/assets-generator` from `apps/web/public/logo.svg`.
- The layout uses `100dvh`, safe-area insets, and touch-friendly sizing for phone play.

## Data import

The existing Football Manager data scripts live in `data-import/`. Compose exposes PostgreSQL on `127.0.0.1:5432` with database/user/password `cardgame` so the importer can target it with matching `PG*` environment variables.
