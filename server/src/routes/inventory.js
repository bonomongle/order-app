import { Router } from 'express'
import { pool } from '../db.js'
import { sendError } from '../http.js'

const router = Router()

router.get('/', async (req, res) => {
  const result = await pool.query(
    `SELECT id AS "menuId", name AS "menuName", stock
     FROM menus
     ORDER BY id`,
  )

  res.json({ inventory: result.rows })
})

router.patch('/:menuId', async (req, res) => {
  const menuId = Number(req.params.menuId)
  const stock = req.body?.stock

  if (!Number.isInteger(menuId)) {
    return sendError(res, 404, 'MENU_NOT_FOUND', '메뉴를 찾을 수 없습니다.')
  }

  if (!Number.isInteger(stock) || stock < 0) {
    return sendError(res, 400, 'INVALID_REQUEST', '재고 수량은 0 이상의 정수여야 합니다.')
  }

  const result = await pool.query(
    `UPDATE menus
     SET stock = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id AS "menuId", name AS "menuName", stock`,
    [stock, menuId],
  )

  if (result.rowCount === 0) {
    return sendError(res, 404, 'MENU_NOT_FOUND', '메뉴를 찾을 수 없습니다.')
  }

  res.json(result.rows[0])
})

export default router
