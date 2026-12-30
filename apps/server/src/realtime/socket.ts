import { randomUUID } from 'node:crypto'
import type { Server as HttpServer } from 'node:http'
import { Server } from 'socket.io'
import type { AuthUser } from '../auth/session.js'
import {
  PROTOCOL_VERSION,
  SOCKET_EVENTS,
  clientPingSchema,
  type ClientToServerEvents,
  type InterServerEvents,
  type ServerToClientEvents,
  type SocketData,
} from '@fm-card-game/protocol'

export type AttachSocketServerOptions = {
  corsOrigin: true | string[]
  verifyAuth: (cookieHeader: string | undefined) => AuthUser | null
}

export function attachSocketServer(
  httpServer: HttpServer,
  { corsOrigin, verifyAuth }: AttachSocketServerOptions,
) {
  const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(httpServer, {
    serveClient: false,
    cors: {
      origin: corsOrigin,
      credentials: true,
    },
  })

  io.use((socket, next) => {
    const auth = verifyAuth(socket.handshake.headers.cookie)

    if (!auth) {
      next(new Error('unauthorized'))
      return
    }

    socket.data.googleSub = auth.googleSub
    next()
  })

  io.on('connection', (socket) => {
    const connectionId = randomUUID()
    socket.data.connectionId = connectionId

    socket.emit(SOCKET_EVENTS.server.welcome, {
      connectionId,
      serverTime: new Date().toISOString(),
      protocolVersion: PROTOCOL_VERSION,
    })

    socket.on(SOCKET_EVENTS.client.ping, (payload, acknowledge) => {
      const parsed = clientPingSchema.safeParse(payload)

      if (!parsed.success) {
        socket.emit(SOCKET_EVENTS.server.error, {
          code: 'INVALID_PAYLOAD',
          message: 'client:ping received an invalid payload',
        })
        return
      }

      const response = {
        sentAt: parsed.data.sentAt,
        serverTime: new Date().toISOString(),
      }

      socket.emit(SOCKET_EVENTS.server.pong, response)
      acknowledge?.(response)
    })
  })

  return io
}
