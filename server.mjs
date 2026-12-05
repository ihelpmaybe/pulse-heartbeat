#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LANE_IDS, laneDataDir, loadAllLanes, loadLane, normalizeLane } from "./lib/lanes.mjs";
import {
  appendSample,
  computeSummary,
  ensureDataDir,
  readLatest,
  readSamples,
} from "./lib/history.mjs";
import { loadProjectsMenu } from "./lib/projects-menu.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = __dirname;
const publicDir = path.join(root, "public");
const dataRoot = path.join(root, "data");
const PORT = Number(process.env.PORT || 8787);

const rawConfig = JSON.parse(fs.readFileSync(path.join(root, "config.json"), "utf8"));
const intervalMs = rawConfig.probeIntervalMs ?? 60_000;
const historyMax = rawConfig.historyMaxSamples ?? 50_000;
const projectsCfgPath = path.join(root, "projects.json");
const projectsExamplePath = path.join(root, "projects.example.json");

const lanes = loadAllLanes(rawConfig);
for (const lane of lanes) {
  ensureDataDir(laneDataDir(dataRoot, lane.id));
}

function readProjectsCfg() {
  for (const p of [projectsCfgPath, projectsExamplePath]) {
    try {
      if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, "utf8"));
    } catch {
      /* try next */
    }
  }
  return {};
}

/** @type {Record<string, { probing: boolean, lastError: string|null, inFlight: Promise<object|null>|null }>} */
const state = Object.fromEntries(
  LANE_IDS.map((id) => [id, { probing: false, lastError: null, inFlight: null }])
);

async function tickLane(laneId, _force = false) {
  const id = normalizeLane(laneId);
  const st = state[id];
  if (st.inFlight) return st.inFlight;
  st.probing = true;
  st.inFlight = (async () => {
    try {
      const lane = loadLane(rawConfig, id);
      const dir = laneDataDir(dataRoot, id);
      const previous = readLatest(dir);
      const sample = await lane.runProbe(lane.config, previous);
      appendSample(dir, sample, historyMax);
      st.lastError = null;
      return sample;
    } catch (err) {
      st.lastError = String(err?.message || err);
      console.error(`[probe:${id}]`, st.lastError);
      return null;
    } finally {
      st.probing = false;
      st.inFlight = null;
    }
  })();
  return st.inFlight;
}

async function tickAll() {
  await Promise.all(LANE_IDS.map((id) => tickLane(id, false)));
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
  });
  res.end(body);
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404).end("Not found");
      return;
    }
    res.writeHead(200, { "content-type": type, "cache-control": "no-cache" });
    res.end(buf);
  });
}

function livePayload(laneId) {
  const id = normalizeLane(laneId);
  const dir = laneDataDir(dataRoot, id);
  const st = state[id];
  return {
    ok: true,
    lane: id,
    lanes: LANE_IDS,
    probing: st.probing,
    lastError: st.lastError,
    intervalMs,
    sample: readLatest(dir),
    summary: computeSummary(dir),
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const p = url.pathname;
  const lane = normalizeLane(url.searchParams.get("lane"));

  if (p === "/api/live") {
    const force = url.searchParams.get("force") === "1";
    const dir = laneDataDir(dataRoot, lane);
    let latest = readLatest(dir);
    const age = latest?.checkedAt ? Date.now() - Date.parse(latest.checkedAt) : Infinity;
    if (force || !latest || age > intervalMs) {
      await tickLane(lane, true);
      latest = readLatest(dir);
    }
    return sendJson(res, 200, livePayload(lane));
  }

  if (p === "/api/history") {
    const hours = Number(url.searchParams.get("hours") || 24);
    const sinceMs = Date.now() - hours * 3_600_000;
    const dir = laneDataDir(dataRoot, lane);
    return sendJson(res, 200, {
      ok: true,
      lane,
      samples: readSamples(dir, { sinceMs, limit: 5000 }),
      summary: computeSummary(dir),
    });
  }

  if (p === "/api/probe" && req.method === "POST") {
    const sample = await tickLane(lane, true);
    const dir = laneDataDir(dataRoot, lane);
    return sendJson(res, 200, {
      ok: !!sample,
      lane,
      sample,
      summary: computeSummary(dir),
    });
  }

  if (p === "/api/lanes") {
    return sendJson(res, 200, {
      ok: true,
      lanes: LANE_IDS.map((id) => {
        const dir = laneDataDir(dataRoot, id);
        const sample = readLatest(dir);
        return {
          id,
          verdict: sample?.verdict ?? null,
          checkedAt: sample?.checkedAt ?? null,
          probing: state[id].probing,
          lastError: state[id].lastError,
        };
      }),
    });
  }

  if (p === "/api/projects") {
    return sendJson(res, 200, loadProjectsMenu(root, readProjectsCfg));
  }

  let filePath = path.join(publicDir, p === "/" ? "index.html" : p);
  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(publicDir, "index.html");
  }
  sendFile(res, filePath);
});

await tickAll();
setInterval(() => {
  tickAll().catch(() => {});
}, intervalMs);

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Pulse Heartbeats → http://127.0.0.1:${PORT}/`);
  console.log(`Lanes: ${LANE_IDS.join(" · ")} · every ${Math.round(intervalMs / 1000)}s · data → ${dataRoot}`);
});
