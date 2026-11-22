# Automated testing

The project tests three boundaries: JavaScript utility behavior, the Fiori UI workflow, and real SAP API/integration processing. The supplied test code is preserved; this guide describes what its assertions actually check.

[Project overview](../README.md) · [Configuration](CONFIGURATION.md) · [Testing demonstration](https://youtu.be/fdPleQK2XoY)

## Test matrix

Run these commands from `supplier-ui/`.

| Command | Layer | Scope | Dependencies |
| --- | --- | --- | --- |
| `npm run unit-test` | QUnit unit tests | CSRF helper and selected create-request properties | UI5 test page; injected fake `fetch` responses |
| `npm run int-test` | OPA5 UI integration | List Report, Object Page navigation, Create dialog input and closure | UI5 mock server, local metadata and mock data |
| `npm run test:rap` | API integration | Read the RAP collection and check OData response structure | Real RAP Web API |
| `npm run test:rap-create` | API integration | Create, read, update, read, delete, and verify absence | Real RAP Web API |
| `npm run test:rap-validate` | API integration | Reject quantity zero with the RAP validation code | Real RAP Web API |
| `npm run test:rap-supplier-a` | End-to-end API integration | Create → proxy → Integration Suite → Supplier A → RAP confirmation | Real SAP services, proxy, Supplier A simulator and PostgreSQL |
| `npm run test:rap-supplier-b` | End-to-end API integration | Create → proxy → Integration Suite → JMS → Supplier B → RAP confirmation | Real SAP services, proxy, Supplier B simulator and SQLite |

The two supplier APIs are simulated external systems. The supplier tests call the actual local proxy and deployed Integration Suite/RAP endpoints; they do not stub those connections.

## QUnit: focused utility tests

Source: [`webapp/test/unit/`](../supplier-ui/webapp/test/unit/).

The registered suite contains **four tests with eight assertions on the successful execution path**:

| Test | Assertions present in the source |
| --- | --- |
| Valid CSRF token | Request method is `GET`; the token-fetch header is sent; the helper returns the fake token |
| HTTP error | HTTP 403 produces `Could not fetch CSRF token: 403` |
| Missing token | A successful response without the header produces `CSRF token is missing` |
| Create request | Request method is `POST`; serialized `DeliveryDate` is correct; URL ends in `/test/service/PurchaseOrders` |

These tests execute the real utility functions while supplying a small fake `fetch` implementation. They check the application's request construction and error handling without calling SAP. The create test does not currently assert every payload field, its CSRF header, or its returned order object.

```bash
npm run unit-test
```

Alternatively, start `npm run start-mock` once and open:

```text
http://localhost:8080/test/unit/unitTests.qunit.html
```

Use the actual development-server port if it differs from `8080`.

## OPA5: UI integration

Source: [`webapp/test/integration/`](../supplier-ui/webapp/test/integration/).

Two generated journeys open the List Report, check that table rows are available, and navigate to an Object Page. The custom `CreateOrderJourney.js` opens the Create Order dialog, enters and checks the order ID, material, quantity, supplier, and delivery date, presses **Create**, and waits for the dialog to close. Each journey includes teardown.

```bash
npm run int-test
```

Or reuse the mock server and open:

```text
http://localhost:8080/test/integration/opaTests.qunit.html
```

The current manifest connects the Create action to **`onCreateOrder`**, which uses the OData model. `onCreateOrderFetch` remains in the source, and its utility functions have the separate QUnit tests described above.

The custom OPA journey verifies the visible input values and dialog closure. It does **not** assert that the created record appears in the table, read it back from persistence, or inspect the POST response. The Node.js CRUD test provides the separate real-backend persistence check.

## RAP API tests

Create `supplier-ui/.env` from its template and configure the Web API service root and access token as described in [CONFIGURATION.md](CONFIGURATION.md#nodejs-test-environment). The scripts load that file with Node's `--env-file` option.

### Read and CRUD

```bash
npm run test:rap
npm run test:rap-create
```

The read test requests `PurchaseOrders?$top=1`, requires HTTP 200, and checks that the OData `value` property is an array.

The CRUD test obtains CSRF/session context and creates a temporary order. It checks HTTP 201, the order ID, and `IntegrationStatus = NEW`; reads the persisted entity; PATCHes `Material` to `MAT-200`; then reads it again to verify the material changed while `Quantity` stayed at `2`. Its `finally` block attempts DELETE and then requires a GET to return HTTP 404.

### RAP business validation

```bash
npm run test:rap-validate
```

The validation test submits `Quantity = 0`, requires HTTP 400 and error code **`ZTP_ORDER/001`**, and verifies that the invalid order cannot be read back. This exercises the RAP `validateQuantity` behavior through its OData boundary.

## Supplier dispatch tests

Start the local proxy and relevant supplier simulator, configure the deployed iFlows and their RAP credentials, and then run:

```bash
npm run test:rap-supplier-a
npm run test:rap-supplier-b
```

| Scenario | Test order | Final assertions |
| --- | --- | --- |
| Supplier A | `SUPPLIER_A`, `MAT-100`, quantity `25` | RAP status `ACCEPTED`; supplier order ID and confirmed delivery date are populated |
| Supplier B | `SUPPLIER_B`, `MAT-200`, quantity `50` | Same confirmation checks, plus supplier remains `SUPPLIER_B` and material remains `MAT-200` |

After dispatch, the tests poll RAP rather than treating the proxy's successful response as the final supplier result. Supplier A allows up to 20 polls and Supplier B up to 30, with five-second waits between unsuccessful checks. Those loop limits are not strict wall-clock timeouts for every network request.

Both tests attempt to remove their temporary **RAP order** in `finally` and verify HTTP 404 afterward. They do not delete the corresponding supplier database record; PostgreSQL/SQLite data persists in the simulators.

The assertions check that confirmation fields are populated. They do not assert a particular supplier order ID or an exact date offset.

## Component checks

These existing checks are useful before starting the complete integration:

| Working directory | Command | What it checks |
| --- | --- | --- |
| `supplier-proxy/` | `node --check server.js` | Proxy JavaScript syntax |
| `mock-suppliers/supplier-a/` | `npm run check` | Supplier A server and database-module syntax |
| `mock-suppliers/supplier-b/` | `npm run check` | Supplier B server syntax |

They are syntax checks, not API/database integration tests. The proxy's original `npm test` command is a generated “no test specified” placeholder and exits with an error.

## Existing source notes

The cleanup did not rewrite the tests. A few details are therefore documented explicitly:

- `rap-supplier-b.test.mjs` retains a copied **“Supplier A - End-to-End Dispatch”** test heading and one comment. Its payload and final supplier/material assertions exercise Supplier B.
- In both supplier tests, `assert.ok(createdOrder.IntegrationStatus, "NEW")` checks for a truthy status, not equality with `NEW`. The CRUD test does check `NEW` explicitly.
- The validation test's CSRF preflight uses `assert.ok(tokenResponse.status, 200, ...)`; that checks truthiness rather than HTTP 200. Its later HTTP 400, validation-code, and non-persistence assertions remain explicit.
- Both supplier tests retain `padStart(0, "0")`, which does not pad the generated ID to a fixed length. The CRUD/validation tests use the nine-digit padding form.
- The OPA Create journey retains its fixed order ID `450000005` and delivery date `2026-01-01`. No new test-data isolation or row-persistence assertion was added during this cleanup.

These notes define the current coverage precisely; they do not imply that additional tests or refactors were performed.

## Results and demonstration evidence

Earlier user-provided runs showed successful QUnit, OPA5, RAP CRUD/validation, and Supplier A/B dispatch results. The Supplier A and Supplier B terminal segments in the video use **reconstructed displays of earlier successful results**, rather than new live executions recorded during this repository cleanup.

No live SAP test, iFlow deployment, or fresh end-to-end pass was performed while assembling this repository. Use the commands above to obtain results for your currently configured environment.
