import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'

const LOG_LEVELS = [
  'fatal',
  'error',
  'warn',
  'info',
  'debug',
  'trace',
  'silent',
] as const

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://127.0.0.1:5173'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://cardgame:cardgame@127.0.0.1:5432/cardgame'),
  DATABASE_POOL_SIZE: z.coerce.number().int().min(1).max(50).default(5),
})

export type LogLevel = (typeof LOG_LEVELS)[number]

export type AppConfig = {
  nodeEnv: 'development' | 'test' | 'production'
  host: string
  port: number
  logLevel: LogLevel
  corsOrigin: true | string[]
  databaseUrl: string
  databasePoolSize: number
}

function loadProcessEnv(): NodeJS.ProcessEnv {
  const envFile = resolve(process.cwd(), '.env')

  if (existsSync(envFile)) {
    process.loadEnvFile(envFile)
  }

  return process.env
}

export function loadConfig(env: NodeJS.ProcessEnv = loadProcessEnv()): AppConfig {
  const parsed = envSchema.safeParse(env)

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n')

    throw new Error(`Invalid environment configuration:\n${details}`)
  }

  const origins = parsed.data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  if (origins.length === 0) {
    throw new Error('CORS_ORIGINS must include at least one origin or *')
  }

  return {
    nodeEnv: parsed.data.NODE_ENV,
    host: parsed.data.HOST,
    port: parsed.data.PORT,
    logLevel: parsed.data.LOG_LEVEL,
    corsOrigin: origins.includes('*') ? true : origins,
    databaseUrl: parsed.data.DATABASE_URL,
    databasePoolSize: parsed.data.DATABASE_POOL_SIZE,
  }
}
