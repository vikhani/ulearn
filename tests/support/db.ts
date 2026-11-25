import { Client } from 'pg'

function connection() {
  return {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USERNAME ?? 'ulearn',
    password: process.env.DB_PASSWORD ?? 'ulearn',
    database: process.env.DB_NAME ?? 'ulearn',
  }
}

/**
 * Runs one parameterized statement against the application database and returns the affected row
 * count. Specs use it only to set up state the public API cannot express, such as backdating a
 * plan's schedule window.
 */
export async function queryDb(
  text: string,
  values: unknown[] = [],
): Promise<number> {
  const client = new Client(connection())
  await client.connect()
  try {
    const result = await client.query(text, values)
    return result.rowCount ?? 0
  } finally {
    await client.end()
  }
}
