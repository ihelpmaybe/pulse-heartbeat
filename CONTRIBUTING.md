# Contributing

## Layout

| Path | Job |
|---|---|
| `lib/probe-*.mjs` | Lane probes (source of truth) |
| `public/` | Uptime board face + synced probe copies |
| `viz/` | Bridge / validator theater (Vite + React + viem) |
| `test/` | Node test suite |
| `scripts/` | `sync-public`, `assert-omnibridge` |

## Before a PR

```bash
npm run check
# sync:public · assert:omnibridge · test · typecheck:viz
```

After changing `lib/probe-*.mjs` or `config.json`, always run `npm run sync:public`.

After changing `viz/`, rebuild:

```bash
npm run build:viz
```

## Rules of the road

- Keep the uptime board **zero-deps** (no React on `#pulse` / `#eth` / `#bridge`).
- Viz stays in `viz/` and ships as `public/viz/`.
- Do not invent a second RPC / wallet stack.
- Label mock / demo data on the face when live reads fail.
- No medal / board slang in product UI, commits, or comments.
