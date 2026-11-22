const http = require('node:http');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const port = Number(process.env.PORT || 4102);
const dbPath = process.env.DB_FILE || path.join(__dirname, '..', 'data', 'supplier-b.sqlite');
const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT NOT NULL UNIQUE,
    article TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    status TEXT NOT NULL,
    requested_delivery_date TEXT,
    confirmed_delivery_date TEXT NOT NULL,
    received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);



function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function element(xml, tag) {
  const match = xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i'));
  return match ? match[1].trim() : '';
}

function addDays(dateString, days) {
  const date = dateString ? new Date(`${dateString}T00:00:00Z`) : new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function sendXml(res, statusCode, xml) {
  res.writeHead(statusCode, { 'Content-Type': 'application/xml; charset=utf-8' });
  res.end(xml);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 100_000) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function upsertOrder(order) {
  const existing = db.prepare('SELECT id FROM orders WHERE order_number = ?').get(order.orderNumber);

  if (existing) {
    db.prepare(`
      UPDATE orders
      SET article = ?, quantity = ?, status = ?, requested_delivery_date = ?, confirmed_delivery_date = ?
      WHERE order_number = ?
    `).run(
      order.article,
      order.quantity,
      order.status,
      order.requestedDeliveryDate || null,
      order.confirmedDeliveryDate,
      order.orderNumber,
    );
    return existing.id;
  }

  const result = db.prepare(`
    INSERT INTO orders (
      order_number, article, quantity, status, requested_delivery_date, confirmed_delivery_date
    ) VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    order.orderNumber,
    order.article,
    order.quantity,
    order.status,
    order.requestedDeliveryDate || null,
    order.confirmedDeliveryDate,
  );

  return Number(result.lastInsertRowid);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    return sendXml(
      res,
      200,
      '<?xml version="1.0" encoding="UTF-8"?><Health><Status>UP</Status><Supplier>SUPPLIER_B</Supplier><Database>SQLite</Database></Health>',
    );
  }

  if (req.method === 'GET' && req.url === '/legacy/orders') {
    const rows = db.prepare('SELECT * FROM orders ORDER BY received_at DESC').all();
    const items = rows.map(row => `
      <Order>
        <Id>${escapeXml(row.id)}</Id>
        <Number>${escapeXml(row.order_number)}</Number>
        <Article>${escapeXml(row.article)}</Article>
        <Quantity>${escapeXml(row.quantity)}</Quantity>
        <Status>${escapeXml(row.status)}</Status>
        <ConfirmedDeliveryDate>${escapeXml(row.confirmed_delivery_date)}</ConfirmedDeliveryDate>
      </Order>`).join('');

    return sendXml(res, 200, `<?xml version="1.0" encoding="UTF-8"?><Orders>${items}</Orders>`);
  }

  if (req.method === 'POST' && req.url === '/legacy/orders') {
    try {
      const xml = await readBody(req);
      const orderNumber = element(xml, 'Number');
      const article = element(xml, 'Article');
      const quantity = Number(element(xml, 'Quantity'));
      const requestedDeliveryDate = element(xml, 'RequestedDeliveryDate');

      if (!orderNumber || !article || !Number.isInteger(quantity) || quantity <= 0) {
        return sendXml(
          res,
          400,
          '<?xml version="1.0" encoding="UTF-8"?><OrderResponse><Status>REJECTED</Status><Reason>INVALID_MESSAGE</Reason></OrderResponse>',
        );
      }

      const supportedArticles = new Set(['MAT-200', 'MAT-400', 'MAT-600']);

      if (!supportedArticles.has(article)) {
        console.log(`Order ${orderNumber} rejected: ARTICLE_UNKNOWN`);

        const responseXml = `
          <?xml version="1.0" encoding="UTF-8"?>
          <OrderResponse>
            <Status>REJECTED</Status>
            <OrderNumber>${escapeXml(orderNumber)}</OrderNumber>
            <Reason>ARTICLE_UNKNOWN</Reason>
          </OrderResponse>
        `.trim();

        return sendXml(res, 422, responseXml);
      }

      const confirmedDeliveryDate = addDays(requestedDeliveryDate, 3);
      const supplierOrderId = upsertOrder({
        orderNumber,
        article,
        quantity,
        requestedDeliveryDate,
        confirmedDeliveryDate,
        status: 'ACCEPTED',
      });

      console.log(`Order ${supplierOrderId} saved with status ${'ACCEPTED'}`);

      return sendXml(
        res,
        201,
        `<?xml version="1.0" encoding="UTF-8"?>
          <OrderResponse>
            <Supplier>SUPPLIER_B</Supplier>
            <SupplierOrderId>${escapeXml(supplierOrderId)}</SupplierOrderId>
            <OrderNumber>${escapeXml(orderNumber)}</OrderNumber>
            <Status>ACCEPTED</Status>
            <ConfirmedDeliveryDate>${escapeXml(confirmedDeliveryDate)}</ConfirmedDeliveryDate>
          </OrderResponse>`,
      );
    } catch (error) {
      console.error(error);
      return sendXml(
        res,
        500,
        '<?xml version="1.0" encoding="UTF-8"?><OrderResponse><Status>ERROR</Status><Reason>LEGACY_SYSTEM_ERROR</Reason></OrderResponse>',
      );
    }
  }

  sendXml(res, 404, '<?xml version="1.0" encoding="UTF-8"?><Error>NOT_FOUND</Error>');
});

server.listen(port, () => {
  console.log(`Supplier B listening on http://localhost:${port}`);
});
