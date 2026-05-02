# Stock Market Simulator

A simplified stock exchange REST service with high availability.
Multiple application instances behind a load balancer share state via Redis.

## Quick start

Prerequisites: Docker Desktop running.

```bash
# macOS / Linux
./start.sh 8080

# Windows
.\start.bat 8080
```

The service is available at `http://localhost:8080`.

To stop: `docker compose down`

## Architecture

```
                 ┌─────────────┐
   Client ──────►│   HAProxy   │  port 8080
                 └──────┬──────┘
                        │  round-robin + health checks
          ┌─────────────┼─────────────┐
          ▼             ▼             ▼
      ┌───────┐     ┌───────┐     ┌───────┐
      │ app1  │     │ app2  │     │ app3  │  Node.js / Express
      └───┬───┘     └───┬───┘     └───┬───┘
          └─────────────┼─────────────┘
                        ▼
                   ┌─────────┐
                   │  Redis  │  shared state + atomic Lua
                   └─────────┘
```

- **3 Node.js/Express instances** behind HAProxy round-robin load balancer
- **Redis** as shared state store (bank, wallets, audit log)
- **Lua scripts** ensure atomic trades across instances
- **Docker Compose** orchestrates the whole stack
- `restart: always` policy makes the cluster survive `/chaos` calls

## Endpoints

| Method | Path                                     | Purpose                          |
|--------|------------------------------------------|----------------------------------|
| POST   | `/wallets/:walletId/stocks/:stockName`   | Buy or sell a single stock       |
| GET    | `/wallets/:walletId`                     | Wallet state                     |
| GET    | `/wallets/:walletId/stocks/:stockName`   | Quantity of one stock in wallet  |
| GET    | `/stocks`                                | Bank state                       |
| POST   | `/stocks`                                | Set bank state                   |
| GET    | `/log`                                   | Audit log                        |
| POST   | `/chaos`                                 | Kills the serving instance       |
| GET    | `/health`                                | Health check (used by HAProxy)   |

### Status codes for trade endpoint

- `200` — operation succeeded
- `404` — stock does not exist in the bank registry
- `400` — bank empty (buy) or wallet empty (sell), or invalid body

## High availability

- HAProxy health-checks each instance every second
- Failed instances are removed from rotation immediately
- `option redispatch` retries in-flight requests on healthy nodes
- Docker `restart: always` brings killed instances back

To verify:

```bash
curl -X POST http://localhost:8080/chaos
curl http://localhost:8080/health    # still 200
```

## Design decisions

- **Why Redis?** All instances must see the same state. Redis is in-memory,
  fast, and supports atomic Lua scripts — needed to prevent two instances
  from selling the same last stock.
- **Why Lua scripts?** A buy is a check-then-modify of two keys (bank +
  wallet) plus a log append. Without atomicity, concurrent buys could
  oversell. Lua runs atomically inside Redis.
- **Why no order book / price logic?** Out of scope per spec.
- **Why no auth?** Out of scope per spec.

## Testing

```bash
npm install
npm test
```

Integration tests use `ioredis-mock` so no Redis is required.

## Project layout

```
src/
  app.js              Express app factory (DI root)
  server.js           Entry point + graceful shutdown
  config.js           Environment configuration
  routes/             HTTP layer
  services/           Business logic
  repositories/       Data access (Redis + Lua)
  errors/             Domain error types
  middleware/         Cross-cutting concerns
```

## Tech stack

- Node.js 20, Express 4
- Redis 7
- HAProxy 2.9
- Docker Compose
- Jest + supertest for testing

## Reproducible builds

Builds are deterministic across machines:

- `package-lock.json` pins exact versions of all npm packages
- `Dockerfile` uses `npm ci` (not `npm install`) which installs
  strictly from the lockfile and fails if it drifts
- Base images are pinned to major versions (`node:20-alpine`,
  `redis:7-alpine`, `haproxy:2.9-alpine`)

This means anyone running `./start.sh 8080` gets the exact same
runtime environment as the author.