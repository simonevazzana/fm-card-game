import { fileURLToPath } from 'node:url'
import Fastify, { type FastifyInstance } from 'fastify'
import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import fastifyStatic from '@fastify/static'
import type { AppConfig } from './config/env.js'
import { createDatabase, type Database } from './db/client.js'
import { AUTH_COOKIE_NAME } from './auth/session.js'
import { registerAuthGuard, registerAuthRoutes } from './http/auth.js'
import { registerHealthRoutes } from './http/health.js'
import { registerPackRoutes } from './http/packs.js'
import { registerUserRoutes } from './http/users.js'

export type BuiltApp = {
  app: FastifyInstance
  db: Database
}

export async function buildApp(
  config: AppConfig,
  providedDb?: Database,
): Promise<BuiltApp> {
  const app = Fastify({
    logger:
      config.nodeEnv === 'test'
        ? false
        : {
            level: config.logLevel,
          },
  })

  await app.register(cors, {
    origin: config.corsOrigin,
    credentials: true,
  })

  await app.register(cookie, {
    secret: config.jwtSecret,
  })

  await app.register(jwt, {
    secret: config.jwtSecret,
    cookie: {
      cookieName: AUTH_COOKIE_NAME,
      signed: false,
    },
  })

  registerAuthGuard(app)

  await app.register(fastifyStatic, {
    root: fileURLToPath(new URL('../../../data-import/images', import.meta.url)),
    prefix: '/card-images/',
    decorateReply: false,
  })

  const db =
    providedDb ??
    createDatabase({
      connectionString: config.databaseUrl,
      maxConnections: config.databasePoolSize,
      onError: (error) => {
        app.log.error({ err: error }, 'PostgreSQL pool error')
      },
    })

  if (!providedDb) {
    app.addHook('onClose', async () => {
      await db.close()
    })
  }

  registerHealthRoutes(app, db)
  registerAuthRoutes(app, config, db)
  registerUserRoutes(app, db)
  registerPackRoutes(app, db)

  return { app, db }
}
