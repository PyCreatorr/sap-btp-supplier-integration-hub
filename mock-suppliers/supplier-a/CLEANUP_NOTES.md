# Cleanup notes — Supplier A

## Changes

- Rewrote README.md with the current API contract, PostgreSQL setup, environment configuration, materials, deterministic delivery offset, and test scope.
- Replaced `.env.example` with blank `DATABASE_URL` and `POSTGRES_PASSWORD` values and the public default `PORT=4101`.
- Changed **only** the PostgreSQL password value in `docker-compose.yml` to the required `POSTGRES_PASSWORD` environment variable. There is no embedded default password. The database, user, image, ports, health check, and volumes are unchanged.
- Expanded `.gitignore` for credentials, generated files, dependencies, logs, local IDE configuration, and database exports.
- Rewrote `TUNNEL_SETUP.md` using placeholders and removed obsolete/redundant notes.
- Updated `integration-suite/MAPPING.md` to explain current RAP property names and the older aliases in the retained example.
- Added this cleanup summary.

## Files excluded from this repository copy

- `.env`: local connection configuration; create your own from `.env.example`.
- `temp.txt`: temporary notes.

## Preserved

`src/server.js`, `src/db.js`, `db/init.sql`, `package.json`, `package-lock.json`, and the original JSON sample payloads are unchanged. Existing application behavior and dependencies were preserved. The original attached `supplier-a-modern(1).zip` was not modified.

## Setup and validation boundary

Fill in the two blank database settings before starting. Compose and the application must use the same password. An existing PostgreSQL volume keeps its existing credentials and data.

`npm run check` is a syntax check. Repository assembly does not represent a new live PostgreSQL, SAP RAP, or Integration Suite test run.
