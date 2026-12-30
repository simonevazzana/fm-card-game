import type { FastifyInstance } from 'fastify'
import { PROTOCOL_VERSION } from '@fm-card-game/protocol'
import type { Database } from '../db/client.js'

export function registerHealthRoutes(app: FastifyInstance, db: Database): void {
  app.get('/health', async () => ({
    status: 'ok',
    service: 'fm-card-game-server',
    protocolVersion: PROTOCOL_VERSION,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
  }))

  app.get('/ready', async (_request, reply) => {
    try {
      await db.ping()

      return {
        status: 'ready',
        checks: {
          database: 'up',
        },
      }
    } catch (error) {
      app.log.warn({ err: error }, 'Readiness check failed: PostgreSQL is unavailable')

      return reply.code(503).send({
        status: 'not_ready',
        checks: {
          database: 'down',
        },
      })
    }
  })
}
