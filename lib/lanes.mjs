/**
 * Heartbeat suite lanes — Pulse chain · ETH chain · OmniBridge.
 */
import path from "node:path";
import * as pulse from "./probe-pulse.mjs";
import * as eth from "./probe-eth.mjs";
import * as bridge from "./probe-bridge.mjs";

export const LANE_IDS = ["pulse", "eth", "bridge"];

const PROBES = {
  pulse,
  eth,
  bridge,
};

export function normalizeLane(raw) {
  const id = String(raw || "pulse").toLowerCase();
  return LANE_IDS.includes(id) ? id : "pulse";
}

export function laneDataDir(rootDataDir, laneId) {
  return path.join(rootDataDir, normalizeLane(laneId));
}

/**
 * @param {object} rootConfig full config.json
 * @param {string} laneId
 */
export function loadLane(rootConfig, laneId) {
  const id = normalizeLane(laneId);
  const rawLane = rootConfig?.lanes?.[id];
  if (!rawLane || typeof rawLane !== "object") {
    throw new Error(`Missing config.lanes.${id}`);
  }
  const probe = PROBES[id];
  return {
    id,
    config: probe.loadConfig(rawLane),
    runProbe: probe.runProbe,
  };
}

export function loadAllLanes(rootConfig) {
  return LANE_IDS.map((id) => loadLane(rootConfig, id));
}
