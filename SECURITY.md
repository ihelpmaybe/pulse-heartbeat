# Security

Pulse Heartbeats is a **read-only** status suite. It does not hold keys, sign transactions, or custody funds.

## Trust boundary

| Surface | Trust |
|---|---|
| Public RPC / OmniBridge contract reads | Untrusted networks — treat answers as signals, not truth |
| GitHub Pages (browser probe) | Runs probes in *your* browser; history stays in localStorage |
| `npm start` server | Binds `127.0.0.1` only; do not expose without a reverse proxy you trust |
| Projects menu desk paths | Local operator desk only — not part of the public Pages face |

## Hardening already in place

- No wallet / mnemonic paths
- Project links sanitized (`http`/`https`/relative only)
- Probe / API strings rendered via DOM text nodes (not raw HTML)
- OmniBridge addresses asserted against `config.json` in CI (`assert:omnibridge`)
- Tip jar uses the shared hub footer; Surveys door stays bonded with tips

## Report

If you find a vulnerability in this repo, open a private report with the GitHub Security Advisories flow for `ihelpmaybe/pulse-heartbeat`, or contact the maintainer via the hub.
