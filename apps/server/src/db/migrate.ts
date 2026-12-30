import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Database } from './client.js'

const migrationsDir = fileURLToPath(new URL('../../migrations', import.meta.url))

export async function runMigrations(db: Database): Promise<string[]> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  const files = (await readdir(migrationsDir))
    .filter((file) => file.endsWith('.sql'))
    .sort()

  const appliedResult = await db.query<{ name: string }>(
    'SELECT name FROM schema_migrations',
  )
  const applied = new Set(appliedResult.rows.map((row) => row.name))
  const newlyApplied: string[] = []

  for (const file of files) {
    if (applied.has(file)) {
      continue
    }

    const sql = await readFile(join(migrationsDir, file), 'utf8')

    await db.query('BEGIN')

    try {
      await db.query(sql)
      await db.query(
        'INSERT INTO schema_migrations (name) VALUES ($1)',
        [file],
      )
      await db.query('COMMIT')
      newlyApplied.push(file)
    } catch (error) {
      await db.query('ROLLBACK')
      throw error
    }
  }

  return newlyApplied
}
