import pg from 'pg'
import type { QueryResult, QueryResultRow } from 'pg'

const { Pool } = pg

export type Database = {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<QueryResult<T>>
  ping(): Promise<void>
  close(): Promise<void>
}

export type CreateDatabaseOptions = {
  connectionString: string
  maxConnections?: number
  onError?: (error: Error) => void
}

export function createDatabase({
  connectionString,
  maxConnections = 5,
  onError,
}: CreateDatabaseOptions): Database {
  const pool = new Pool({
    connectionString,
    max: maxConnections,
  })

  pool.on('error', (error) => {
    onError?.(error)
  })

  return {
    query: (text, values) => pool.query(text, values),
    ping: async () => {
      await pool.query('SELECT 1')
    },
    close: async () => {
      await pool.end()
    },
  }
}
