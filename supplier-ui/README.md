# Supplier Integration Hub — Fiori UI

SAP Fiori Elements List Report and Object Page application for purchase orders in the Supplier Integration Hub. The default OData V4 model connects to the RAP UI service; custom actions support order creation, editing, dispatch, and demo operations.

[Project architecture and videos](../README.md) · [Test scope and commands](../docs/TESTING.md) · [ABAP backend](https://github.com/PyCreatorr/sap-btp-supplier-integration-abap)

## Start with local mock data

Use Node.js **24**, or **22.13 or later in the 22.x line**, and run these commands inside `supplier-ui/`:

```bash
npm ci
npm run start-mock
```

The application opens in the Fiori launchpad sandbox. The default development-server port is `8080`; use the actual port printed in the terminal if it differs.

`ui5-mock.yaml` serves the main OData service from:

- `webapp/localService/mainService/metadata.xml`
- `webapp/localService/mainService/mockdata/PurchaseOrders.json` — **seven fixtures**

The List Report and Object Page can use this local service without a RAP connection. SAPUI5 framework resources still load from `https://ui5.sap.com`, so this configuration is not fully offline. Mocked changes do not update a real RAP database.

The separate **Dispatch Selected** custom action still calls the local proxy when invoked. Mocking the OData service does not replace that proxy or the Integration Suite dispatch path.

## Connect to RAP

```bash
npm start
```

This command uses `ui5.yaml`. Configure its `/sap` backend proxy host and the corresponding Fiori tools authentication for your ABAP environment. The supplied configuration retains the original demonstration host; it is not a portable credential or a guaranteed available tenant.

The UI service path in `webapp/manifest.json` is:

```text
/sap/opu/odata4/sap/zui_tp_supplier_o4/srvd/sap/zapi_tp_supplier/0001/
```

The manifest registers `mainService` as the unnamed/default OData V4 model. Confirm that your backend exposes this UI service path, or adapt the configuration for your own service binding.

To dispatch orders, also run the [supplier proxy](../supplier-proxy/README.md) and configure the integration flows and supplier simulators described in the main README. The preserved UI action targets `http://127.0.0.1:3001/api/dispatch`.

### Startup configurations

| Command | Configuration | Intended use |
| --- | --- | --- |
| `npm run start-mock` | `ui5-mock.yaml` | Main OData service backed by the seven local fixtures |
| `npm start` | `ui5.yaml` | Original real-backend proxy configuration |
| `npm run start-local` | `ui5-local.yaml` | Preserved earlier configuration with local SAPUI5 framework settings, a backend proxy, and generated mock data |

`start-local` is retained for compatibility with the original project. Use `start-mock` for the documented fixture-based setup and `npm start` for the real backend; `ui5-local.yaml` contains a different historical backend host and is not the primary setup path.

## Tests

### Browser tests: QUnit and OPA5

The scripts start a Fiori development server using the mock configuration and open the browser runner:

```bash
npm run unit-test
npm run int-test
```

Run one server at a time, or use the terminal's assigned port. If a mock server is already running, open its runners directly:

- [QUnit unit tests](http://localhost:8080/test/unit/unitTests.qunit.html)
- [OPA5 integration tests](http://localhost:8080/test/integration/opaTests.qunit.html)

| Suite | What the supplied tests assert |
| --- | --- |
| `CsrfToken.qunit.js` | GET/token-request header, returned fake token, HTTP-error handling, and missing-token handling |
| `PurchaseOrderApi.qunit.js` | POST method, constructed collection URL, and the serialized `DeliveryDate` field using an injected fake fetch |
| Generated OPA5 journeys | List Report/Object Page startup, navigation, and teardown |
| `CreateOrderJourney.js` | Open the custom dialog, enter and inspect its fields, press Create, and observe dialog closure |

The QUnit tests exercise application helper functions with controlled fetch responses; they do not contact RAP. The supplied create OPA journey does **not** assert that a new table row appears or that an order was persisted in RAP. Its fixed input values and existing assertions were retained unchanged.

### Real RAP and end-to-end API tests

These tests run through Node.js, independently of the browser runners. They use real HTTP requests to the service configured in a local `.env`:

```bash
cp .env.example .env
```

In PowerShell, use `Copy-Item .env.example .env`. Fill in:

| Variable | Required value |
| --- | --- |
| `SAP_ODATA_SERVICE_ROOT` | Full Web API service root, ending with `/`; do not append `PurchaseOrders` |
| `SAP_ACCESS_TOKEN` | Raw access token; the code adds `Bearer ` |
| `DISPATCH_URL` | Proxy dispatch endpoint; default `http://127.0.0.1:3001/api/dispatch` |

The current Web API binding uses this path shape:

```text
https://<ABAP_HOST>/sap/opu/odata4/sap/zapi_tp_supplier_o4/srvd_a2x/sap/zapi_tp_supplier/0001/
```

These environment variables configure the Node tests only. They do not change the UI service path, `ui5.yaml` backend host, or hardcoded custom-action proxy URL.

| Command | Scenario |
| --- | --- |
| `npm run test:rap` | GET the purchase-order collection and verify the OData array response |
| `npm run test:rap-create` | Create, read, update Material, verify Quantity is unchanged, delete, and confirm deletion |
| `npm run test:rap-validate` | Reject `Quantity = 0` with HTTP 400 / `ZTP_ORDER/001`, then verify the invalid order was not persisted |
| `npm run test:rap-supplier-a` | Create Supplier A order, dispatch through the proxy, poll RAP for `ACCEPTED` and supplier confirmation fields, then clean up the RAP order |
| `npm run test:rap-supplier-b` | Create Supplier B order, exercise the asynchronous dispatch route, verify the final RAP result, then clean up the RAP order |

Use a configured development environment. The write tests create and modify real RAP data; their cleanup attempts remove the temporary RAP orders. They do not delete supplier database records. Supplier dispatch tests additionally require the proxy, Integration Suite artifacts, and reachable supplier simulators.

See [TESTING.md](../docs/TESTING.md) for coverage boundaries, original test limitations, and the distinction between historical demonstrations and a new test run.

## Source and configuration map

| Location | Purpose |
| --- | --- |
| `webapp/manifest.json` | Data sources, models, routing, and action registration |
| `webapp/ext/CustomActions.js` | Custom action implementations |
| `webapp/util/` | Fetch/CSRF helper modules |
| `webapp/localService/mainService/` | Local service metadata and mock fixtures |
| `webapp/test/unit/` | Browser QUnit tests |
| `webapp/test/integration/` | Browser OPA5 journeys and page objects |
| `tests/` | Node.js real-service API tests |

The current Create toolbar action points to **`onCreateOrder`**. The separate `onCreateOrderFetch` implementation and `onChangeMaterial` handler are both retained. Existing RAP action annotations and other custom actions were not removed.

## Build and repository cleanup

```bash
npm run build
```

The existing build writes `dist/` and excludes test/local-service resources according to the UI5 configuration. `npm run lint` remains available as the original project script; repository assembly does not imply that it has been run or passed.

Cleanup was limited to configuration, documentation, generator/temporary files, and manifest formatting. Application code, tests, package scripts, and dependency lockfiles remain unchanged. See [CLEANUP_NOTES.md](CLEANUP_NOTES.md).
