/** Lane copy for the up/down board (Pulse · ETH · Bridge). */
export const LANE_IDS = ["pulse", "eth", "bridge"];

export const LANE_META = {
  pulse: {
    id: "pulse",
    title: "Pulse Heartbeats — PulseChain",
    sub: "Is PulseChain down — or just someone’s RPC?",
    verdictLabel: "Chain verdict",
    sharePrompt: "Reply when someone says “Pulse is down”",
    rpcHead: "Public RPCs",
    sideHead: "Explorer",
    sideHint: "Side signal — explorer outage ≠ chain halt",
    noteParts: [
      { strong: "UP" },
      {
        text: " means at least one public RPC answered chain 369 with a current block. A single dead gateway is not “PulseChain down.” This page checks from your browser. Not financial advice — public RPC / explorer signals only.",
      },
    ],
    probeModule: "./probe-pulse.js?v=15",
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
    rpcHead: "Public RPCs",
    sideHead: "Explorer",
    sideHint: "Side signal — explorer outage ≠ chain halt",
    noteParts: [
      { strong: "UP" },
      {
        text: " means at least one public RPC answered chain 1 with a current block. A single dead gateway is not “Ethereum down.” This page checks from your browser. Not financial advice — public RPC / explorer signals only.",
      },
    ],
    probeModule: "./probe-eth.js?v=15",
    historyKey: "pulse-eth-heartbeat-history-v1",
    latestKey: "pulse-eth-heartbeat-latest-v1",
    showBridge: false,
  },
  bridge: {
    id: "bridge",
    title: "Pulse Heartbeats — OmniBridge",
    sub: "Are the OmniBridge contracts answering?",
    verdictLabel: "Bridge verdict",
    sharePrompt: "Reply when someone says “the bridge is down”",
    rpcHead: "RPCs (ETH + Pulse)",
    sideHead: "Website",
    sideHint: "Site outage ≠ bridge halt — contracts can still answer",
    noteParts: [
      { strong: "UP" },
      {
        text: " means both sides’ validator contracts returned a valid set. A dead public RPC is not by itself “the OmniBridge is dead.” This page checks from your browser. Not financial advice — contract signals only.",
      },
    ],
    probeModule: "./probe-bridge.js?v=15",
    historyKey: "pulse-bridge-heartbeat-history-v1",
    latestKey: "pulse-bridge-heartbeat-latest-v1",
    showBridge: true,
  },
};

export function normalizeLane(raw) {
  const id = String(raw || "pulse").toLowerCase();
  return LANE_IDS.includes(id) ? id : "pulse";
}
