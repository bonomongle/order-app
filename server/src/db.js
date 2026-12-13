import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const serverRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

dotenv.config({ path: path.join(serverRoot, '.env') })

const { Pool } = pg

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL is not set')
}

export const pool = new Pool({ connectionString })

export async function checkDatabaseConnection() {
  const result = await pool.query('SELECT 1 AS ok')
  return result.rows[0]?.ok === 1
}
