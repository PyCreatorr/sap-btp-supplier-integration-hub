# Configuration guide

Each component keeps its own configuration. The repository root is an organizational folder; it does not start a shared process or load a global `.env` file.

[Project overview](../README.md) · [Testing](TESTING.md) · [Integration Suite configuration](../integration-suite/README.md)

## Where configuration is read

| Component | Configuration source | How it is loaded |
| --- | --- | --- |
| Fiori UI with mock data | `supplier-ui/ui5-mock.yaml`, local metadata and mock JSON | `npm run start-mock` |
| Fiori UI with RAP | `supplier-ui/ui5.yaml`, `webapp/manifest.json` | `npm start`; the existing Fiori development proxy handles the `/sap` path |
| Node.js RAP tests | `supplier-ui/.env` | Each `test:rap*` script starts Node with `--env-file=.env` |
| Dispatch proxy | `supplier-proxy/.env` | `server.js` calls `dotenv.config()` |
| Supplier A API | `mock-suppliers/supplier-a/.env` | `src/server.js` loads `dotenv`; `src/db.js` reads `DATABASE_URL` |
| Supplier A PostgreSQL | Supplier A `.env` and `docker-compose.yml` | Docker Compose reads `POSTGRES_PASSWORD` |
| Supplier B API | Exported process variables, or its local `.env` when explicitly requested | `node --env-file=.env src/server.js`; ordinary `npm start` does not load dotenv |
| Integration Suite | Externalized parameters and tenant security material | Configured in Cloud Integration; its `.env.example` is a reference checklist only |

Copy the relevant `.env.example` to `.env` **inside the component directory**, then supply the local values. In PowerShell, use `Copy-Item .env.example .env`. These files are excluded by Git; the templates contain no real credentials.

## Local endpoints

| Component | Default address | Notes |
| --- | --- | --- |
| Fiori development server | `http://localhost:8080` | Use the port printed by Fiori tooling if another server already occupies this port. |
| Dispatch proxy | `http://127.0.0.1:3001/api/dispatch` | Port and loopback binding are fixed in the original `server.js`. |
| Supplier A | `http://localhost:4101/api/orders` | HTTP JSON API; `PORT` can override the listener. |
| Supplier B | `http://localhost:4102/legacy/orders` | HTTP XML API; `PORT` can override the listener. |
| Supplier A PostgreSQL | `localhost:5433` | Compose maps host `5433` to container `5432`. |

Integration Suite uses reachable supplier endpoints, such as the development tunnels described in the supplier READMEs. A cloud iFlow cannot call the workstation's `localhost` directly.

## Fiori UI and RAP service roots

The UI and the Node.js API tests use different service bindings from the same ABAP project.

| Consumer | Service binding / path |
| --- | --- |
| Fiori UI | `/sap/opu/odata4/sap/zui_tp_supplier_o4/srvd/sap/zapi_tp_supplier/0001/` |
| API tests and Integration Suite | `/sap/opu/odata4/sap/zapi_tp_supplier_o4/srvd_a2x/sap/zapi_tp_supplier/0001/` |

The Fiori service path is declared in [`manifest.json`](../supplier-ui/webapp/manifest.json). Its custom actions also use that UI service root. In connected mode, [`ui5.yaml`](../supplier-ui/ui5.yaml) proxies `/sap` to the configured ABAP host. The supplied host is the original environment setting; configure the backend host for your own system.

[`ui5-mock.yaml`](../supplier-ui/ui5-mock.yaml) serves the configured UI service path from `webapp/localService/mainService/metadata.xml` and `mockdata/`. It has no active SAP backend proxy. The frontend still loads SAPUI5 resources through its configured UI5 resource proxy.

The historical `ui5-local.yaml` was preserved. It combines an older backend target, a local UI5 framework configuration, and generated mock-data settings. Use `start-mock` for the documented mock-data workflow and `start` for the connected workflow.

### Node.js test environment

In `supplier-ui/.env`:

```dotenv
SAP_ODATA_SERVICE_ROOT=
SAP_ACCESS_TOKEN=
DISPATCH_URL=http://127.0.0.1:3001/api/dispatch
```

- `SAP_ODATA_SERVICE_ROOT` is the **full HTTPS Web API service root**, ending in `/0001/`. Do not append `PurchaseOrders`; the tests do that themselves.
- `SAP_ACCESS_TOKEN` is the access-token value. The code adds the `Bearer ` prefix.
- `DISPATCH_URL` is the proxy's full dispatch URL. The supplier tests use the loopback address above if the variable is absent.

These variables configure the Node.js tests. They do not replace the Fiori application's manifest or UI5 proxy settings.

## Dispatch proxy

In `supplier-proxy/.env`:

```dotenv
CPI_URL=
CPI_CLIENT_ID=
CPI_CLIENT_SECRET=
```

`CPI_URL` is the Integration Suite **runtime base URL**, without a trailing slash or an `/http/...` suffix. The existing proxy constructs:

```text
<CPI_URL>/http/purchase-orders/dispatch
```

The proxy forwards the selected `orderIds` using HTTP Basic authentication built from `CPI_CLIENT_ID` and `CPI_CLIENT_SECRET`. It does not request an OAuth bearer token itself. Configure the tenant's runtime access to match this existing implementation.

Start the proxy from its own directory with `npm start`. Its entrypoint is `server.js`; the API listener is `127.0.0.1:3001`. There is no configurable proxy `PORT` variable in the preserved source.

## Supplier simulator configuration

### Supplier A

The [Supplier A template](../mock-suppliers/supplier-a/.env.example) contains `PORT`, `POSTGRES_PASSWORD`, and `DATABASE_URL`. The included PostgreSQL setup uses database/user `supplier_a` and host port `5433`:

```text
postgresql://supplier_a:<URL_ENCODED_PASSWORD>@localhost:5433/supplier_a
```

Use the same chosen password in the Compose variable and connection string. Start PostgreSQL with `docker compose up -d`, then start the API with `npm start`. Existing Docker volumes retain their database data and credentials; changing the template does not reset an initialized database.

### Supplier B

The [Supplier B template](../mock-suppliers/supplier-b/.env.example) contains `PORT` and `DB_FILE`. Its default persistence is SQLite, not a separate database server:

```dotenv
PORT=4102
DB_FILE=./data/supplier-b.sqlite
```

To apply that file, run from `mock-suppliers/supplier-b/`:

```bash
node --env-file=.env src/server.js
```

The original `npm start` command uses process variables or built-in defaults. Keep the `data/` directory present; a custom database path requires an existing parent directory.

## Integration Suite parameter map

The [Integration Suite README](../integration-suite/README.md#runtime-configuration) describes import and deployment of the original two iFlows and shared script collection.

| Artifact | Setting | Configuration |
| --- | --- | --- |
| Purchase Order to Supplier | `ABAP_RAP_API_URL` | Full RAP Web API root **with a trailing slash** |
| Purchase Order to Supplier | `SUPPLIER_A_API` receiver Address | Full reachable Supplier A `/api/orders` URL |
| Purchase Order to Supplier | `SUPPLIER_B_QUEUE` | Producer JMS queue name |
| Supplier B Processor | `ABAP_RAP_API_URL` | Full RAP Web API root **without a trailing slash** |
| Supplier B Processor | `SupplierB_API_URL` | Full reachable Supplier B `/legacy/orders` URL |
| Supplier B Processor | `SupplierB_JMS_QUEUE` | Same queue as the producer |
| Both flows | `ABAP_TRIAL_USER_OAUTH` | Referenced OAuth2 Password Credentials security-material alias |

The different RAP trailing-slash conventions come from the original receiver URL expressions and were preserved.

The first flow's active Supplier A parameter is named after a historical URL. Its additional `SupplierA_API_URL` entry is not the active receiver reference. Use the receiver's Address configuration and the exact mapping in [`parameters.propdef`](../integration-suite/artifacts/purchase-order-to-supplier/src/main/resources/parameters.propdef). The second flow also retains an unused apostrophe-prefixed `'ABAP_RAP_API_URL` parameter. No parameter was silently renamed during packaging.

The local proxy's runtime credentials and Integration Suite's RAP credential alias serve **different connections**. Supply their credentials in their respective configuration locations.
