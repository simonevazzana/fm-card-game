import { randomBytes, timingSafeEqual } from 'node:crypto'
import type { FastifyInstance, FastifyReply } from 'fastify'
import { z } from 'zod'
import type { AppConfig } from '../config/env.js'
import type { Database } from '../db/client.js'
import { findUserByGoogleSub } from '../db/users.js'
import {
  OAUTH_STATE_COOKIE_NAME,
  clearOAuthStateCookie,
  clearAuthCookie,
  setAuthCookie,
  setOAuthStateCookie,
  type JwtPayload,
} from '../auth/session.js'

export const PUBLIC_PATHS = new Set([
  '/health',
  '/ready',
  '/auth/google',
  '/auth/google/callback',
  '/auth/logout',
])

const googleCallbackQuerySchema = z.object({
  code: z.string().min(1).optional(),
  state: z.string().min(1).optional(),
  error: z.string().optional(),
})

const googleTokenResponseSchema = z.object({
  access_token: z.string().min(1),
})

const googleProfileSchema = z.object({
  sub: z.string().min(1),
  email: z.string().email(),
  email_verified: z.boolean().optional(),
  name: z.string().optional(),
})

type GoogleProfile = {
  sub: string
  email: string
  name: string
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)

  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  )
}

function isAuthConfigured(config: AppConfig): boolean {
  return config.googleClientId.length > 0 && config.googleClientSecret.length > 0
}

async function fetchGoogleProfile(
  code: string,
  config: AppConfig,
): Promise<GoogleProfile> {
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      code,
      client_id: config.googleClientId,
      client_secret: config.googleClientSecret,
      redirect_uri: config.googleRedirectUri,
      grant_type: 'authorization_code',
    }),
  })

  if (!tokenResponse.ok) {
    throw new Error(
      `Google token exchange failed with status ${tokenResponse.status}`,
    )
  }

  const tokenPayload = googleTokenResponseSchema.safeParse(
    await tokenResponse.json(),
  )

  if (!tokenPayload.success) {
    throw new Error('Google token response did not include an access token')
  }

  const profileResponse = await fetch(
    'https://openidconnect.googleapis.com/v1/userinfo',
    {
      headers: {
        Authorization: `Bearer ${tokenPayload.data.access_token}`,
      },
    },
  )

  if (!profileResponse.ok) {
    throw new Error(
      `Google userinfo request failed with status ${profileResponse.status}`,
    )
  }

  const profilePayload = googleProfileSchema.safeParse(
    await profileResponse.json(),
  )

  if (!profilePayload.success || profilePayload.data.email_verified === false) {
    throw new Error('Google profile is missing a verified email address')
  }

  return {
    sub: profilePayload.data.sub,
    email: profilePayload.data.email,
    name: profilePayload.data.name ?? '',
  }
}

function webAppUrl(config: AppConfig): string {
  return new URL('/', config.publicWebUrl).toString()
}

function authErrorUrl(config: AppConfig): string {
  const url = new URL('/', config.publicWebUrl)
  url.searchParams.set('auth', 'error')
  return url.toString()
}

function redirectWithAuthError(
  reply: FastifyReply,
  config: AppConfig,
): FastifyReply {
  return reply.redirect(authErrorUrl(config))
}

export function registerAuthGuard(app: FastifyInstance): void {
  app.addHook('onRequest', async (request, reply) => {
    if (request.method === 'OPTIONS') {
      return
    }

    const path = request.url.split('?')[0] ?? request.url

    if (PUBLIC_PATHS.has(path)) {
      return
    }

    try {
      await request.jwtVerify()
    } catch {
      return reply.code(401).send({
        error: 'UNAUTHORIZED',
        message: 'A valid Google login token is required',
      })
    }
  })
}

export function registerAuthRoutes(
  app: FastifyInstance,
  config: AppConfig,
  db: Database,
): void {
  app.get('/auth/google', async (_request, reply) => {
    if (!isAuthConfigured(config)) {
      return reply.code(503).send({
        error: 'GOOGLE_OAUTH_NOT_CONFIGURED',
        message: 'Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the server',
      })
    }

    const state = randomBytes(32).toString('base64url')
    setOAuthStateCookie(reply, config, state)

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
    authUrl.searchParams.set('client_id', config.googleClientId)
    authUrl.searchParams.set('redirect_uri', config.googleRedirectUri)
    authUrl.searchParams.set('response_type', 'code')
    authUrl.searchParams.set('scope', 'openid email profile')
    authUrl.searchParams.set('state', state)
    authUrl.searchParams.set('prompt', 'select_account')

    return reply.redirect(authUrl.toString())
  })

  app.get('/auth/google/callback', async (request, reply) => {
    const stateCookie = request.cookies[OAUTH_STATE_COOKIE_NAME]
    clearOAuthStateCookie(reply, config)

    if (!isAuthConfigured(config)) {
      return redirectWithAuthError(reply, config)
    }

    const query = googleCallbackQuerySchema.safeParse(request.query)

    if (
      !query.success ||
      query.data.error ||
      !query.data.code ||
      !query.data.state ||
      !stateCookie
    ) {
      return redirectWithAuthError(reply, config)
    }

    const unsignedState = request.unsignCookie(stateCookie)

    if (
      !unsignedState.valid ||
      !safeEqual(unsignedState.value, query.data.state)
    ) {
      return redirectWithAuthError(reply, config)
    }

    let profile: GoogleProfile

    try {
      profile = await fetchGoogleProfile(query.data.code, config)
    } catch (error) {
      request.log.warn({ err: error }, 'Google OAuth callback failed')
      return redirectWithAuthError(reply, config)
    }

    const payload: JwtPayload = {
      sub: profile.sub,
      email: profile.email,
      name: profile.name,
    }
    const token = app.jwt.sign(payload, {
      expiresIn: config.jwtTtlDays * 24 * 60 * 60,
    })
    setAuthCookie(reply, config, token)

    return reply.redirect(webAppUrl(config))
  })

  app.get('/auth/me', async (request) => {
    const { sub, email, name } = request.user
    const user = await findUserByGoogleSub(db, sub)

    return {
      google: {
        email,
        name,
      },
      user,
    }
  })

  app.post('/auth/logout', async (_request, reply) => {
    clearAuthCookie(reply, config)
    return reply.code(204).send()
  })
}
