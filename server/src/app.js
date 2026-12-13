import cors from 'cors'
import express from 'express'
import { pool } from './db.js'
import inventoryRouter from './routes/inventory.js'
import menusRouter from './routes/menus.js'
import ordersRouter from './routes/orders.js'

const app = express()

app.use(cors())
app.use(express.json())

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ ok: true })
  } catch {
    res.status(503).json({ ok: false })
  }
})

app.use('/api/menus', menusRouter)
app.use('/api/orders', ordersRouter)
app.use('/api/admin/inventory', inventoryRouter)

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }

  if (error instanceof SyntaxError && error.status === 400) {
    res.status(400).json({
      error: 'INVALID_REQUEST',
      message: '요청 본문을 확인할 수 없습니다.',
    })
    return
  }

  console.error(error)
  res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: '서버 오류가 발생했습니다.',
  })
})

export default app
