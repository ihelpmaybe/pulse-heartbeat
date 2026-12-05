export const PLS = {
  id: 369,
  name: "PulseChain",
  short: "PLS",
  color: "#6ef0c8",
  rpc: import.meta.env.VITE_PLS_RPC || "https://rpc.pulsechain.com",
} as const;

export const ETH = {
  id: 1,
  name: "Ethereum",
  short: "ETH",
  color: "#8ea8ff",
  rpc: import.meta.env.VITE_ETH_RPC || "https://ethereum.publicnode.com",
} as const;

/** OmniBridge-style validator set size (Pulse official bridge). */
export const BRIDGE_VALIDATOR_SLOTS = 8;

export const DEFILLAMA_BRIDGE_SLUG =
  import.meta.env.VITE_DEFILLAMA_BRIDGE || "pulsechain-bridge";
