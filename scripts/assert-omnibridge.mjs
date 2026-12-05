#!/usr/bin/env node
/** Fail if viz OmniBridge addresses drift from config.json bridge lane. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cfg = JSON.parse(fs.readFileSync(path.join(root, "config.json"), "utf8"));
const bridge = cfg.lanes?.bridge;
if (!bridge?.eth?.contracts || !bridge?.pls?.contracts) {
  console.error("config.lanes.bridge.contracts missing");
  process.exit(1);
}

const omnibridgeTs = fs.readFileSync(
  path.join(root, "viz", "src", "config", "omnibridge.ts"),
  "utf8"
);

const keys = ["tokenMediator", "plsMediator", "amb", "validators"];
const fails = [];

for (const side of ["eth", "pls"]) {
  for (const key of keys) {
    const want = String(bridge[side].contracts[key] || "").toLowerCase();
    if (!want) {
      fails.push(`missing config ${side}.${key}`);
      continue;
    }
    if (!omnibridgeTs.toLowerCase().includes(want)) {
      fails.push(`viz omnibridge.ts missing ${side}.${key}=${want}`);
    }
  }
}

if (fails.length) {
  console.error(JSON.stringify({ ok: false, fails }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ ok: true, checked: keys.length * 2 }, null, 2));
