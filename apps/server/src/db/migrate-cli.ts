import { loadConfig } from '../config/env.js'
import { createDatabase } from './client.js'
import { runMigrations } from './migrate.js'

const config = loadConfig()
const db = createDatabase({
  connectionString: config.databaseUrl,
  maxConnections: 1,
})

try {
  const applied = await runMigrations(db)

  if (applied.length === 0) {
    console.log('Database is already up to date')
  } else {
    console.log(`Applied migrations: ${applied.join(', ')}`)
  }
} finally {
  await db.close()
}
