import type { BridgeSnapshot, BridgeTransfer, BridgeValidator } from "../types";
import { BRIDGE_VALIDATOR_SLOTS } from "../../config/chains";

const SYMBOLS = ["WETH", "DAI", "USDC", "USDT", "HEX", "PLSX"] as const;

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function makeTransfer(i: number, now: number): BridgeTransfer {
  const direction = Math.random() > 0.45 ? "eth_to_pls" : "pls_to_eth";
  const symbol = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]!;
  const usd = rand(80, 42000);
  const amount =
    symbol === "WETH" || symbol === "HEX" ? usd / rand(1800, 3500) : usd * rand(0.98, 1.02);
  return {
    id: `mock-${now}-${i}`,
    direction,
    symbol,
    amount: Number(amount.toFixed(4)),
    usd: Number(usd.toFixed(2)),
    txHash: `0x${Array.from({ length: 8 }, () =>
      Math.floor(Math.random() * 16).toString(16),
    ).join("")}…`,
    at: now - i * rand(8_000, 90_000),
    status: i === 0 ? "pending" : i < 3 ? "relayed" : "done",
  };
}

function makeValidators(now: number): BridgeValidator[] {
  return Array.from({ length: BRIDGE_VALIDATOR_SLOTS }, (_, index) => {
    const online = Math.random() > 0.08;
    return {
      index,
      address: `0xVal${index.toString().padStart(2, "0")}…${(10 + index).toString(16)}`,
      online,
      lastSeenMs: online ? now - rand(1_000, 40_000) : now - rand(120_000, 600_000),
      affirmations: Math.floor(rand(40, 900)),
    };
  });
}

export function buildMockBridgeSnapshot(partial?: Partial<BridgeSnapshot>): BridgeSnapshot {
  const now = Date.now();
  const transfers = Array.from({ length: 14 }, (_, i) => makeTransfer(i, now));
  const validators = makeValidators(now);
  return {
    tvlUsd: 48_200_000,
    volumeInUsd24h: 1_120_000,
    volumeOutUsd24h: 890_000,
    avgMinutes: 18.4,
    gasGweiEth: 12.2,
    gasGweiPls: 245_000,
    validators,
    transfers,
    source: "mock",
    note: "Mock theater — swap feeds/bridgeFeed to live adapters",
    ...partial,
  };
}
