#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LANE_IDS, laneDataDir, loadLane, normalizeLane } from "./lib/lanes.mjs";
import { appendSample, readLatest, ensureDataDir } from "./lib/history.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = __dirname;
const dataRoot = path.join(root, "data");
const rawConfig = JSON.parse(fs.readFileSync(path.join(root, "config.json"), "utf8"));
const historyMax = rawConfig.historyMaxSamples ?? 50_000;

const only = process.argv[2] ? normalizeLane(process.argv[2]) : null;
const ids = only ? [only] : LANE_IDS;

const out = [];
for (const id of ids) {
  const lane = loadLane(rawConfig, id);
  const dir = laneDataDir(dataRoot, id);
  ensureDataDir(dir);
  const previous = readLatest(dir);
  const sample = await lane.runProbe(lane.config, previous);
  const { summary } = appendSample(dir, sample, historyMax);
  out.push({
    lane: id,
    verdict: sample.verdict,
    headBlock: sample.headBlock,
    reachable: sample.rpc ? `${sample.rpc.reachable}/${sample.rpc.total}` : null,
    shareLine: sample.shareLine,
    chainUptime24h: summary.chainUptime.h24,
  });
}

console.log(JSON.stringify(only ? out[0] : out, null, 2));
