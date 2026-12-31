import pg from 'pg'
import type { PoolClient, QueryResult, QueryResultRow } from 'pg'

const { Pool } = pg

export type Queryable = {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<QueryResult<T>>
}

export type Database = Queryable & {
  ping(): Promise<void>
  close(): Promise<void>
  transaction<T>(callback: (tx: Queryable) => Promise<T>): Promise<T>
}

export type CreateDatabaseOptions = {
  connectionString: string
  maxConnections?: number
  onError?: (error: Error) => void
}

function asQueryable(client: PoolClient): Queryable {
  return {
    query: (text, values) => client.query(text, values),
  }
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
    transaction: async (callback) => {
      const client = await pool.connect()

      try {
        await client.query('BEGIN')
        const result = await callback(asQueryable(client))
        await client.query('COMMIT')
        return result
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined)
        throw error
      } finally {
        client.release()
      }
    },
  }
}
