# Architecture

```
                    ┌─────────────────────────────┐
                    │   Pulse Heartbeats (Pages)  │
                    │  public/index.html + app.js │
                    └──────────────┬──────────────┘
           ┌───────────────┬───────┴────────┬──────────────┐
           ▼               ▼                ▼              ▼
        #pulse          #eth            #bridge         /viz/
     probe-pulse     probe-eth       probe-bridge    Vite React
     chain 369       chain 1         OmniBridge      + viem
```

## Uptime lanes

- Config: `config.json` → `lanes.{pulse,eth,bridge}`
- Server mode (`npm start`): probes on an interval; history under `data/{lane}/`
- Pages mode: browser imports `public/probe-*.js` (synced from `lib/`) and stores history in localStorage
- Shared helpers: `lib/lanes.mjs`, `lib/history.mjs`

## Viz lane

- Source: `viz/` (React Router basename from Vite `base`)
- Build output: `public/viz/`
- Live: OmniBridge logs + validatorList + DefiLlama; mock labeled when RPC lookback fails
- Contract addresses must match `config.lanes.bridge` (`npm run assert:omnibridge`)

## Why not one React app?

The uptime board must work as a static multi-RPC probe with **zero npm runtime** on GitHub Pages. Viz needs viem + a stage — kept as a sibling build so the board stays thin.
