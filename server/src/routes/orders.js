import { Router } from 'express'
import { pool } from '../db.js'
import { sendError } from '../http.js'

const router = Router()

const NEXT_STATUS = {
  received: 'in_progress',
  in_progress: 'completed',
}

const orderSelectSql = `
  SELECT
    o.id,
    o.ordered_at AS "orderedAt",
    o.status,
    o.total_amount AS "totalAmount",
    COALESCE(
      (
        SELECT json_agg(
          json_build_object(
            'menuId', oi.menu_id,
            'menuName', oi.menu_name,
            'quantity', oi.quantity,
            'unitPrice', oi.unit_price,
            'amount', oi.amount,
            'options', COALESCE(
              (
                SELECT json_agg(
                  json_build_object(
                    'id', oio.option_id,
                    'name', oio.option_name,
                    'price', oio.option_price
                  )
                  ORDER BY oio.id
                )
                FROM order_item_options oio
                WHERE oio.order_item_id = oi.id
              ),
              '[]'::json
            )
          )
          ORDER BY oi.id
        )
        FROM order_items oi
        WHERE oi.order_id = o.id
      ),
      '[]'::json
    ) AS items
  FROM orders o
`

function mapOrder(row) {
  return {
    ...row,
    orderedAt: new Date(row.orderedAt).toISOString(),
  }
}

async function findOrders(db, orderId = null) {
  const params = []
  let sql = orderSelectSql

  if (orderId != null) {
    params.push(orderId)
    sql += ' WHERE o.id = $1'
  }

  sql += ' ORDER BY o.ordered_at DESC, o.id DESC'
  const result = await db.query(sql, params)
  return result.rows.map(mapOrder)
}

function parseOrderId(value) {
  const orderId = Number(value)
  return Number.isInteger(orderId) && orderId > 0 ? orderId : null
}

router.get('/', async (req, res) => {
  const orders = await findOrders(pool)
  res.json({ orders })
})

router.get('/:orderId', async (req, res) => {
  const orderId = parseOrderId(req.params.orderId)

  if (!orderId) {
    return sendError(res, 404, 'ORDER_NOT_FOUND', '주문을 찾을 수 없습니다.')
  }

  const orders = await findOrders(pool, orderId)

  if (orders.length === 0) {
    return sendError(res, 404, 'ORDER_NOT_FOUND', '주문을 찾을 수 없습니다.')
  }

  res.json(orders[0])
})

router.post('/', async (req, res) => {
  const items = req.body?.items

  if (!Array.isArray(items) || items.length === 0) {
    return sendError(res, 400, 'INVALID_REQUEST', '주문 항목이 없습니다.')
  }

  const lines = []

  for (const item of items) {
    const optionIds = item?.optionIds ?? []

    if (!Number.isInteger(item?.menuId) || !Number.isInteger(item?.quantity) || item.quantity < 1) {
      return sendError(res, 400, 'INVALID_REQUEST', '주문 항목이 올바르지 않습니다.')
    }

    if (!Array.isArray(optionIds) || optionIds.some((optionId) => !Number.isInteger(optionId))) {
      return sendError(res, 400, 'INVALID_REQUEST', '옵션 정보가 올바르지 않습니다.')
    }

    if (new Set(optionIds).size !== optionIds.length) {
      return sendError(res, 400, 'INVALID_REQUEST', '같은 옵션을 중복해서 선택할 수 없습니다.')
    }

    lines.push({
      menuId: item.menuId,
      optionIds,
      quantity: item.quantity,
    })
  }

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const menuIds = [...new Set(lines.map((line) => line.menuId))].sort((a, b) => a - b)
    const menuResult = await client.query(
      `SELECT id, name, price, stock
       FROM menus
       WHERE id = ANY($1::int[])
       ORDER BY id
       FOR UPDATE`,
      [menuIds],
    )

    if (menuResult.rowCount !== menuIds.length) {
      await client.query('ROLLBACK')
      return sendError(res, 404, 'MENU_NOT_FOUND', '메뉴를 찾을 수 없습니다.')
    }

    const menusById = new Map(menuResult.rows.map((row) => [row.id, row]))
    const optionIds = [...new Set(lines.flatMap((line) => line.optionIds))]
    const optionsById = new Map()

    if (optionIds.length > 0) {
      const optionResult = await client.query(
        `SELECT id, menu_id, name, price
         FROM options
         WHERE id = ANY($1::int[])`,
        [optionIds],
      )

      for (const option of optionResult.rows) {
        optionsById.set(option.id, option)
      }
    }

    const prepared = []

    for (const line of lines) {
      const selectedOptions = []

      for (const optionId of line.optionIds) {
        const option = optionsById.get(optionId)

        if (!option || option.menu_id !== line.menuId) {
          await client.query('ROLLBACK')
          return sendError(res, 400, 'INVALID_REQUEST', '메뉴에 연결되지 않은 옵션입니다.')
        }

        selectedOptions.push(option)
      }

      const menu = menusById.get(line.menuId)
      const unitPrice = menu.price + selectedOptions.reduce((sum, option) => sum + option.price, 0)

      prepared.push({
        menu,
        quantity: line.quantity,
        unitPrice,
        amount: unitPrice * line.quantity,
        options: selectedOptions,
      })
    }

    const requestedByMenu = new Map()

    for (const line of prepared) {
      requestedByMenu.set(line.menu.id, (requestedByMenu.get(line.menu.id) ?? 0) + line.quantity)
    }

    const shortages = []

    for (const [menuId, requested] of requestedByMenu) {
      const menu = menusById.get(menuId)

      if (requested > menu.stock) {
        shortages.push({
          menuId: menu.id,
          name: menu.name,
          stock: menu.stock,
          requested,
        })
      }
    }

    if (shortages.length > 0) {
      await client.query('ROLLBACK')
      return sendError(res, 409, 'INSUFFICIENT_STOCK', '재고가 부족합니다.', {
        menus: shortages,
      })
    }

    const totalAmount = prepared.reduce((sum, line) => sum + line.amount, 0)
    const orderResult = await client.query(
      `INSERT INTO orders (total_amount) VALUES ($1) RETURNING id`,
      [totalAmount],
    )
    const orderId = orderResult.rows[0].id

    for (const line of prepared) {
      const itemResult = await client.query(
        `INSERT INTO order_items
           (order_id, menu_id, menu_name, quantity, unit_price, amount)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [orderId, line.menu.id, line.menu.name, line.quantity, line.unitPrice, line.amount],
      )

      for (const option of line.options) {
        await client.query(
          `INSERT INTO order_item_options
             (order_item_id, option_id, option_name, option_price)
           VALUES ($1, $2, $3, $4)`,
          [itemResult.rows[0].id, option.id, option.name, option.price],
        )
      }
    }

    for (const [menuId, requested] of requestedByMenu) {
      await client.query(
        `UPDATE menus
         SET stock = stock - $1, updated_at = NOW()
         WHERE id = $2`,
        [requested, menuId],
      )
    }

    const orders = await findOrders(client, orderId)
    await client.query('COMMIT')
    res.status(201).json(orders[0])
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch {
      // The transaction may already have been rolled back.
    }

    throw error
  } finally {
    client.release()
  }
})

router.patch('/:orderId/status', async (req, res) => {
  const orderId = parseOrderId(req.params.orderId)
  const nextStatus = req.body?.status

  if (!orderId) {
    return sendError(res, 404, 'ORDER_NOT_FOUND', '주문을 찾을 수 없습니다.')
  }

  const currentOrders = await findOrders(pool, orderId)

  if (currentOrders.length === 0) {
    return sendError(res, 404, 'ORDER_NOT_FOUND', '주문을 찾을 수 없습니다.')
  }

  const currentStatus = currentOrders[0].status

  if (NEXT_STATUS[currentStatus] !== nextStatus) {
    return sendError(res, 409, 'INVALID_STATUS', '변경할 수 없는 주문 상태입니다.')
  }

  const updated = await pool.query(
    `UPDATE orders
     SET status = $1
     WHERE id = $2 AND status = $3`,
    [nextStatus, orderId, currentStatus],
  )

  if (updated.rowCount === 0) {
    return sendError(res, 409, 'INVALID_STATUS', '변경할 수 없는 주문 상태입니다.')
  }

  const orders = await findOrders(pool, orderId)
  res.json(orders[0])
})

export default router
