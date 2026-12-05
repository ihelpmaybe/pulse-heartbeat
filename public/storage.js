import { LANE_META, normalizeLane } from "./lane-meta.js";

function metaFor(laneId) {
  return LANE_META[normalizeLane(laneId)];
}

export function readLocalHistory(laneId) {
  const key = metaFor(laneId).historyKey;
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

export function writeLocalHistory(samples, laneId) {
  const key = metaFor(laneId).historyKey;
  localStorage.setItem(key, JSON.stringify(samples.slice(-5000)));
}

export function appendLocalSample(sample, laneId) {
  const meta = metaFor(laneId);
  const compact = {
    at: sample.checkedAt,
    verdict: sample.verdict,
    headBlock: sample.plsHeadBlock ?? sample.headBlock,
    reachable: sample.rpc?.reachable ?? sample.rpc?.healthy,
    healthy: sample.rpc?.healthy,
    total: sample.rpc?.total,
    ethOk: sample.bridge?.ethOk ?? null,
    plsOk: sample.bridge?.plsOk ?? null,
  };
  const samples = readLocalHistory(laneId);
  samples.push(compact);
  writeLocalHistory(samples, laneId);
  localStorage.setItem(meta.latestKey, JSON.stringify(sample));
  return samples;
}

export function readLatestSample(laneId) {
  try {
    return JSON.parse(localStorage.getItem(metaFor(laneId).latestKey) || "null");
  } catch {
    return null;
  }
}

export function uptimePct(samples, windowMs) {
  const cutoff = Date.now() - windowMs;
  const inWin = samples.filter((s) => {
    const t = Date.parse(s.at);
    return Number.isFinite(t) && t >= cutoff;
  });
  if (!inWin.length) return null;
  const ok = inWin.filter((s) => s.verdict === "UP" || s.verdict === "DEGRADED").length;
  return Math.round((ok / inWin.length) * 10000) / 100;
}

export function gatewayPct(samples, windowMs) {
  const cutoff = Date.now() - windowMs;
  const inWin = samples.filter((s) => {
    const t = Date.parse(s.at);
    return Number.isFinite(t) && t >= cutoff && s.total > 0;
  });
  if (!inWin.length) return null;
  const ratios = inWin.map((s) => (s.reachable ?? s.healthy) / s.total);
  const avg = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  return Math.round(avg * 10000) / 100;
}

export function localSummary(samples) {
  const day = 86_400_000;
  return {
    sampleCount: samples.length,
    firstAt: samples[0]?.at ?? null,
    lastAt: samples[samples.length - 1]?.at ?? null,
    chainUptime: {
      h24: uptimePct(samples, day),
      d7: uptimePct(samples, 7 * day),
      d30: uptimePct(samples, 30 * day),
    },
    avgGatewayHealth: {
      h24: gatewayPct(samples, day),
      d7: gatewayPct(samples, 7 * day),
      d30: gatewayPct(samples, 30 * day),
    },
    recent: samples.slice(-96),
  };
}
