import app from './app.js'
import { checkDatabaseConnection } from './db.js'
import { ensureSchema } from './schema.js'

const port = Number(process.env.PORT) || 3000

try {
  await checkDatabaseConnection()
  await ensureSchema()
  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`)
  })
} catch (error) {
  console.error('Database connection failed')
  console.error(error.message)
  process.exit(1)
}
