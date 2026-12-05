import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { appendSample, computeSummary, ensureDataDir, readLatest } from "../lib/history.mjs";

test("appendSample tolerates missing rpc and writes summary", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hb-hist-"));
  ensureDataDir(dir);
  const sample = {
    checkedAt: new Date().toISOString(),
    verdict: "UP",
    headBlock: 12,
    bridge: { ethOk: true, plsOk: false },
  };
  const { compact, summary } = appendSample(dir, sample, 100);
  assert.equal(compact.verdict, "UP");
  assert.equal(compact.total, 0);
  assert.equal(compact.ethOk, true);
  assert.ok(summary.sampleCount >= 1);
  assert.equal(readLatest(dir).verdict, "UP");
  assert.ok(computeSummary(dir).chainUptime);
});
