# Make Supplier B reachable from Integration Suite

A Cloudflare Quick Tunnel can expose this local XML simulator for a temporary development demonstration. Start Supplier B first, following [README.md](README.md).

## 1. Verify the local service

```bash
curl http://localhost:4102/health
```

The XML response should contain `SUPPLIER_B`, `SQLite`, and status `UP`. On Windows PowerShell, `curl.exe` invokes the executable explicitly.

## 2. Start the tunnel

Install `cloudflared` using the [official Cloudflare documentation](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/). Keep the API running and open another terminal in this component directory:

```bash
npm run tunnel
```

The preserved script runs:

```bash
cloudflared tunnel --url http://localhost:4102
```

Copy the HTTPS base URL printed by the tunnel process. The address is temporary and may change when restarted. If you changed the API's `PORT`, use that port in the command explicitly; the npm script remains fixed at `4102`.

## 3. Configure the receiver

In **Supplier B Processor**, configure the HTTP receiver that calls the simulator:

| Setting | Value |
| --- | --- |
| Address | `<SUPPLIER_B_HTTPS_BASE_URL>/legacy/orders` |
| Proxy type | Internet |
| Method | POST |
| Content type | `application/xml` |
| Authentication | None for this supplied simulator |

Use a single `/` between the base URL and endpoint. Keep both local terminals running and update the receiver when the tunnel address changes.

The supplied simulator has no authentication layer. Use demo orders in a temporary development environment, and stop the tunnel after the demonstration. A persistent deployment needs its own access configuration.
