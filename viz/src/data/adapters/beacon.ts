/**
 * Consensus / validator-set reader.
 *
 * Study / wrap later (heavy hosts — don’t invent an explorer):
 * - gobitfly/eth2-beaconchain-explorer (GPL) — beaconcha.in stack
 * - ethstakersclub/ethstakersclub (MIT)
 * - kilnfi/eth-validator-watcher (MIT) — Prometheus watcher, not a viz face
 *
 * Pulse public beacon HTTP is uneven; until a stable endpoint is pinned,
 * return null and let the feed keep mock theater + live note.
 */
import type { ChainValidatorSnapshot } from "../types";

/** Optional override, e.g. a Lighthouse/Prysm HTTP base. */
const PULSE_BEACON = import.meta.env.VITE_PLS_BEACON_URL?.replace(/\/$/, "");
const ETH_BEACON = import.meta.env.VITE_ETH_BEACON_URL?.replace(/\/$/, "");

async function fetchBeaconHeadCount(
  base: string,
): Promise<Partial<ChainValidatorSnapshot> | null> {
  try {
    // Standard beacon API: /eth/v1/beacon/states/head/validators?status=active_ongoing
    // Many public nodes refuse huge payloads — try only count via syncing / finality first.
    const res = await fetch(`${base}/eth/v1/node/syncing`, {
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return null;
    // Presence = node is reachable; full validator set needs indexed explorer.
    return {
      note: `Beacon node reachable at ${base} — wire indexed explorer for active-set counts`,
      source: "live",
    };
  } catch {
    return null;
  }
}

export async function fetchPulseValidatorSnapshot(): Promise<ChainValidatorSnapshot | null> {
  if (!PULSE_BEACON) return null;
  const partial = await fetchBeaconHeadCount(PULSE_BEACON);
  if (!partial) return null;
  return {
    chain: "pls",
    active: null,
    owners: null,
    clusters: [],
    participationPct: null,
    source: "live",
    note: partial.note,
  };
}

export async function fetchEthValidatorSnapshot(): Promise<ChainValidatorSnapshot | null> {
  if (!ETH_BEACON) return null;
  const partial = await fetchBeaconHeadCount(ETH_BEACON);
  if (!partial) return null;
  return {
    chain: "eth",
    active: null,
    owners: null,
    clusters: [],
    participationPct: null,
    source: "live",
    note: partial.note,
  };
}
