# Supplier Integration Hub

**End-to-End SAP BTP Integration · SAP Integration Suite · ABAP RAP · Fiori Elements**

One purchase order workflow connecting two supplier systems with different APIs and data formats.

Supplier Integration Hub is an end-to-end portfolio project in which a **SAP Fiori Elements** application manages purchase orders, an **ABAP RAP** backend provides the business object and OData V4 services, and **SAP Integration Suite** routes orders to external supplier interfaces. Confirmations return to the same RAP order, including its integration status, supplier order ID and confirmed delivery date.

The SAP BTP services and integration flows are real implementations. **Supplier A and Supplier B are simulated external systems built with Node.js**, making it possible to demonstrate two realistic integration patterns without access to production supplier APIs.

**[Watch the 2-minute overview](https://youtu.be/Q2mZsBsWCqA)** · **[Watch the full technical demo](https://youtu.be/cBAm5kTs7uA)** · **[Watch automated testing](https://youtu.be/fdPleQK2XoY)** · **[ABAP RAP source](https://github.com/PyCreatorr/sap-btp-supplier-integration-abap)**

![SAP Fiori Elements purchase order workflow — application demonstration](docs/media/fiori-purchase-orders.gif)

_SAP Fiori Elements — the purchase order workflow and supplier integration results._

## At a glance

| Layer                     | Implementation                                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **User interface**        | SAP Fiori Elements / SAPUI5 — List Report, Object Page and custom actions                                        |
| **Business backend**      | SAP BTP ABAP environment — managed RAP business object and OData V4                                              |
| **Integration**           | SAP Integration Suite — **Purchase Order to Supplier**, **Supplier B Processor** and a shared script collection  |
| **Synchronous supplier**  | Supplier A — REST-style JSON API with PostgreSQL                                                                 |
| **Asynchronous supplier** | Supplier B — JMS between the iFlows, followed by HTTP/XML communication with a legacy-style API backed by SQLite |
| **Testing**               | QUnit, OPA5, real RAP API integration tests, and Supplier A/B end-to-end dispatch tests                          |

## Video demonstrations

| Video                                                                     | What you will see                                                                                                   |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [**Project overview — Problem & Solution**](https://youtu.be/Q2mZsBsWCqA) | The business problem, the application, two supplier interfaces and order confirmations in approximately two minutes |
| [**Full technical demonstration**](https://youtu.be/cBAm5kTs7uA)          | Architecture, Fiori, RAP, iFlow routing, transformations, JMS, monitoring and error-handling scenarios              |
| [**Automated testing**](https://youtu.be/fdPleQK2XoY)                     | QUnit, OPA5, RAP CRUD and validation, and successful supplier end-to-end test scenarios                             |

> **Testing note:** The videos include results recorded during earlier successful executions. They are demonstration evidence, not a live CI status indicator for the current checkout. See [Testing](docs/TESTING.md) for the test scope and prerequisites.

## The integration challenge

Suppliers do not necessarily offer the same technical interface. One may accept a JSON request and return a confirmation immediately; another may require an XML payload and take longer to process the order. Without an integration layer, the purchasing application would have to deal with each supplier's format, status handling and error behavior separately.

**The solution:** Keep the purchase order in a single ABAP RAP business object, use SAP Integration Suite to adapt the request to each supplier, and update the original order with the result. The user manages both suppliers through one Fiori workflow.

## System architecture

![Supplier Integration Hub architecture — SAP Fiori, ABAP RAP, dispatch proxy, SAP Integration Suite, Supplier A and Supplier B via JMS](docs/architecture.png)

[Open the scalable architecture diagram](docs/architecture.svg) · [View editable Mermaid source](docs/architecture.mmd)

### Purchase order lifecycle

1. **Create:** Fiori uses the RAP OData V4 service to create and manage a purchase order. The RAP determination initializes `IntegrationStatus = NEW`; RAP validation requires a positive quantity.
2. **Dispatch:** The Fiori application sends selected order IDs to the **local Node.js dispatch proxy**, which forwards the authenticated request to Integration Suite.
3. **Route:** **iFlow 1 — Purchase Order to Supplier** retrieves the relevant RAP orders and routes each order based on its supplier.
4. **Process:** Supplier A receives JSON directly over HTTP. Supplier B orders are queued in JMS and handled by a separate integration flow that communicates with the supplier over HTTP/XML.
5. **Confirm:** Integration Suite normalizes the supplier response and PATCHes the RAP order. The Fiori application displays the resulting status and supplier confirmation details.

**Important distinction:** The local proxy is **not** an iFlow. It handles browser-to-Integration-Suite dispatch requests; regular Fiori CRUD operations communicate with RAP through the OData V4 service. JMS connects the two iFlows; Supplier B's external endpoint itself receives HTTP/XML requests.

## Integration Suite in action

![SAP Integration Suite - Artifacts](docs/media/iflow-artifacts.png)

### iFlow 1 — Purchase Order to Supplier

![SAP Integration Suite iFlow 1 — Purchase Order to Supplier](docs/media/purchase-order-to-supplier.gif)

_iFlow 1 reads purchase orders from RAP, selects the supplier-specific route and dispatches the order._

The first flow accepts the selected order IDs, retrieves matching orders from the RAP Web API and routes them by supplier:

- **Supplier A:** HTTP request with a JSON payload, followed by response normalization and RAP OData V4 update.
- **Supplier B:** Message placed in `SUPPLIER_B_QUEUE` for asynchronous processing by the second iFlow.

Example dispatch request sent by the local proxy:

```json
{
  "orderIds": ["450000001", "450000002"]
}
```

### iFlow 2 — Supplier B Processor

![SAP Integration Suite iFlow 2 — Supplier B Processor](docs/media/supplier-b-processor.png)

_iFlow 2 consumes JMS messages, maps JSON to XML, calls Supplier B and processes its response._

The processor consumes the queued order, converts it to Supplier B's XML contract, calls `POST /legacy/orders`, and routes the result. Successful responses and business rejections are normalized before the RAP order is updated. Retryable technical failures are handled separately from supplier business errors.

### Supplier B — asynchronous JMS processing

![Supplier B JMS queue and integration processing demonstration](docs/media/supplier-b-jms.gif)

_JMS decouples the initial dispatch request from Supplier B's processing. The second iFlow can consume the message and update RAP independently._

|                         | Supplier A                      | Supplier B                                            |
| ----------------------- | ------------------------------- | ----------------------------------------------------- |
| **External API**        | REST-style HTTP API             | Legacy-style HTTP API                                 |
| **Payload format**      | JSON                            | XML                                                   |
| **Integration pattern** | Direct HTTP processing          | Asynchronous JMS between iFlows; HTTP/XML to supplier |
| **API endpoint**        | `POST /api/orders`              | `POST /legacy/orders`                                 |
| **Supported materials** | `MAT-100`, `MAT-300`, `MAT-500` | `MAT-200`, `MAT-400`, `MAT-600`                       |
| **Mock persistence**    | PostgreSQL                      | SQLite                                                |

Both suppliers are locally developed **Node.js simulators**. The SAP Integration Suite runtime, JMS integration and RAP service are separate, real SAP components.

## Business validation and error handling

![Supplier business rejection scenario — unsupported material and integration status](docs/media/business-rejection.png)

_Business rejection demonstration: an unsupported material is handled differently from a temporary technical failure._

The solution distinguishes several types of outcomes:

| Scenario                             | Implemented handling                                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| **Invalid RAP quantity**             | RAP rejects a nonpositive quantity with HTTP `400` and error code `ZTP_ORDER/001`                            |
| **Unsupported supplier material**    | Supplier simulators return HTTP `422`; Supplier B uses the `ARTICLE_UNKNOWN` business error                  |
| **Successful supplier confirmation** | RAP is updated with `ACCEPTED`, supplier order ID and confirmed delivery date                                |
| **Temporary Supplier B failure**     | Technical failures are handled through the processor's error path and demonstrated with JMS retry/monitoring |

The automated Supplier A/B end-to-end scripts verify **successful** integration paths. The business rejection and retry cases are demonstrated in the [full technical video](https://youtu.be/cBAm5kTs7uA); they should not be mistaken for separately automated test suites.

## SAP ABAP RAP and Fiori features

The backend is maintained in a dedicated repository: **[sap-btp-supplier-integration-abap](https://github.com/PyCreatorr/sap-btp-supplier-integration-abap)**.

- **ABAP RAP:** Managed purchase-order business object, CDS interface/projection, OData V4 service bindings and CRUD operations.
- **Business rules:** Initial status determination and quantity validation.
- **Business actions:** Dispatch, Reset Demo and **Change Material**, including the annotation-driven action exposed in Fiori Elements.
- **Fiori application:** List Report and Object Page, purchase-order creation, selection/dispatch and refresh of supplier integration results.
- **JavaScript helpers:** CSRF-token retrieval and a Fetch-based creation implementation alongside the model-based implementation.

The submitted UI manifest registers **`onCreateOrder`**, the OData model-based creation handler. The alternate `onCreateOrderFetch` implementation remains in the source; both are preserved as supplied.

## Repository structure

```text
sap-btp-supplier-integration-hub/
├── README.md
├── supplier-ui/                   # SAP Fiori Elements / UI5, QUnit, OPA5, RAP API tests
├── supplier-proxy/                # Local Node.js dispatch proxy (server.js)
├── integration-suite/
│   ├── exports/                   # Original SAP importable package
│   └── artifacts/                 # Two iFlows and shared script collection
├── mock-suppliers/
│   ├── supplier-a/                # JSON API + PostgreSQL
│   └── supplier-b/                # XML API + SQLite
├── docs/
│   ├── architecture.png
│   ├── architecture.svg
│   ├── architecture.mmd
│   ├── media/
|   |   ├── fiori-purchase-orders.gif
│   │   ├── iflow-artifacts.png
│   │   ├── purchase-order-to-supplier.gif
│   │   ├── supplier-b-processor.png
│   │   ├── supplier-b-jms.gif
│   │   └── business-rejection.png
│   ├── CONFIGURATION.md
│   └── TESTING.md
└── CLEANUP_NOTES.md
```

Each Node.js component has its own `package.json`; the repository is **not** a root-level npm workspace. The ABAP backend intentionally lives in a [separate GitHub repository](https://github.com/PyCreatorr/sap-btp-supplier-integration-abap), rather than being duplicated here.

## Getting started

### Prerequisites

- **Node.js 24.x** and npm recommended. The supplied UI tooling also supports compatible Node.js 22 releases from 22.13 onward. Supplier B uses the built-in `node:sqlite` module.
- **Docker Compose** for Supplier A's PostgreSQL database.
- For a connected demonstration: an accessible **SAP BTP ABAP environment**, an **SAP Integration Suite** runtime with JMS, valid authorizations, and reachable supplier endpoints.

### 1. Run the Fiori application with local mock data

```bash
cd supplier-ui
npm ci
npm run start-mock
```

This starts the application against local metadata and mock purchase orders; it does **not** require the real RAP service or running iFlows. The UI5 framework resources still use the configured SAP UI5 host.

The browser test pages are available from the same local development server (normally port 8080):

- [QUnit runner](http://localhost:8080/test/unit/unitTests.qunit.html)
- [OPA5 runner](http://localhost:8080/test/integration/opaTests.qunit.html)

Use the actual port reported by the development server if it differs.

### 2. Run the connected integration

Configure each component using the corresponding `.env.example` and its setup guide. The connected workflow involves several independently running services:

| Step | Component                                                                | Setup guide                                                                                |
| ---- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| 1    | ABAP RAP backend and OData V4 bindings                                   | [ABAP backend repository](https://github.com/PyCreatorr/sap-btp-supplier-integration-abap) |
| 2    | Supplier A JSON API and PostgreSQL                                       | [Supplier A README](mock-suppliers/supplier-a/README.md)                                   |
| 3    | Supplier B XML API and SQLite                                            | [Supplier B README](mock-suppliers/supplier-b/README.md)                                   |
| 4    | Integration Suite iFlows, shared scripts, JMS and security configuration | [Integration Suite README](integration-suite/README.md)                                    |
| 5    | Local dispatch proxy                                                     | [Proxy README](supplier-proxy/README.md)                                                   |
| 6    | Connected Fiori application                                              | [UI README](supplier-ui/README.md)                                                         |

For cloud-to-local development, ensure Integration Suite can reach the supplier endpoints; `localhost` on your workstation is not accessible directly from the cloud runtime. The supplier folders include development tunnel notes.

Start each long-running component in its own terminal. For a successful demonstration, dispatch a `SUPPLIER_A` order with `MAT-100` or a `SUPPLIER_B` order with `MAT-200` and a positive quantity, then inspect the updated RAP order in Fiori.

### Configuration overview

| Location                         | Required settings                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| `supplier-ui/.env`               | `SAP_ODATA_SERVICE_ROOT`, `SAP_ACCESS_TOKEN`, `DISPATCH_URL` — used by live Node.js tests |
| `supplier-proxy/.env`            | `CPI_URL`, `CPI_CLIENT_ID`, `CPI_CLIENT_SECRET`                                           |
| `mock-suppliers/supplier-a/.env` | `PORT`, `DATABASE_URL`, `POSTGRES_PASSWORD`                                               |
| `mock-suppliers/supplier-b/`     | `PORT`, `DB_FILE` via process environment or explicit `node --env-file`                   |
| `integration-suite/`             | Externalized iFlow parameters and SAP tenant security material (not dotenv-loaded)        |

See [Configuration](docs/CONFIGURATION.md) for the precise endpoints and setup caveats. Do not commit real `.env` files, bearer tokens, service keys, database passwords or private credentials. Imported SAP artifacts may retain historical tenant or tunnel addresses, which need configuring for your own environment.

## Automated testing

The project tests the JavaScript helper layer, Fiori UI interactions and the real SAP integration boundary. See the [standalone testing demonstration](https://youtu.be/fdPleQK2XoY) and [testing guide](docs/TESTING.md) for exact assertions and limitations.

| Test command (run from `supplier-ui/`) | Scope                                                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm run unit-test`                    | **QUnit:** CSRF-token helper and purchase-order request construction with fake Fetch responses          |
| `npm run int-test`                     | **OPA5:** Fiori List Report, Object Page navigation and Create Order dialog interactions with mock data |
| `npm run test:rap`                     | **RAP API:** GET purchase orders through the real OData V4 service                                      |
| `npm run test:rap-create`              | **RAP CRUD:** POST → GET → PATCH → GET → DELETE → GET                                                   |
| `npm run test:rap-validate`            | **RAP validation:** Reject `Quantity = 0` with `ZTP_ORDER/001`                                          |
| `npm run test:rap-supplier-a`          | **E2E:** RAP → proxy → iFlow 1 → Supplier A → RAP update                                                |
| `npm run test:rap-supplier-b`          | **E2E:** RAP → proxy → iFlow 1 → JMS → iFlow 2 → Supplier B → RAP update                                |

Run the browser suites using the UI5 development server. The real RAP and supplier end-to-end tests require live SAP credentials, deployed iFlows, the dispatch proxy and supplier services. These are **API-level end-to-end tests**, not isolated unit tests of individual iFlow steps.

The CRUD and supplier tests attempt RAP test-order cleanup; supplier-side local test records can remain in their simulators' databases.

## Scope and limitations

This repository documents a **portfolio proof of concept**, not a production procurement integration. It uses **real SAP BTP services** with **simulated Node.js supplier APIs**. The shared iFlow script collection and original SAP package are supplied for review and import, subject to your tenant configuration and authorizations. No credentials are distributed.

The local UI mock preview is intentionally independent of the Integration Suite runtime. Recorded test successes demonstrate previously executed scenarios; they do not guarantee that SAP trials, endpoints and externalized settings are currently operational.

Cleanup and packaging decisions are described in [CLEANUP_NOTES.md](CLEANUP_NOTES.md).

## Author and links

- **Portfolio:** [devekma.vercel.app](https://devekma.vercel.app/)
- **GitHub:** [github.com/PyCreatorr](https://github.com/PyCreatorr)
- **ABAP RAP backend:** [sap-btp-supplier-integration-abap](https://github.com/PyCreatorr/sap-btp-supplier-integration-abap)
- **Full demonstration:** [SAP BTP Supplier Integration Hub — ABAP RAP, Fiori & Integration Suite](https://youtu.be/cBAm5kTs7uA)
- **Project overview:** [SAP Supplier Integration Hub in 2 Minutes — Problem & Solution](https://youtu.be/Q2mZsBsWCqA)
- **Automated testing:** [SAP Automated Testing — QUnit, OPA5, RAP API & JMS Integration](https://youtu.be/fdPleQK2XoY)
