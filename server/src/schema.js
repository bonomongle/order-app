import { pool } from './db.js'

const schemaSql = `
CREATE TABLE IF NOT EXISTS menus (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  description TEXT         NOT NULL,
  price       INTEGER      NOT NULL CHECK (price >= 0),
  image       TEXT,
  stock       INTEGER      NOT NULL DEFAULT 0 CHECK (stock >= 0),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS options (
  id       SERIAL PRIMARY KEY,
  menu_id  INTEGER      NOT NULL REFERENCES menus(id),
  name     VARCHAR(100) NOT NULL,
  price    INTEGER      NOT NULL CHECK (price >= 0)
);

CREATE TABLE IF NOT EXISTS orders (
  id           SERIAL PRIMARY KEY,
  ordered_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status       VARCHAR(20) NOT NULL DEFAULT 'received'
                 CHECK (status IN ('received', 'in_progress', 'completed')),
  total_amount INTEGER     NOT NULL CHECK (total_amount >= 0)
);

CREATE TABLE IF NOT EXISTS order_items (
  id         SERIAL PRIMARY KEY,
  order_id   INTEGER      NOT NULL REFERENCES orders(id),
  menu_id    INTEGER      NOT NULL REFERENCES menus(id),
  menu_name  VARCHAR(100) NOT NULL,
  quantity   INTEGER      NOT NULL CHECK (quantity >= 1),
  unit_price INTEGER      NOT NULL CHECK (unit_price >= 0),
  amount     INTEGER      NOT NULL CHECK (amount >= 0)
);

CREATE TABLE IF NOT EXISTS order_item_options (
  id            SERIAL PRIMARY KEY,
  order_item_id INTEGER      NOT NULL REFERENCES order_items(id),
  option_id     INTEGER      REFERENCES options(id),
  option_name   VARCHAR(100) NOT NULL,
  option_price  INTEGER      NOT NULL CHECK (option_price >= 0)
);

CREATE INDEX IF NOT EXISTS orders_ordered_at_idx ON orders (ordered_at DESC);
`

const seedMenus = [
  {
    name: '아메리카노(ICE)',
    description: '시원하고 깔끔한 아이스 아메리카노',
    price: 4000,
    image: '/images/menus/americano-ice.jpg',
    stock: 10,
  },
  {
    name: '아메리카노(HOT)',
    description: '진한 에스프레소의 깊은 풍미',
    price: 4000,
    image: '/images/menus/americano-hot.jpg',
    stock: 10,
  },
  {
    name: '카페라떼',
    description: '부드러운 우유와 에스프레소의 조화',
    price: 5000,
    image: '/images/menus/cafe-latte.jpg',
    stock: 10,
  },
]

export async function ensureSchema() {
  await pool.query(schemaSql)

  const countResult = await pool.query('SELECT COUNT(*)::int AS count FROM menus')

  if (countResult.rows[0].count > 0) {
    return
  }

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    for (const menu of seedMenus) {
      const inserted = await client.query(
        `INSERT INTO menus (name, description, price, image, stock)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [menu.name, menu.description, menu.price, menu.image, menu.stock],
      )
      const menuId = inserted.rows[0].id

      await client.query(
        `INSERT INTO options (menu_id, name, price)
         VALUES ($1, '샷 추가', 500), ($1, '시럽 추가', 0)`,
        [menuId],
      )
    }

    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
