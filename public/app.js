import { LANE_IDS, LANE_META, normalizeLane } from "./lane-meta.js?v=15";
import { clearEl } from "./dom.js";
import {
  appendLocalSample,
  localSummary,
  readLatestSample,
  readLocalHistory,
} from "./storage.js";
import { createRenderGate, safeHref } from "./safe.js";
import { applyLaneChrome, paintTabVerdict, renderPayload } from "./render.js?v=17";

const $ = (id) => document.getElementById(id);
const INTERVAL_MS = 60_000;
const renderGate = createRenderGate();

/** @type {"server"|"pages"|null} */
let mode = null;
/** @type {string} */
let activeLane = "pulse";

function metaFor(laneId = activeLane) {
  return LANE_META[normalizeLane(laneId)];
}

function toast(msg) {
  const el = $("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 1600);
}

function laneFromLocation() {
  const q = new URLSearchParams(location.search).get("lane");
  if (q) return normalizeLane(q);
  const hash = (location.hash || "").replace(/^#/, "").toLowerCase();
  if (LANE_IDS.includes(hash)) return hash;
  return "pulse";
}

function setLaneInUrl(laneId) {
  const id = normalizeLane(laneId);
  const url = new URL(location.href);
  url.searchParams.delete("lane");
  url.hash = id;
  history.replaceState(null, "", url.pathname + url.search + url.hash);
}

function pageLinkFor(laneId = activeLane) {
  const url = new URL(location.href);
  url.search = "";
  url.hash = normalizeLane(laneId);
  return url.toString();
}

async function detectMode() {
  if (mode) return mode;
  try {
    const res = await fetch("api/live?lane=pulse", { cache: "no-store" });
    if (res.ok) {
      mode = "server";
      return mode;
    }
  } catch {
    /* pages */
  }
  mode = "pages";
  return mode;
}

async function pagesLive(force, laneId = activeLane) {
  const meta = metaFor(laneId);
  let previous = readLatestSample(laneId);
  const age = previous?.checkedAt ? Date.now() - Date.parse(previous.checkedAt) : Infinity;
  if (!force && previous && age < INTERVAL_MS) {
    return {
      ok: true,
      lane: laneId,
      intervalMs: INTERVAL_MS,
      sample: previous,
      summary: localSummary(readLocalHistory(laneId)),
    };
  }

  const probeRes = await Promise.all([
    import(meta.probeModule),
    fetch("config.json", { cache: "no-store" }),
  ]);
  const { loadConfig, runProbe } = probeRes[0];
  const cfgRes = probeRes[1];
  if (!cfgRes.ok) throw new Error(`config.json HTTP ${cfgRes.status}`);
  const raw = await cfgRes.json();
  const laneRaw = raw?.lanes?.[laneId];
  if (!laneRaw) throw new Error(`config.lanes.${laneId} missing`);
  const config = loadConfig(laneRaw);
  const sample = await runProbe(config, previous);
  const samples = appendLocalSample(sample, laneId);
  return {
    ok: true,
    lane: laneId,
    intervalMs: INTERVAL_MS,
    sample,
    summary: localSummary(samples),
  };
}

async function loadLive(force = false, laneId = activeLane) {
  const m = await detectMode();
  if (m === "server") {
    const url = force ? `api/live?lane=${laneId}&force=1` : `api/live?lane=${laneId}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  return pagesLive(force, laneId);
}

async function runProbeNow(laneId = activeLane) {
  const m = await detectMode();
  if (m === "server") {
    const res = await fetch(`api/probe?lane=${laneId}`, { method: "POST" });
    if (!res.ok) throw new Error(`probe HTTP ${res.status}`);
    return loadLive(false, laneId);
  }
  return pagesLive(true, laneId);
}

async function refresh(force = false) {
  const token = renderGate.next();
  const lane = activeLane;
  try {
    const data = await loadLive(force, lane);
    if (!renderGate.isCurrent(token) || lane !== activeLane) return;
    renderPayload(data, mode);
  } catch (err) {
    if (!renderGate.isCurrent(token) || lane !== activeLane) return;
    $("verdictDetail").textContent = `Failed to load: ${err.message}`;
  }
}

async function refreshTabPills() {
  try {
    const m = await detectMode();
    if (m === "server") {
      const res = await fetch("api/lanes", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      for (const row of data.lanes || []) {
        paintTabVerdict(row.id, row.verdict);
      }
      return;
    }
    for (const id of LANE_IDS) {
      paintTabVerdict(id, readLatestSample(id)?.verdict || null);
    }
  } catch {
    /* ignore */
  }
}

async function switchLane(laneId) {
  activeLane = normalizeLane(laneId);
  setLaneInUrl(activeLane);
  applyLaneChrome(activeLane);
  $("verdictBig").textContent = "…";
  $("verdictDetail").textContent = "Loading…";
  await refresh(true);
  await refreshTabPills();
}

function setProjectsOpen(open) {
  const menu = $("projectsMenu");
  const btn = $("btnProjects");
  if (!menu || !btn) return;
  menu.hidden = !open;
  btn.setAttribute("aria-expanded", open ? "true" : "false");
}

function renderProjectItems(items) {
  const list = $("projectsList");
  clearEl(list);
  if (!items?.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No projects listed";
    list.appendChild(empty);
    return;
  }
  for (const p of items) {
    const a = document.createElement("a");
    a.href = safeHref(p.href);
    if (p.current) a.setAttribute("aria-current", "page");
    else if (a.href !== "#") {
      a.target = "_blank";
      a.rel = "noopener";
    }
    const name = document.createElement("span");
    name.className = "proj-name";
    name.textContent = p.name || "";
    const note = document.createElement("span");
    note.className = "proj-note";
    note.textContent = p.note || (p.source === "desk" ? "desk" : "");
    a.append(name, note);
    list.appendChild(a);
  }
}

async function loadProjects() {
  const list = $("projectsList");
  if (!list) return;
  try {
    const m = await detectMode();
    if (m === "server") {
      const res = await fetch("api/projects", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        renderProjectItems(data.items || []);
        return;
      }
    }
    const res = await fetch("projects-static.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderProjectItems(data.items || []);
  } catch {
    clearEl(list);
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Couldn’t load projects";
    list.appendChild(empty);
  }
}

$("btnCopy")?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("shareText")?.textContent || "");
    toast("Copied");
  } catch {
    toast("Copy failed");
  }
});

$("btnCopyPage")?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(pageLinkFor());
    toast("Page link copied");
  } catch {
    toast("Copy failed");
  }
});

$("btnProbe")?.addEventListener("click", async () => {
  const btn = $("btnProbe");
  btn.disabled = true;
  btn.textContent = "Checking…";
  try {
    const token = renderGate.next();
    const lane = activeLane;
    const data = await runProbeNow(lane);
    if (renderGate.isCurrent(token) && lane === activeLane) {
      renderPayload(data, mode);
      toast("Updated");
    }
    await refreshTabPills();
  } catch (err) {
    toast(err?.name === "AbortError" ? "Probe timed out" : err.message);
    await refresh(false);
  } finally {
    btn.disabled = false;
    btn.textContent = "Check now";
  }
});

$("laneTabs")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".lane-tab[data-lane]");
  if (!btn?.dataset?.lane) return;
  if (btn.dataset.lane === activeLane) return;
  switchLane(btn.dataset.lane);
});

$("laneTabs")?.addEventListener("keydown", (e) => {
  const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
  if (!keys.includes(e.key)) return;
  e.preventDefault();
  const i = LANE_IDS.indexOf(activeLane);
  let next = i;
  if (e.key === "ArrowLeft") next = (i - 1 + LANE_IDS.length) % LANE_IDS.length;
  if (e.key === "ArrowRight") next = (i + 1) % LANE_IDS.length;
  if (e.key === "Home") next = 0;
  if (e.key === "End") next = LANE_IDS.length - 1;
  const id = LANE_IDS[next];
  switchLane(id).then(() => document.getElementById(`tab-${id}`)?.focus());
});

$("suiteStrip")?.addEventListener("click", (e) => {
  const card = e.target.closest(".suite-card");
  if (!card?.dataset?.lane) return;
  if (card.dataset.lane === activeLane) return;
  switchLane(card.dataset.lane);
});

window.addEventListener("hashchange", () => {
  const next = laneFromLocation();
  if (next !== activeLane) switchLane(next);
});

$("btnProjects")?.addEventListener("click", (e) => {
  e.stopPropagation();
  const open = $("projectsMenu")?.hidden !== false;
  setProjectsOpen(open);
});

document.addEventListener("click", (e) => {
  const wrap = document.querySelector(".projects-wrap");
  if (!wrap || wrap.contains(e.target)) return;
  setProjectsOpen(false);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setProjectsOpen(false);
});

activeLane = laneFromLocation();
setLaneInUrl(activeLane);
applyLaneChrome(activeLane);

await loadProjects();
await refresh(true);
await refreshTabPills();
setInterval(() => refresh(false), 30_000);
setInterval(() => refreshTabPills(), 60_000);
