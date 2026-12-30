import { buildApp } from './app.js'
import { readAuthFromCookieHeader } from './auth/session.js'
import { loadConfig } from './config/env.js'
import { attachSocketServer } from './realtime/socket.js'

const config = loadConfig()
const { app } = await buildApp(config)
const io = attachSocketServer(app.server, {
  corsOrigin: config.corsOrigin,
  verifyAuth: (cookieHeader) => readAuthFromCookieHeader(cookieHeader, app),
})

let shuttingDown = false

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (shuttingDown) {
    return
  }

  shuttingDown = true
  app.log.info({ signal }, 'Shutting down')

  try {
    await io.close()
    await app.close()
  } catch (error) {
    app.log.error({ err: error }, 'Error while shutting down')
    process.exitCode = 1
  }
}

process.once('SIGINT', () => {
  void shutdown('SIGINT')
})

process.once('SIGTERM', () => {
  void shutdown('SIGTERM')
})

try {
  await app.listen({ host: config.host, port: config.port })
  app.log.info({ path: '/socket.io' }, 'Socket.IO is listening')
} catch (error) {
  app.log.error({ err: error }, 'Failed to start server')
  await io.close().catch(() => undefined)
  await app.close().catch(() => undefined)
  process.exit(1)
}
