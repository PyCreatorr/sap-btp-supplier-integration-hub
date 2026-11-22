# Supplier B request mapping

The current RAP entity uses `OrderId`, `Material`, `Quantity`, and `DeliveryDate`. The Supplier B route uses JMS between the integration flows. **Supplier B Processor** maps the order to the XML contract consumed by this HTTP API.

| Current RAP property | Supplier B XML element |
| --- | --- |
| `OrderId` | `Order/Number` |
| `Material` | `Order/Article` |
| `Quantity` | `Order/Quantity` |
| `DeliveryDate` | `Order/RequestedDeliveryDate` |

Receiver: `POST /legacy/orders` with `Content-Type: application/xml`.

The supplier's `OrderResponse` contains `Status`, `SupplierOrderId`, and `ConfirmedDeliveryDate`. The integration flow normalizes these values for RAP's `IntegrationStatus`, `SupplierOrderId`, and `ConfirmedDeliveryDate`. An unsupported article returns HTTP 422 with reason `ARTICLE_UNKNOWN`.

## Included examples

- `target-request.xml` illustrates the current supplier request contract.
- `sap-source-example.json` is an original earlier mapping example using `PurchaseOrder` and `OrderQuantity`. These correspond to **`OrderId`** and **`Quantity`** in the current RAP service. Do not send the earlier aliases as RAP create properties.

Both original sample payloads were retained unchanged. Consult the exported integration flow for its exact JMS payload and deployed transformation implementation.
