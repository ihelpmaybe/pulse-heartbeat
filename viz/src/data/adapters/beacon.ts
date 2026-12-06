/**
 * Consensus / validator-set reader.
 *
 * Study / wrap later (heavy hosts — don’t invent an explorer):
 * - gobitfly/eth2-beaconchain-explorer (GPL) — beaconcha.in stack
 * - ethstakersclub/ethstakersclub (MIT)
 * - kilnfi/eth-validator-watcher (MIT) — Prometheus watcher, not a viz face
 *
 * Default public beacon HTTP bases are pinned below (CORS-checked for
 * ihelpmaybe.github.io). Override with VITE_*_BEACON_URL when needed.
 * Active-set owner clusters still need an indexed explorer — until then
 * live = beacon reachable + head slot, not fake owner theater.
 */
import type { ChainValidatorSnapshot } from "../types";

/** Public Pulse consensus HTTP (Lighthouse-Pulse). CORS allows Pages origin. */
export const DEFAULT_PLS_BEACON = "https://rpc-beacon.pulsechain.com";
/** Public Ethereum consensus HTTP (Lodestar). CORS *. */
export const DEFAULT_ETH_BEACON = "https://lodestar-mainnet.chainsafe.io";

const PULSE_BEACON = (
  import.meta.env.VITE_PLS_BEACON_URL || DEFAULT_PLS_BEACON
).replace(/\/$/, "");
const ETH_BEACON = (
  import.meta.env.VITE_ETH_BEACON_URL || DEFAULT_ETH_BEACON
).replace(/\/$/, "");

type BeaconReach = {
  headSlot: string | null;
  note: string;
};

async function fetchBeaconReach(base: string): Promise<BeaconReach | null> {
  try {
    const res = await fetch(`${base}/eth/v1/node/syncing`, {
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      data?: { head_slot?: string; is_syncing?: boolean };
    };
    const headSlot = body?.data?.head_slot ?? null;
    const syncing = body?.data?.is_syncing === true;
    const slotBit = headSlot != null ? ` · head slot ${headSlot}` : "";
    const syncBit = syncing ? " · still syncing" : "";
    return {
      headSlot,
      note: `Beacon live at ${base}${slotBit}${syncBit} — owner clusters need an indexed explorer`,
    };
  } catch {
    return null;
  }
}

export async function fetchPulseValidatorSnapshot(): Promise<ChainValidatorSnapshot | null> {
  if (!PULSE_BEACON) return null;
  const reach = await fetchBeaconReach(PULSE_BEACON);
  if (!reach) return null;
  return {
    chain: "pls",
    active: null,
    owners: null,
    clusters: [],
    participationPct: null,
    source: "live",
    note: reach.note,
  };
}

export async function fetchEthValidatorSnapshot(): Promise<ChainValidatorSnapshot | null> {
  if (!ETH_BEACON) return null;
  const reach = await fetchBeaconReach(ETH_BEACON);
  if (!reach) return null;
  return {
    chain: "eth",
    active: null,
    owners: null,
    clusters: [],
    participationPct: null,
    source: "live",
    note: reach.note,
  };
}
