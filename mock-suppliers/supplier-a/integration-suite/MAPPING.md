# Supplier A request mapping

The current RAP entity uses `OrderId`, `Material`, `Quantity`, and `DeliveryDate`. The **Purchase Order to Supplier** flow adapts these values to Supplier A's JSON API for the `SUPPLIER_A` route.

| Current RAP property | Supplier A JSON property |
| --- | --- |
| `OrderId` | `orderNumber` |
| `Material` | `product` |
| `Quantity` | `amount` |
| `DeliveryDate` | `requestedDeliveryDate` |

Receiver: `POST /api/orders` with `Content-Type: application/json`.

Supplier A returns `status`, `supplierOrderId`, and `confirmedDeliveryDate`. The integration flow normalizes these values for the RAP fields `IntegrationStatus`, `SupplierOrderId`, and `ConfirmedDeliveryDate`.

## Included examples

- `target-request.json` illustrates the supplier request contract.
- `sap-source-example.json` is an original earlier mapping example using the aliases `PurchaseOrder` and `OrderQuantity`. In the current RAP service, these correspond to **`OrderId`** and **`Quantity`**. Do not send those old aliases as properties in a RAP create request.

Both original sample payload files were retained unchanged. The exported integration flow is the source of truth for its deployed transformation implementation.
