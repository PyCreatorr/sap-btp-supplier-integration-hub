# Supplier A — JSON API with PostgreSQL

Supplier A is a **simulated external supplier system built with Node.js**. It accepts purchase orders through an HTTP JSON API and stores them in PostgreSQL. SAP Integration Suite maps RAP order fields to this supplier's request contract and maps the confirmation back to RAP.

[Project architecture and videos](../../README.md) · [Request mapping](integration-suite/MAPPING.md)

## Behavior

| Property | Implementation |
| --- | --- |
| Default address | `http://localhost:4101` |
| Persistence | PostgreSQL; unique `order_number` |
| Supported products | `MAT-100`, `MAT-300`, `MAT-500` |
| Quantity rule | `amount` must be a positive integer |
| Accepted order | HTTP 201, status `ACCEPTED`, supplier order ID |
| Confirmation date | Requested delivery date plus one day |
| Unknown product | HTTP 422, reason `PRODUCT_NOT_SUPPORTED` |
| Repeated order number | Updates the stored order through an upsert |

The simulator is a portfolio dependency, not a real supplier connection. Its date offset and supported materials are intentionally deterministic.

## Setup

Requirements: Node.js **22.13 or later in the 22.x line, or Node.js 24**, and Docker with Compose for the included PostgreSQL configuration.

From `mock-suppliers/supplier-a/`:

```bash
npm ci
cp .env.example .env
```

In PowerShell, use `Copy-Item .env.example .env` instead of `cp`. Fill in:

| Variable | Meaning |
| --- | --- |
| `PORT` | API port; the source defaults to `4101` |
| `POSTGRES_PASSWORD` | Password supplied to the PostgreSQL container by Compose |
| `DATABASE_URL` | PostgreSQL connection string read by `src/db.js` |

For the included Compose configuration, the connection string has this shape:

```text
postgresql://supplier_a:<URL_ENCODED_PASSWORD>@localhost:5433/supplier_a
```

Use the **same password** in `POSTGRES_PASSWORD` and the connection string. Encode characters with special meaning in a URL in the connection-string password. The `.env.example` values for these two settings are deliberately blank.

```bash
docker compose up -d
npm start
```

Compose reads `.env` automatically and requires `POSTGRES_PASSWORD`; there is no embedded fallback password. The application loads `.env` through `dotenv`. PostgreSQL uses the `postgres:17-alpine` image, host port `5433`, database/user `supplier_a`, and the named volume `supplier_a_data`. `db/init.sql` creates the orders table when a new PostgreSQL data volume is initialized.

If you reuse an existing database volume, its existing password and data remain in place. Editing `.env` does not reset that database's credentials.

Check readiness:

```bash
curl http://localhost:4101/health
```

A healthy response identifies `SUPPLIER_A`, PostgreSQL, and status `UP`. The endpoint returns HTTP 503 if its database check fails.

## Request and response

```http
POST /api/orders
Content-Type: application/json
```

```json
{
  "orderNumber": "450000001",
  "product": "MAT-100",
  "amount": 25,
  "requestedDeliveryDate": "2026-11-22"
}
```

An accepted response includes:

```json
{
  "supplier": "SUPPLIER_A",
  "supplierOrderId": "1",
  "orderNumber": "450000001",
  "status": "ACCEPTED",
  "confirmedDeliveryDate": "2026-11-23"
}
```

These values are illustrative; the supplier order ID comes from the database. The actual serialized date representation follows the PostgreSQL driver and the stored date.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | API and database readiness |
| POST | `/api/orders` | Validate and persist an order |
| GET | `/api/orders` | List stored orders |
| GET | `/api/orders/:orderNumber` | Retrieve one order; HTTP 404 if absent |

## Connecting Integration Suite

The cloud integration flow needs a reachable supplier address. It cannot access your workstation's `localhost` directly. Use an appropriate deployed endpoint or the development tunnel described in [TUNNEL_SETUP.md](TUNNEL_SETUP.md).

The **Purchase Order to Supplier** flow calls `<SUPPLIER_A_BASE_URL>/api/orders` with JSON. The receiver URL is configured in Integration Suite, not in this simulator's `.env` file.

## Tests and data lifecycle

```bash
npm run check
```

This checks syntax in `src/server.js` and `src/db.js`; it does not test the API or PostgreSQL behavior. The project-level [`rap-supplier-a.test.mjs`](../../supplier-ui/tests/rap-supplier-a.test.mjs) covers the complete dispatch path when the SAP services, proxy, and simulator are available.

The end-to-end test removes its temporary **RAP** order. Supplier A records remain in PostgreSQL unless separately removed. The named volume persists when the application stops.

Runtime JavaScript, SQL, packages, lockfile, and sample request files were preserved. The Compose password was externalized as a configuration change. See [CLEANUP_NOTES.md](CLEANUP_NOTES.md).
