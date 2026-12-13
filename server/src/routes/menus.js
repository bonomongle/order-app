import { Router } from 'express'
import { pool } from '../db.js'

const router = Router()

router.get('/', async (req, res) => {
  const result = await pool.query(
    `SELECT
       m.id,
       m.name,
       m.description,
       m.price,
       m.image,
       COALESCE(
         json_agg(
           json_build_object('id', o.id, 'name', o.name, 'price', o.price)
           ORDER BY o.id
         ) FILTER (WHERE o.id IS NOT NULL),
         '[]'::json
       ) AS options
     FROM menus m
     LEFT JOIN options o ON o.menu_id = m.id
     GROUP BY m.id
     ORDER BY m.id`,
  )

  res.json({ menus: result.rows })
})

export default router
