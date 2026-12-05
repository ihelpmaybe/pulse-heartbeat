/** Lane copy + storage keys for the uptime board (Pulse · ETH · Bridge). */
export const LANE_IDS = ["pulse", "eth", "bridge"];

export const LANE_META = {
  pulse: {
    id: "pulse",
    title: "Pulse Heartbeats — PulseChain",
    sub: "Is PulseChain down — or just someone’s RPC?",
    verdictLabel: "Chain verdict",
    sharePrompt: "Reply when someone says “Pulse is down”",
    chartHint: "Green = chain reachable · red = all probed gateways failed",
    rpcHead: "Public RPCs",
    sideHead: "Explorers",
    sideHint: "Side signal — explorer outage ≠ chain halt",
    noteParts: [
      { text: "Chain uptime counts " },
      { strong: "UP" },
      { text: " and " },
      { strong: "DEGRADED" },
      {
        text: " as alive (at least one public RPC answered chain 369 with a block). A single dead gateway is not “PulseChain down.” GitHub Pages probes from your browser and keeps history in localStorage; ",
      },
      { code: "npm start" },
      { text: " accumulates shared disk history. Not financial advice — public RPC / explorer signals only." },
    ],
    probeModule: "./probe-pulse.js",
    historyKey: "pulse-heartbeat-history-v1",
    latestKey: "pulse-heartbeat-latest-v1",
    showBridge: false,
  },
  eth: {
    id: "eth",
    title: "Pulse Heartbeats — Ethereum",
    sub: "Is Ethereum down — or just someone’s RPC?",
    verdictLabel: "Chain verdict",
    sharePrompt: "Reply when someone says “ETH is down”",
    chartHint: "Green = chain reachable · red = all probed gateways failed",
    rpcHead: "Public RPCs",
    sideHead: "Explorers",
    sideHint: "Side signal — explorer outage ≠ chain halt",
    noteParts: [
      { text: "Chain uptime counts " },
      { strong: "UP" },
      { text: " and " },
      { strong: "DEGRADED" },
      {
        text: " as alive (at least one public RPC answered chain 1 with a block). A single dead gateway is not “Ethereum down.” GitHub Pages probes from your browser and keeps history in localStorage; ",
      },
      { code: "npm start" },
      { text: " accumulates shared disk history. Not financial advice — public RPC / explorer signals only." },
    ],
    probeModule: "./probe-eth.js",
    historyKey: "pulse-eth-heartbeat-history-v1",
    latestKey: "pulse-eth-heartbeat-latest-v1",
    showBridge: false,
  },
  bridge: {
    id: "bridge",
    title: "Pulse Heartbeats — OmniBridge",
    sub: "Is the OmniBridge down — or just someone’s RPC / the website?",
    verdictLabel: "Bridge verdict",
    sharePrompt: "Reply when someone says “the bridge is down”",
    chartHint: "Green = bridge contracts answering · red = both sides unread",
    rpcHead: "RPCs (ETH + Pulse)",
    sideHead: "Website (side signal)",
    sideHint: "Site outage ≠ bridge halt — contracts can still answer",
    noteParts: [
      { text: "Bridge uptime counts " },
      { strong: "UP" },
      { text: " and " },
      { strong: "DEGRADED" },
      {
        text: " as alive (at least one side’s validator contract returned a valid set). A dead public RPC or a down ",
      },
      { code: "bridge.pulsechain.com" },
      {
        text: " is not by itself “the OmniBridge is dead.” GitHub Pages probes from your browser and keeps history in localStorage; ",
      },
      { code: "npm start" },
      { text: " accumulates shared disk history. Not financial advice — contract / site signals only." },
    ],
    probeModule: "./probe-bridge.js",
    historyKey: "pulse-bridge-heartbeat-history-v1",
    latestKey: "pulse-bridge-heartbeat-latest-v1",
    showBridge: true,
  },
};

export function normalizeLane(raw) {
  const id = String(raw || "pulse").toLowerCase();
  return LANE_IDS.includes(id) ? id : "pulse";
}
