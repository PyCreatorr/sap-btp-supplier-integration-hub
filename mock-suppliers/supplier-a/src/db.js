const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function ping() {
  await pool.query('SELECT 1');
}

async function upsertOrder(order) {
  const sql = `
    INSERT INTO orders (
      order_number,
      product,
      amount,
      status,
      requested_delivery_date,
      confirmed_delivery_date
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (order_number)
    DO UPDATE SET
      product = EXCLUDED.product,
      amount = EXCLUDED.amount,
      status = EXCLUDED.status,
      requested_delivery_date = EXCLUDED.requested_delivery_date,
      confirmed_delivery_date = EXCLUDED.confirmed_delivery_date
    RETURNING *
  `;

  const values = [
    order.orderNumber,
    order.product,
    order.amount,
    order.status,
    order.requestedDeliveryDate || null,
    order.confirmedDeliveryDate,
  ];

  const result = await pool.query(sql, values);
  return result.rows[0];
}

async function listOrders() {
  const result = await pool.query('SELECT * FROM orders ORDER BY received_at DESC');
  return result.rows;
}

async function getOrder(orderNumber) {
  const result = await pool.query(
    'SELECT * FROM orders WHERE order_number = $1',
    [orderNumber],
  );
  return result.rows[0] || null;
}

module.exports = {
  ping,
  upsertOrder,
  listOrders,
  getOrder,
};
