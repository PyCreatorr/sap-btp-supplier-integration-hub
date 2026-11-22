# SAP Integration Suite

Cloud Integration connects the RAP purchase-order service to two supplier APIs. **Purchase Order to Supplier** handles the incoming dispatch request and supplier routing. **Supplier B Processor** consumes queued orders and handles the XML supplier response. A shared script collection prepares RAP updates and adds business identifiers to message monitoring.

[Project overview](../README.md) · [Original SAP package](exports/SupplierIntegrationHub.zip) · [Artifact inventory](ARTIFACT_INVENTORY.json)

## Included artifacts

| SAP artifact | Type | Exported version | Readable source |
| --- | --- | --- | --- |
| **Purchase Order to Supplier** | Integration flow | `1.0.2.13` | [artifacts/purchase-order-to-supplier](artifacts/purchase-order-to-supplier/) |
| **Supplier B Processor** | Integration flow | `1.0.17` | [artifacts/supplier-b-processor](artifacts/supplier-b-processor/) |
| **SC_SupplierIntegration_Common** | Script collection | `1.0.2.5` | [artifacts/sc-supplierintegration-common](artifacts/sc-supplierintegration-common/) |

The original package contains **two iFlows and one shared script collection**. Both iFlows reference the shared collection. Its two scripts prepare the RAP PATCH payload and add order/supplier identifiers to the message processing log.

The package in `exports/` is the supplied SAP export, copied byte for byte under a shorter filename. The source directories preserve its original `META-INF`, `.project`, parameter definitions, iFlow models, and Groovy resources. No artifact was redesigned, re-exported, or assigned a new version during this cleanup.

## Dispatch processing

### Purchase Order to Supplier

1. Receives a JSON request at the HTTPS sender address `/purchase-orders/dispatch`. The corresponding deployed runtime URL ends in `/http/purchase-orders/dispatch`.
2. Reads the selected purchase orders from RAP. The supplied implementation filters for selected IDs with status `NEW` or `REJECTED`.
3. Splits the response into individual orders and adds the order and supplier identifiers used for monitoring.
4. Routes `SUPPLIER_A` orders to the supplier's HTTP JSON API, normalizes the response, and PATCHes RAP.
5. Sends `SUPPLIER_B` orders to JMS for separate processing.

The inbound contract used by the UI proxy is:

```json
{
  "orderIds": ["450000001", "450000002"]
}
```

### Supplier B Processor

1. Consumes an order from the same JMS queue used by the first iFlow.
2. Maps the internal JSON order to the supplier's XML request and sends an HTTP POST.
3. Routes the response according to its HTTP status: `2xx` for acceptance, `422` for business rejection, and separate error paths for `5xx`, `408`, and `429`.
4. Fetches RAP CSRF/session context and PATCHes the accepted result or business rejection into the original purchase order.
5. Sends retryable technical failures through error endings so the JMS processing can retry according to the configured adapter behavior.

**JMS connects the two iFlows. Supplier B itself is called over HTTP with XML.** The supplier endpoint is a Node.js simulator, while the SAP integration and RAP service are real services.

## Import and configure

### Prerequisites

- An SAP Integration Suite tenant with Cloud Integration and JMS available.
- The [ABAP RAP backend](https://github.com/PyCreatorr/sap-btp-supplier-integration-abap), with its Web API service accessible to the tenant.
- Reachable HTTP endpoints for Supplier A and Supplier B. A localhost address on your computer is not directly reachable from the cloud tenant; use the endpoints configured for your environment.
- An authorized identity for calling the deployed HTTPS sender endpoint from the local proxy.

### Import

Import [SupplierIntegrationHub.zip](exports/SupplierIntegrationHub.zip) as a Cloud Integration content package. Its original package name is **SAP Integration Portfolio**. Use that package export for import; the `artifacts/` folders are readable copies for Git review.

The export includes historical tenant and temporary tunnel addresses. Set the externalized parameters in your own tenant before deployment. This repository's `.env.example` is a reference checklist only: **Cloud Integration does not load a local dotenv file**.

### Runtime configuration

| Artifact | Parameter or setting | Required configuration |
| --- | --- | --- |
| Purchase Order to Supplier | `ABAP_RAP_API_URL` | RAP Web API service root **with a trailing slash**. This flow appends `PurchaseOrders` directly. |
| Purchase Order to Supplier | Supplier A HTTP receiver Address | Configure the actual Supplier A `/api/orders` endpoint. In the supplied export, the active externalized parameter is unusually named after a historical Supplier A URL. Find it via the `SUPPLIER_A_API` receiver or [parameter definitions](artifacts/purchase-order-to-supplier/src/main/resources/parameters.propdef). |
| Purchase Order to Supplier | `SUPPLIER_B_QUEUE` | JMS queue name used when sending Supplier B orders. |
| Supplier B Processor | `ABAP_RAP_API_URL` | RAP Web API service root **without a trailing slash**. This flow adds `/` in its HTTP receiver addresses. |
| Supplier B Processor | `SupplierB_API_URL` | Full Supplier B `/legacy/orders` endpoint. |
| Supplier B Processor | `SupplierB_JMS_QUEUE` | The **same queue name** as the first flow's `SUPPLIER_B_QUEUE`. |
| Both iFlows | `ABAP_TRIAL_USER_OAUTH` | Create the OAuth2 Password Credentials security material referenced by the RAP HTTP adapters, or configure those adapters to use your existing credential alias. |

`ABAP_TRIAL_USER_OAUTH` is a security-material **alias**, not an embedded password or access token. Supply the actual credentials in the tenant's security material.

The original parameter files also contain unused historical entries. In particular, the first flow has a `SupplierA_API_URL` entry while its active receiver references the URL-named parameter; the second flow retains an extra `'ABAP_RAP_API_URL` entry beginning with an apostrophe. These were preserved. Configure the parameters referenced by the adapters, rather than assuming every similar-looking entry is active.

### Deploy order

1. Configure the RAP credential alias and receiver parameters.
2. Deploy **SC_SupplierIntegration_Common** so both flows can resolve their shared scripts.
3. Deploy **Supplier B Processor** with the agreed JMS queue name.
4. Deploy **Purchase Order to Supplier** with that same queue name.
5. Configure the local proxy's `CPI_URL` with the Integration Suite runtime **base URL**, without a trailing slash or `/http/...` suffix, and fill in its runtime authentication settings. The proxy appends `/http/purchase-orders/dispatch` itself.

The sequence follows the references in the supplied models. A successful import or deployment is not a substitute for executing a test against your configured tenant.

## Test coverage

The repository's Node.js end-to-end tests create a real RAP order, dispatch it through the local proxy, poll RAP for the supplier outcome, and remove the temporary RAP order. The Supplier A and Supplier B scenarios exercise these iFlows through their public integration boundary.

The UI's QUnit and OPA5 tests cover different layers; they do not directly execute these Cloud Integration artifacts. See the main repository's [test documentation](../docs/TESTING.md) for commands and scope.

Manual monitoring scenarios shown in the project demonstration include Supplier B business rejection and technical retry handling. The existence of those routing branches in an export does not by itself establish a new successful runtime test.

## Source preservation

- Original model IDs, script names, adapter settings, credential aliases, and artifact versions are retained.
- Old examples and inactive Groovy resources remain in the export. The scripts referenced from each `.iflw` define the active flow; a sample payload in a comment is not a separate API contract.
- [ARTIFACT_INVENTORY.json](ARTIFACT_INVENTORY.json) records the original archive hash, nested artifact hashes, versions, and extracted-file hashes.
- The original reference PDFs are available under [docs/reference/](docs/reference/). They describe the original demo and may include historical environment details.
- No live SAP deployment or end-to-end execution was performed as part of this repository cleanup.

See [CLEANUP_NOTES.md](CLEANUP_NOTES.md) for the exact changes to this component.
