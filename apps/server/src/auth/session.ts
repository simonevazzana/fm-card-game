import type { FastifyInstance, FastifyReply } from 'fastify'
import type { AppConfig } from '../config/env.js'

export const AUTH_COOKIE_NAME = 'fm_token'
export const OAUTH_STATE_COOKIE_NAME = 'fm_oauth_state'
export const OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60

export type JwtPayload = {
  sub: string
  email: string
  name: string
}

export type AuthUser = {
  googleSub: string
  email: string
  name: string
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload
    user: JwtPayload
  }
}

function cookieBase(config: AppConfig) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: config.nodeEnv === 'production',
    path: '/',
  }
}

export function setAuthCookie(
  reply: FastifyReply,
  config: AppConfig,
  token: string,
): void {
  reply.setCookie(AUTH_COOKIE_NAME, token, {
    ...cookieBase(config),
    maxAge: config.jwtTtlDays * 24 * 60 * 60,
  })
}

export function clearAuthCookie(
  reply: FastifyReply,
  config: AppConfig,
): void {
  reply.clearCookie(AUTH_COOKIE_NAME, cookieBase(config))
}

export function setOAuthStateCookie(
  reply: FastifyReply,
  config: AppConfig,
  state: string,
): void {
  reply.setCookie(OAUTH_STATE_COOKIE_NAME, state, {
    ...cookieBase(config),
    path: '/auth/google',
    maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
    signed: true,
  })
}

export function clearOAuthStateCookie(
  reply: FastifyReply,
  config: AppConfig,
): void {
  reply.clearCookie(OAUTH_STATE_COOKIE_NAME, {
    ...cookieBase(config),
    path: '/auth/google',
  })
}

export function readAuthFromCookieHeader(
  cookieHeader: string | undefined,
  app: Pick<FastifyInstance, 'parseCookie' | 'jwt'>,
): AuthUser | null {
  if (!cookieHeader) {
    return null
  }

  const token = app.parseCookie(cookieHeader)[AUTH_COOKIE_NAME]

  if (!token) {
    return null
  }

  try {
    const payload = app.jwt.verify<JwtPayload>(token)

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.name !== 'string'
    ) {
      return null
    }

    return {
      googleSub: payload.sub,
      email: payload.email,
      name: payload.name,
    }
  } catch {
    return null
  }
}
