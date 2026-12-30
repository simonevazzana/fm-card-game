import Fastify, { type FastifyInstance } from 'fastify'
import cors from '@fastify/cors'
import type { AppConfig } from './config/env.js'
import { createDatabase, type Database } from './db/client.js'
import { registerHealthRoutes } from './http/health.js'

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

  return { app, db }
}
