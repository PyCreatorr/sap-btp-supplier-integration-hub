# Make Supplier A reachable from Integration Suite

A Cloudflare Quick Tunnel can expose the local simulator for a temporary development demonstration. Start PostgreSQL and Supplier A first, following [README.md](README.md).

## 1. Verify the local service

```bash
curl http://localhost:4101/health
```

The response should report `SUPPLIER_A`, `PostgreSQL`, and status `UP`. On Windows PowerShell, `curl.exe` invokes the executable explicitly.

## 2. Start the tunnel

Install `cloudflared` using the [official Cloudflare documentation](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/). Keep the API running and open a second terminal in this component directory:

```bash
npm run tunnel
```

The preserved script runs:

```bash
cloudflared tunnel --url http://localhost:4101
```

Copy the HTTPS base URL printed by `cloudflared`. A Quick Tunnel address is temporary and may change after a restart. If you changed the API's `PORT`, run the command with that port explicitly; the npm script is fixed at `4101`.

## 3. Configure the receiver

In **Purchase Order to Supplier**, configure the Supplier A HTTP receiver:

| Setting | Value |
| --- | --- |
| Address | `<SUPPLIER_A_HTTPS_BASE_URL>/api/orders` |
| Proxy type | Internet |
| Method | POST |
| Content type | `application/json` |
| Authentication | None for this supplied simulator |

Use a single `/` between the base URL and endpoint. Keep both local terminals running. Reconfigure the receiver address when the tunnel URL changes.

The supplied simulator has no authentication layer. Use a temporary development environment with demo orders, and stop the tunnel when the demonstration ends. A persistent deployment needs its own access configuration.
