# Supplier B — XML API with SQLite

Supplier B is a **simulated external supplier system built with Node.js**. It represents a partner with a different HTTP contract: XML requests and responses, backed by a local SQLite database.

In the project architecture, **Supplier B Processor** reads a JMS message, maps the order to this XML contract, calls the supplier, and writes the normalized result back to RAP. JMS connects the integration flows; the supplier endpoint itself uses HTTP request/response.

[Project architecture and videos](../../README.md) · [Request mapping](integration-suite/MAPPING.md)

## Behavior

| Property | Implementation |
| --- | --- |
| Default address | `http://localhost:4102` |
| Persistence | Built-in `node:sqlite`, file `data/supplier-b.sqlite` |
| Supported articles | `MAT-200`, `MAT-400`, `MAT-600` |
| Quantity rule | Positive integer |
| Accepted order | HTTP 201, XML status `ACCEPTED`, supplier order ID |
| Confirmation date | Requested delivery date plus three days |
| Unknown article | HTTP 422, reason `ARTICLE_UNKNOWN` |
| Repeated order number | Updates the existing supplier record |

The “legacy” label describes the deliberately different partner contract in this demonstration. XML alone does not determine whether an interface is RESTful or old.

## Setup

Use Node.js **22.13 or later in the 22.x line, or Node.js 24**, so the included `node:sqlite` implementation can be used by the existing start command.

From `mock-suppliers/supplier-b/`:

```bash
npm start
```

The server entrypoint uses Node.js built-in modules and creates the SQLite schema automatically. Keep the tracked `data/.gitkeep` directory in place. The generated database is excluded from the repository copy and ignored by Git.

The original `package.json` and lockfile still contain additional packages used during development. They were preserved; the API entrypoint does not require them to start. Run `npm ci` if you need those installed project dependencies.

### Optional environment configuration

The preserved source reads process environment variables but **does not load `.env` automatically**. To use the new template:

```bash
cp .env.example .env
node --env-file=.env src/server.js
```

In PowerShell, use `Copy-Item .env.example .env` for the copy step.

| Variable | Meaning |
| --- | --- |
| `PORT` | API listener port; default `4102` |
| `DB_FILE` | SQLite file path; template uses `./data/supplier-b.sqlite` |

Run the command from this component directory when using the template's relative path. A custom database path must have an existing parent directory. Running `npm start` alone uses already-exported variables or the built-in defaults.

Check readiness:

```bash
curl http://localhost:4102/health
```

The XML response identifies `SUPPLIER_B`, SQLite, and status `UP`.

## Request and response

```http
POST /legacy/orders
Content-Type: application/xml
```

```xml
<Order>
  <Number>450000002</Number>
  <Article>MAT-200</Article>
  <Quantity>50</Quantity>
  <RequestedDeliveryDate>2026-11-22</RequestedDeliveryDate>
</Order>
```

An accepted response includes:

```xml
<OrderResponse>
  <Supplier>SUPPLIER_B</Supplier>
  <SupplierOrderId>1</SupplierOrderId>
  <OrderNumber>450000002</OrderNumber>
  <Status>ACCEPTED</Status>
  <ConfirmedDeliveryDate>2026-11-25</ConfirmedDeliveryDate>
</OrderResponse>
```

The supplier order ID in this example is illustrative; the actual value comes from SQLite.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Report service availability |
| POST | `/legacy/orders` | Validate and persist an XML order |
| GET | `/legacy/orders` | List stored orders as XML |

Invalid required fields or quantity return HTTP 400 with `INVALID_MESSAGE`. Unknown routes return HTTP 404. The simulator uses a deliberately small XML extraction implementation for the demonstrated contract.

## Connecting Integration Suite

Configure the Supplier B HTTP receiver in **Supplier B Processor** to call `<SUPPLIER_B_BASE_URL>/legacy/orders` with `application/xml`. Use a reachable deployed endpoint or follow [TUNNEL_SETUP.md](TUNNEL_SETUP.md) for a temporary development tunnel.

The cloud runtime cannot access your workstation's `localhost` directly. Its receiver address belongs to Integration Suite configuration and is not a setting in this simulator's `.env`.

## Tests and data lifecycle

```bash
npm run check
```

This validates `src/server.js` syntax. It does not run an API test. The project-level [`rap-supplier-b.test.mjs`](../../supplier-ui/tests/rap-supplier-b.test.mjs) exercises the full dispatch path when RAP, Integration Suite, the proxy, and this simulator are available.

The end-to-end test removes its temporary **RAP** order. It does not delete the corresponding SQLite supplier record. SQLite data persists between server starts.

The original `scripts/sqlite-orders-delete.js` manual maintenance utility is preserved but is not part of setup, the API runtime, or the automated test sequence.

See [CLEANUP_NOTES.md](CLEANUP_NOTES.md) for the configuration and documentation changes.
