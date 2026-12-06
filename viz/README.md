# Pulse Heartbeats — Viz

Folded into the **pulse-heartbeat** suite. OmniBridge corridor + validator theater.

## Surfaces

| Route | Job |
|-------|-----|
| `/` | Hub |
| `/bridge` | Live OmniBridge transfers, validators, DefiLlama TVL, gas |
| `/validators` | Pulse / ETH beacon reachability (pinned public beacons; owner clusters mock until indexer) |

## Stack

Vite + React + viem · SVG stage · MIT

## Dev

```bash
npm install
npm run dev
# → http://127.0.0.1:5188/viz/
```

## Ship into suite

```bash
npm run build
# → ../public/viz/  (served by heartbeat Pages / npm start)
```

GitHub Pages uses `VITE_BASE=/pulse-heartbeat/viz/`.

## Env

Copy `.env.example` → `.env` for RPC / beacon overrides.
