import { z } from 'zod'

export const PROTOCOL_VERSION = 1 as const

export const SOCKET_EVENTS = {
  client: {
    ping: 'client:ping',
  },
  server: {
    welcome: 'server:welcome',
    pong: 'server:pong',
    error: 'server:error',
  },
} as const

export const clientPingSchema = z.object({
  sentAt: z.number().int().nonnegative(),
})

export type ClientPing = z.infer<typeof clientPingSchema>

export const serverWelcomeSchema = z.object({
  connectionId: z.string().min(1),
  serverTime: z.iso.datetime(),
  protocolVersion: z.literal(PROTOCOL_VERSION),
})

export type ServerWelcome = z.infer<typeof serverWelcomeSchema>

export const serverPongSchema = z.object({
  sentAt: z.number().int().nonnegative(),
  serverTime: z.iso.datetime(),
})

export type ServerPong = z.infer<typeof serverPongSchema>

export const serverErrorSchema = z.object({
  code: z.enum(['INVALID_PAYLOAD', 'INTERNAL_ERROR']),
  message: z.string().min(1),
})

export type ServerError = z.infer<typeof serverErrorSchema>

export type ClientToServerEvents = {
  [SOCKET_EVENTS.client.ping]: (
    payload: ClientPing,
    acknowledge?: (response: ServerPong) => void,
  ) => void
}

export type ServerToClientEvents = {
  [SOCKET_EVENTS.server.welcome]: (payload: ServerWelcome) => void
  [SOCKET_EVENTS.server.pong]: (payload: ServerPong) => void
  [SOCKET_EVENTS.server.error]: (payload: ServerError) => void
}

export type InterServerEvents = Record<string, never>

export type SocketData = {
  connectionId: string
  googleSub?: string
}
