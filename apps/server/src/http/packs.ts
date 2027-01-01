import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { Database } from '../db/client.js'
import { PackError, openPack } from '../db/packs.js'

const openPackSchema = z.object({
  packType: z.enum(['time', 'gameplay']),
})

export function registerPackRoutes (
  app: FastifyInstance,
  db: Database,
): void {
  app.post('/api/packs/open', async (request, reply) => {
    const parsed = openPackSchema.safeParse(request.body)

    if (!parsed.success) {
      return reply.code(400).send({
        error: 'INVALID_PACK_TYPE',
        message: 'packType must be "time" or "gameplay"',
      })
    }

    try {
      const result = await openPack(db, request.user.sub, parsed.data.packType)
      return result
    } catch (error) {
      if (error instanceof PackError) {
        return reply.code(error.code === 'NO_PACKS' ? 409 : 404).send({
          error: error.code,
          message: error.message,
        })
      }

      throw error
    }
  })
}
