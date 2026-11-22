# Supplier dispatch proxy

The local Node.js proxy connects the Fiori application to the **Purchase Order to Supplier** integration flow. The UI sends order IDs to the proxy; the proxy forwards them to SAP Integration Suite using credentials stored in its local environment.

[Project architecture and videos](../README.md)

## Responsibilities

- Accept `POST /api/dispatch` with a nonempty `orderIds` array.
- Forward that payload to the Integration Suite HTTP endpoint.
- Keep the Integration Suite credentials in the Node.js process.
- Return the downstream response status, content type, and body to the caller.

This component is a local development proxy. The supplier routing, payload transformations, JMS processing, and RAP updates belong to the integration flows.

## Setup

Use Node.js **22.13 or later in the 22.x line, or Node.js 24**, and run these commands inside `supplier-proxy/`:

```bash
npm ci
cp .env.example .env
```

In PowerShell, use `Copy-Item .env.example .env` instead of `cp`. Fill in the three values before starting:

| Variable | Meaning |
| --- | --- |
| `CPI_URL` | Integration Suite runtime base URL, with no trailing slash and no `/http/...` suffix |
| `CPI_CLIENT_ID` | Client ID used by the existing proxy authentication |
| `CPI_CLIENT_SECRET` | Corresponding secret |

```bash
npm start
```

The preserved entrypoint is **`server.js`**, an ES module. It listens on **`http://127.0.0.1:3001`**. The port and bind address are fixed in that source; there is no `PORT` configuration variable.

The outbound address is built as:

```text
<CPI_URL>/http/purchase-orders/dispatch
```

The existing implementation sends HTTP Basic credentials. Configure the Integration Suite sender authorization to match the working environment. The proxy does not request an OAuth access token itself.

## API contract

```http
POST /api/dispatch
Content-Type: application/json
```

```json
{
  "orderIds": ["450000001", "450000002"]
}
```

| Situation | Response |
| --- | --- |
| Missing, empty, or non-array `orderIds` | HTTP 400 with `No order IDs provided` |
| Integration Suite responds | Its status and response body are forwarded |
| Proxy request throws | HTTP 500 with `Integration Suite dispatch failed` |

A successful dispatch response confirms that the request was accepted by the downstream endpoint. For the asynchronous Supplier B route, read the order from RAP to observe its final status.

CORS permits HTTP origins on `localhost` or `127.0.0.1` with a numeric port. The proxy is bound to the loopback interface and has no separate incoming authentication layer. Keep this component local unless its deployment and access controls are deliberately adapted.

## Verification and test coverage

```bash
node --check server.js
```

This checks JavaScript syntax. The existing `npm test` script is the original **“no test specified” placeholder** and exits with an error; it is not an automated proxy suite.

The Supplier A and Supplier B end-to-end tests in [`supplier-ui/tests/`](../supplier-ui/tests/) exercise this endpoint together with real RAP and Integration Suite services. They require those services and the corresponding supplier simulator to be running and configured.

## Configuration boundaries

`.env.example` contains variable names and blank credential values. `.env` is local and ignored by Git. No runtime JavaScript, dependency versions, or request behavior was changed during repository assembly. See [CLEANUP_NOTES.md](CLEANUP_NOTES.md).
