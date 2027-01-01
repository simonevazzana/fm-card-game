import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { Database } from '../db/client.js'
import { findCollectionCards, findUserCards, grantStarterCards } from '../db/user-cards.js'
import { createUser, findUserByGoogleSub } from '../db/users.js'

const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username must be at most 20 characters')
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'Username can only contain letters, numbers, and underscores',
    ),
})

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505'
  )
}

export function registerUserRoutes(
  app: FastifyInstance,
  db: Database,
): void {
  app.post('/api/users', async (request, reply) => {
    const { sub } = request.user
    const parsed = createUserSchema.safeParse(request.body)

    if (!parsed.success) {
      return reply.code(400).send({
        error: 'INVALID_USERNAME',
        message:
          parsed.error.issues[0]?.message ??
          'Username must be 3-20 letters, numbers, or underscores',
      })
    }

    const existingUser = await findUserByGoogleSub(db, sub)

    if (existingUser) {
      return reply.code(409).send({
        error: 'USER_ALREADY_EXISTS',
        message: 'This account already has a username',
      })
    }

    try {
      const user = await db.transaction(async (tx) => {
        const created = await createUser(tx, sub, parsed.data.username)
        await grantStarterCards(tx, created.id)
        return created
      })

      return reply.code(201).send({ user })
    } catch (error) {
      if (isUniqueViolation(error)) {
        return reply.code(409).send({
          error: 'USERNAME_TAKEN',
          message: 'That username is already taken',
        })
      }

      throw error
    }
  })

  app.get('/api/users/me/cards', async (request, reply) => {
    const user = await findUserByGoogleSub(db, request.user.sub)

    if (!user) {
      return reply.code(404).send({
        error: 'USER_NOT_FOUND',
        message: 'Create a username before loading your collection',
      })
    }

    const cards = await findUserCards(db, user.id)

    return { cards }
  })

  app.get('/api/users/me/collection', async (request, reply) => {
    const user = await findUserByGoogleSub(db, request.user.sub)

    if (!user) {
      return reply.code(404).send({
        error: 'USER_NOT_FOUND',
        message: 'Create a username before loading your collection',
      })
    }

    const cards = await findCollectionCards(db, user.id)

    return { cards }
  })
}
