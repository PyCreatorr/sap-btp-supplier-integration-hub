require('dotenv').config();

const express = require('express');
const db = require('./db');

const app = express();
const port = Number(process.env.PORT || 4101);

app.use(express.json({ limit: '100kb' }));

const supportedProducts = new Set(['MAT-100', 'MAT-300', 'MAT-500']);

function addDays(dateString, days) {
  const date = dateString ? new Date(`${dateString}T00:00:00Z`) : new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function validateOrder(body) {
  const errors = [];
  if (!body || typeof body !== 'object') errors.push('JSON body is required');
  if (!body?.orderNumber) errors.push('orderNumber is required');
  if (!body?.product) errors.push('product is required');
  if (!Number.isInteger(body?.amount) || body.amount <= 0) {
    errors.push('amount must be a positive integer');
  }
  return errors;
}

app.get('/health', async (_req, res) => {
  try {
    await db.ping();
    res.json({ status: 'UP', supplier: 'SUPPLIER_A', database: 'PostgreSQL' });
  } catch (error) {
    res.status(503).json({ status: 'DOWN', error: error.message });
  }
});

app.post('/api/orders', async (req, res) => {
  const errors = validateOrder(req.body);
  if (errors.length) {
    return res.status(400).json({ status: 'REJECTED', errors });
  }

  const { orderNumber, product, amount, requestedDeliveryDate } = req.body;

  if (!supportedProducts.has(product)) {
    return res.status(422).json({
      status: 'REJECTED',
      orderNumber,
      reason: 'PRODUCT_NOT_SUPPORTED',
      product,
    });
  }

  const confirmedDeliveryDate = addDays(requestedDeliveryDate, 1);

  try {
    const saved = await db.upsertOrder({
      orderNumber,
      product,
      amount,
      requestedDeliveryDate,
      confirmedDeliveryDate,
      status: 'ACCEPTED',
    });

    console.log(`Order ${saved.order_number} saved with status ${saved.status}`);

    return res.status(201).json({
      supplier: 'SUPPLIER_A',
      supplierOrderId: String(saved.id),
      orderNumber: saved.order_number,
      status: saved.status,
      confirmedDeliveryDate: saved.confirmed_delivery_date,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'ERROR', message: 'Supplier A database error' });
  }
});

app.get('/api/orders', async (_req, res) => {
  try {
    const orders = await db.listOrders();
    res.json({ supplier: 'SUPPLIER_A', orders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: 'ERROR', message: 'Supplier A database error' });
  }
});

app.get('/api/orders/:orderNumber', async (req, res) => {
  try {
    const order = await db.getOrder(req.params.orderNumber);
    if (!order) return res.status(404).json({ status: 'NOT_FOUND' });
    return res.json(order);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: 'ERROR', message: 'Supplier A database error' });
  }
});

app.listen(port, () => {
  console.log(`Supplier A listening on http://localhost:${port}`);
});
