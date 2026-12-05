export type BridgeDirection = "pls_to_eth" | "eth_to_pls";

export type BridgeTransfer = {
  id: string;
  direction: BridgeDirection;
  symbol: string;
  amount: number;
  usd: number;
  txHash: string;
  at: number; // unix ms
  status: "pending" | "relayed" | "done";
};

export type BridgeValidator = {
  index: number;
  address: string;
  online: boolean;
  lastSeenMs: number;
  affirmations: number;
};

export type BridgeSnapshot = {
  tvlUsd: number | null;
  volumeInUsd24h: number | null;
  volumeOutUsd24h: number | null;
  avgMinutes: number | null;
  gasGweiEth: number | null;
  gasGweiPls: number | null;
  validators: BridgeValidator[];
  transfers: BridgeTransfer[];
  source: "mock" | "live" | "mixed";
  note?: string;
};

export type ValidatorOwnerCluster = {
  owner: string;
  count: number;
  label?: string;
};

export type ChainValidatorSnapshot = {
  chain: "pls" | "eth";
  active: number | null;
  owners: number | null;
  clusters: ValidatorOwnerCluster[];
  participationPct: number | null;
  source: "mock" | "live" | "mixed";
  note?: string;
};
