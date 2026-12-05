# OSS shortlist (wrap / study)

GasWithFriends is **closed** — UX reference only. We wrap battle-tested data stacks.

| Project | License | Job | Use |
|---------|---------|-----|-----|
| [omni/tokenbridge](https://github.com/omni/tokenbridge) (+ ALM) | LGPL | AMB oracle + live message UI | **Study** event/validator model |
| [omni/tokenbridge-monitor](https://github.com/omni/tokenbridge-monitor) | — | Go indexer + Grafana bridge/validators | **Study** — too heavy to host day-1; same metrics we thin-read |
| [omni/omnibridge-ui](https://github.com/omni/omnibridge-ui) | — | Transfer UI + subgraph recipes | **Study** subgraph patterns |
| [openpulsechain/public](https://github.com/openpulsechain/public) | MIT | Bridge monitor, Dune, MCP `get_bridge_stats` | **Wrap** when API keys/endpoints available |
| DefiLlama `bridges.llama.fi` | public | Bridge TVL / volume | **Wrap** (live in feed) |
| viem + OmniBridge proxies | MIT | `TokensBridgingInitiated` / `TokensBridged` + `validatorList` | **Wrap** (live in feed) |
| [gobitfly/eth2-beaconchain-explorer](https://github.com/gobitfly/eth2-beaconchain-explorer) | GPL | Full beacon explorer | **Study-only** / self-host later |
| [ethstakersclub/ethstakersclub](https://github.com/ethstakersclub/ethstakersclub) | MIT | Validator monitor | **Study** for `/validators` |
| [kilnfi/eth-validator-watcher](https://github.com/kilnfi/eth-validator-watcher) | MIT | Prometheus validator watcher | **Study** metrics shape |
| [nirholas/visualize-web3-realtime](https://github.com/nirholas/visualize-web3-realtime) | check | R3F particle tx theater | **Study** stage upgrade |
| [karagozemin/Manix](https://github.com/karagozemin/Manix) | check | R3F globe + live RPC | **Study** arcs / gas charts |

## Preferred path (locked for this repo)

1. **Data spine:** viem OmniBridge logs + BridgeValidators + DefiLlama (+ OPC when convenient)  
2. **Stage:** SVG corridor now → optional R3F later (Manix / swarming patterns)  
3. **Not doing:** scrape GWF; host full tokenbridge-monitor; invent an indexer

## Next wires

- Pulse OmniBridge subgraph (OPC cites public) for richer history than RPC lookback  
- Hyperlane Explorer API for the other corridor  
- Pin `VITE_PLS_BEACON_URL` / indexed explorer for validator active-set counts  
