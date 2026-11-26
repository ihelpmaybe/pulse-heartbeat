# Pulse Heartbeat

Multi-RPC uptime board for PulseChain.

When someone says “PulseChain is down,” this checks whether the **chain** is answering vs a **public gateway** flake.

Zero dependencies. Node 18+.

## Verdicts

| Signal | Meaning |
|---|---|
| **UP** | ≥ half of probed RPCs return chain 369 + a block |
| **DEGRADED** | Chain answering, but most public gateways flaky |
| **DOWN** | No reachable RPC — or head stuck across reachable RPCs for ~3 minutes |

Chain uptime % counts **UP + DEGRADED** as alive. Explorer checks are a **side signal** only — they never mark the chain down by themselves.

## Live

- GitHub Pages: https://ihelpmaybe.github.io/pulse-heartbeat/
- Hub tile: https://ihelpmaybe.github.io/

## Run locally

```bash
npm start
# → http://127.0.0.1:8787/
```

One-shot probe (writes `data/latest.json` + appends history):

```bash
npm run probe
```

Windows helper: `serve.ps1`

## Configure

- `config.json` — RPC + explorer endpoints, intervals, stale-head threshold
- `projects.json` — optional Projects menu (copy from `projects.example.json`)

## Keep history

Leave `npm start` running, or schedule `npm run probe` every minute. Samples land in `data/history.jsonl` (gitignored).

## Not this

- Not Uptime Kuma (fine later for SMS/Slack packs)
- Not a Twitter bot
- Not “your node” — these are **public** gateways
