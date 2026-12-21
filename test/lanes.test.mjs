import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LANE_IDS, loadLane, normalizeLane } from "../lib/lanes.mjs";
import * as pulse from "../lib/probe-pulse.mjs";
import * as eth from "../lib/probe-eth.mjs";
import * as bridge from "../lib/probe-bridge.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const raw = JSON.parse(fs.readFileSync(path.join(root, "config.json"), "utf8"));

test("normalizeLane falls back to pulse", () => {
  assert.equal(normalizeLane("pulse"), "pulse");
  assert.equal(normalizeLane("ETH"), "eth");
  assert.equal(normalizeLane("bridge"), "bridge");
  assert.equal(normalizeLane("nope"), "pulse");
  assert.equal(normalizeLane(""), "pulse");
});

test("config has all three lanes", () => {
  for (const id of LANE_IDS) {
    assert.ok(raw.lanes?.[id], `missing lanes.${id}`);
  }
});

test("loadLane returns runnable probes", () => {
  for (const id of LANE_IDS) {
    const lane = loadLane(raw, id);
    assert.equal(lane.id, id);
    assert.equal(typeof lane.runProbe, "function");
    assert.ok(lane.config);
  }
});

test("pulse loadConfig defaults chain 369", () => {
  const c = pulse.loadConfig(raw.lanes.pulse);
  assert.equal(c.chainId, 369);
  assert.ok(c.endpoints.length >= 1);
});

test("eth loadConfig defaults chain 1", () => {
  const c = eth.loadConfig(raw.lanes.eth);
  assert.equal(c.chainId, 1);
  assert.ok(c.endpoints.length >= 1);
});

test("bridge loadConfig has dual contracts", () => {
  const c = bridge.loadConfig(raw.lanes.bridge);
  assert.ok(c.eth.contracts.validators);
  assert.ok(c.pls.contracts.validators);
  assert.equal(c.eth.chainId, 1);
  assert.equal(c.pls.chainId, 369);
});

test("browser probes skip dead or CORS-blocked HTML targets", () => {
  const pulseUrls = [
    ...(raw.lanes.pulse.endpoints || []).map((e) => e.url),
    ...(raw.lanes.pulse.explorers || []).map((e) => e.url),
  ].join(" ");
  const ethKinds = (raw.lanes.eth.explorers || []).map((e) => e.kind);
  const ethUrls = [
    ...(raw.lanes.eth.endpoints || []).map((e) => e.url),
    ...(raw.lanes.eth.explorers || []).map((e) => e.url),
  ].join(" ");
  assert.equal(pulseUrls.includes("rpc.pulsechainstats.com"), false);
  assert.equal(pulseUrls.includes("rpc.lite.projectpi.xyz"), false);
  assert.equal(pulseUrls.includes("https://scan.pulsechain.com/"), false);
  assert.equal(
    (raw.lanes.bridge.pls.endpoints || []).some((e) => String(e.url).includes("projectpi.xyz")),
    false
  );
  assert.equal(ethUrls.includes("https://etherscan.io/"), false);
  assert.equal(ethUrls.includes("https://beaconcha.in/"), false);
  assert.equal(ethUrls.includes("eth.llamarpc.com"), false);
  assert.equal(ethUrls.includes("rpc.ankr.com"), false);
  assert.ok(ethKinds.every((k) => k !== "http"));
  assert.deepEqual(raw.lanes.bridge.sides || [], []);
});

test("pulse probe returns verdict shape (live network)", async () => {
  const config = pulse.loadConfig(raw.lanes.pulse);
  const sample = await pulse.runProbe(config, null);
  assert.ok(["UP", "DEGRADED", "DOWN"].includes(sample.verdict));
  assert.ok(sample.checkedAt);
  assert.ok(sample.shareLine);
  assert.ok(sample.rpc);
  assert.equal(typeof sample.rpc.total, "number");
});

test("eth probe returns verdict shape (live network)", async () => {
  const config = eth.loadConfig(raw.lanes.eth);
  const sample = await eth.runProbe(config, null);
  assert.ok(["UP", "DEGRADED", "DOWN"].includes(sample.verdict));
  assert.equal(sample.chainId, 1);
});

test("bridge probe returns bridge fields (live network)", async () => {
  const config = bridge.loadConfig(raw.lanes.bridge);
  const sample = await bridge.runProbe(config, null);
  assert.ok(["UP", "DEGRADED", "DOWN"].includes(sample.verdict));
  assert.ok(sample.bridge);
  assert.equal(typeof sample.bridge.ethOk, "boolean");
  assert.equal(typeof sample.bridge.plsOk, "boolean");
});
