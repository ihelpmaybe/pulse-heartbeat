# Pulse Heartbeats

One suite with four doors:

| Door | Job |
|---|---|
| **Pulse** | Is PulseChain down — or just a public RPC? |
| **ETH** | Is Ethereum down — or just a public RPC? |
| **Bridge** | Are OmniBridge contracts answering — or just RPC / site flake? |
| **Viz** | Bridge corridor + validator theater |

Uptime board: zero npm runtime deps. Viz: Vite + React + viem → `public/viz/`. MIT.

## Live

- Suite: https://ihelpmaybe.github.io/pulse-heartbeat/
- Deep links: `#pulse` · `#eth` · `#bridge` · [`viz/`](https://ihelpmaybe.github.io/pulse-heartbeat/viz/)
- Older paths redirect here (`pulse-eth-heartbeat`, `pulse-bridge-heartbeat`, `pls-eth-viz`)

## Redirect shells

`pulse-bridge-heartbeat` and `pulse-eth-heartbeat` were redirect-only shells.
Bridge and ETH probe lanes live in this suite (`#bridge` · `#eth`).
Old Pages URLs are preserved as redirects on the hub site.

## Verdicts

| Signal | Meaning |
|---|---|
| **UP** | Lane healthy |
| **DEGRADED** | Partial — often gateway flake |
| **DOWN** | No usable probe path |

Uptime % counts **UP + DEGRADED** as alive. Explorer / website checks are side signals only. Not financial advice.

## Run locally

```bash
npm run check          # sync · assert · tests · viz typecheck
npm run build:viz      # optional if viz sources changed
npm start              # http://127.0.0.1:8787/
```

Probes:

```bash
npm run probe          # all lanes
npm run probe:eth
```

## Configure

- `config.json` → `lanes.pulse` · `lanes.eth` · `lanes.bridge`
- Disk history: `data/pulse` · `data/eth` · `data/bridge`
- Viz RPC / beacon: `viz/.env` (see `viz/.env.example`)

## Docs

- [Architecture](docs/ARCHITECTURE.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)

## Not this

- Not Uptime Kuma / SMS paging
- Not a Twitter bot
- Not “your node” — public gateways and contract reads

