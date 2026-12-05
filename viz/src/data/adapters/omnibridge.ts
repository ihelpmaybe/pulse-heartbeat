/**
 * OmniBridge live reads — patterns from omni/tokenbridge (+ ALM / tokenbridge-monitor),
 * addresses from official Pulse bridge / desk omnibridgeTx.
 *
 * Not hosting the Go indexer; thin viem getLogs + BridgeValidators view calls.
 */
import {
  formatUnits,
  parseAbiItem,
  type Address,
  type PublicClient,
} from "viem";
import { ethClient, plsClient } from "../../config/clients";
import { OMNI, tokenMeta } from "../../config/omnibridge";
import type { BridgeDirection, BridgeTransfer, BridgeValidator } from "../types";

const bridgingInitiated = parseAbiItem(
  "event TokensBridgingInitiated(address indexed token, address indexed sender, uint256 value, bytes32 indexed messageId)",
);
const tokensBridged = parseAbiItem(
  "event TokensBridged(address indexed token, address indexed recipient, uint256 value, bytes32 indexed messageId)",
);

type BridgeLog = {
  args: { token?: Address; value?: bigint };
  transactionHash?: `0x${string}` | null;
  logIndex?: number | null;
  blockNumber?: bigint | null;
};

const bridgeValidatorsAbi = [
  {
    type: "function",
    name: "validatorList",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address[]" }],
  },
  {
    type: "function",
    name: "requiredSignatures",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "validatorCount",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
] as const;

const LOOKBACK = 4_000n;
const LIMIT = 24;

type Side = "eth" | "pls";

function shortAddr(a: string): string {
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

function toTransfer(
  log: BridgeLog,
  direction: BridgeDirection,
  status: BridgeTransfer["status"],
): BridgeTransfer | null {
  const token = log.args.token;
  const value = log.args.value;
  if (!token || value == null || !log.transactionHash) return null;
  const meta = tokenMeta(token);
  const amount = Number(formatUnits(value, meta.decimals));
  const usd =
    meta.usdHint != null ? Number((amount * meta.usdHint).toFixed(2)) : amount;
  return {
    id: `${log.transactionHash}-${log.logIndex}`,
    direction,
    symbol: meta.symbol,
    amount: Number(amount.toPrecision(6)),
    usd,
    txHash: shortAddr(log.transactionHash),
    at: Date.now(), // refined below when we have block timestamps
    status,
  };
}

async function stampTimes(
  client: PublicClient,
  logs: BridgeLog[],
  transfers: BridgeTransfer[],
): Promise<void> {
  const blocks = [
    ...new Set(
      logs
        .map((l) => l.blockNumber)
        .filter((b): b is bigint => typeof b === "bigint"),
    ),
  ].slice(0, 12);

  const stamps = await Promise.all(
    blocks.map(async (bn) => {
      try {
        const block = await client.getBlock({ blockNumber: bn });
        return [bn.toString(), Number(block.timestamp) * 1000] as const;
      } catch {
        return [bn.toString(), Date.now()] as const;
      }
    }),
  );
  const map = Object.fromEntries(stamps);
  transfers.forEach((t, i) => {
    const bn = logs[i]?.blockNumber;
    if (bn != null && map[bn.toString()] != null) t.at = map[bn.toString()]!;
  });
}

async function fetchSideTransfers(side: Side): Promise<BridgeTransfer[]> {
  const client = side === "eth" ? ethClient : plsClient;
  const mediators =
    side === "eth"
      ? [OMNI.eth.tokenMediator, OMNI.eth.plsMediator]
      : [OMNI.pls.tokenMediator, OMNI.pls.plsMediator];

  const latest = await client.getBlockNumber();
  const fromBlock = latest > LOOKBACK ? latest - LOOKBACK : 0n;

  const [initiated, bridged] = await Promise.all([
    client.getLogs({
      address: mediators,
      event: bridgingInitiated,
      fromBlock,
      toBlock: latest,
    }),
    client.getLogs({
      address: mediators,
      event: tokensBridged,
      fromBlock,
      toBlock: latest,
    }),
  ]);

  // ETH foreign: Initiated = eth→pls, Bridged = pls→eth
  // PLS home: Initiated = pls→eth, Bridged = eth→pls
  const out: { log: BridgeLog; transfer: BridgeTransfer }[] = [];
  for (const log of initiated) {
    const direction: BridgeDirection =
      side === "eth" ? "eth_to_pls" : "pls_to_eth";
    const t = toTransfer(log as BridgeLog, direction, "pending");
    if (t) out.push({ log: log as BridgeLog, transfer: t });
  }
  for (const log of bridged) {
    const direction: BridgeDirection =
      side === "eth" ? "pls_to_eth" : "eth_to_pls";
    const t = toTransfer(log as BridgeLog, direction, "done");
    if (t) out.push({ log: log as BridgeLog, transfer: t });
  }

  out.sort((a, b) => {
    const ba = a.log.blockNumber ?? 0n;
    const bb = b.log.blockNumber ?? 0n;
    if (ba === bb) return Number((b.log.logIndex ?? 0) - (a.log.logIndex ?? 0));
    return ba > bb ? -1 : 1;
  });

  const sliced = out.slice(0, LIMIT);
  const transfers = sliced.map((x) => x.transfer);
  await stampTimes(
    client,
    sliced.map((x) => x.log),
    transfers,
  );
  return transfers;
}

export async function fetchOmniBridgeTransfers(opts?: {
  limit?: number;
}): Promise<BridgeTransfer[]> {
  const limit = opts?.limit ?? LIMIT;
  const settled = await Promise.allSettled([
    fetchSideTransfers("eth"),
    fetchSideTransfers("pls"),
  ]);

  const merged: BridgeTransfer[] = [];
  for (const s of settled) {
    if (s.status === "fulfilled") merged.push(...s.value);
  }

  merged.sort((a, b) => b.at - a.at);

  // Dedupe by id
  const seen = new Set<string>();
  const unique: BridgeTransfer[] = [];
  for (const t of merged) {
    if (seen.has(t.id)) continue;
    seen.add(t.id);
    unique.push(t);
    if (unique.length >= limit) break;
  }
  return unique;
}

export async function fetchOmniBridgeValidators(): Promise<{
  validators: BridgeValidator[];
  requiredSignatures: number | null;
}> {
  // Prefer ETH foreign validator list (same 8-of set as home in practice).
  const tries: { client: PublicClient; address: Address }[] = [
    { client: ethClient, address: OMNI.eth.validators },
    { client: plsClient, address: OMNI.pls.validators },
  ];

  for (const try_ of tries) {
    try {
      const [list, required] = await Promise.all([
        try_.client.readContract({
          address: try_.address,
          abi: bridgeValidatorsAbi,
          functionName: "validatorList",
        }),
        try_.client.readContract({
          address: try_.address,
          abi: bridgeValidatorsAbi,
          functionName: "requiredSignatures",
        }),
      ]);

      const now = Date.now();
      const validators: BridgeValidator[] = list.map((address, index) => ({
        index,
        address: shortAddr(address),
        online: true, // list membership = authorized; ALM-style online needs oracle heartbeats
        lastSeenMs: now,
        affirmations: 0,
      }));
      return {
        validators,
        requiredSignatures: Number(required),
      };
    } catch {
      // try next chain
    }
  }

  return { validators: [], requiredSignatures: null };
}

export async function fetchChainGasGwei(): Promise<{
  eth: number | null;
  pls: number | null;
}> {
  const [eth, pls] = await Promise.allSettled([
    ethClient.getGasPrice(),
    plsClient.getGasPrice(),
  ]);
  return {
    eth:
      eth.status === "fulfilled"
        ? Number((Number(eth.value) / 1e9).toFixed(2))
        : null,
    pls:
      pls.status === "fulfilled"
        ? Number((Number(pls.value) / 1e9).toFixed(0))
        : null,
  };
}
