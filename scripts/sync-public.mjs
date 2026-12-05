#!/usr/bin/env node
/** Copy lib probe modules into public/ for GitHub Pages browser probes. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lib = path.join(root, "lib");
const pub = path.join(root, "public");

const copies = [
  ["probe-pulse.mjs", "probe-pulse.js"],
  ["probe-eth.mjs", "probe-eth.js"],
  ["probe-bridge.mjs", "probe-bridge.js"],
  ["probe-pulse.mjs", "probe-core.js"],
];

fs.copyFileSync(path.join(root, "config.json"), path.join(pub, "config.json"));

for (const [from, to] of copies) {
  fs.copyFileSync(path.join(lib, from), path.join(pub, to));
}

console.log(
  JSON.stringify(
    {
      ok: true,
      copied: copies.map(([, to]) => to),
      config: "public/config.json",
    },
    null,
    2
  )
);
