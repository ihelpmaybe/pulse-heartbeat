const $ = (id) => document.getElementById(id);
const HISTORY_KEY = "pulse-heartbeat-history-v1";
const LATEST_KEY = "pulse-heartbeat-latest-v1";
const INTERVAL_MS = 60_000;

/** @type {"server"|"pages"|null} */
let mode = null;

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 1600);
}

function fmtBlock(n) {
  if (n == null) return "—";
  return Number(n).toLocaleString();
}

function fmtPct(n) {
  if (n == null) return "—";
  return `${n.toFixed(2)}%`;
}

function fmtTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function readLocalHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeLocalHistory(samples) {
  const trimmed = samples.slice(-5000);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
}

function appendLocalSample(sample) {
  const compact = {
    at: sample.checkedAt,
    verdict: sample.verdict,
    headBlock: sample.headBlock,
    reachable: sample.rpc?.reachable ?? sample.rpc?.healthy,
    healthy: sample.rpc?.healthy,
    total: sample.rpc?.total,
  };
  const samples = readLocalHistory();
  samples.push(compact);
  writeLocalHistory(samples);
  localStorage.setItem(LATEST_KEY, JSON.stringify(sample));
  return samples;
}

function uptimePct(samples, windowMs) {
  const cutoff = Date.now() - windowMs;
  const inWin = samples.filter((s) => {
    const t = Date.parse(s.at);
    return Number.isFinite(t) && t >= cutoff;
  });
  if (!inWin.length) return null;
  const ok = inWin.filter((s) => s.verdict === "UP" || s.verdict === "DEGRADED").length;
  return Math.round((ok / inWin.length) * 10000) / 100;
}

function gatewayPct(samples, windowMs) {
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

function localSummary(samples) {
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

function renderStats(sample, summary) {
  const s = sample || {};
  const cu = summary?.chainUptime || {};
  const gw = summary?.avgGatewayHealth || {};
  const cards = [
    { k: "Head block", v: fmtBlock(s.headBlock), h: "max across reachable RPCs" },
    {
      k: "RPCs up",
      v: s.rpc ? `${s.rpc.reachable ?? s.rpc.healthy}/${s.rpc.total}` : "—",
      h: s.rpc?.healthy != null ? `${s.rpc.healthy} ready (not syncing)` : "this check",
    },
    { k: "Chain 24h", v: fmtPct(cu.h24), h: "UP + DEGRADED" },
    { k: "Chain 7d", v: fmtPct(cu.d7), h: "rolling" },
    { k: "Chain 30d", v: fmtPct(cu.d30), h: "rolling" },
    { k: "Gateway 24h", v: fmtPct(gw.h24), h: "avg healthy share" },
    {
      k: "Samples",
      v: summary?.sampleCount != null ? String(summary.sampleCount) : "—",
      h: summary?.firstAt ? `since ${fmtTime(summary.firstAt)}` : "keep probing",
    },
  ];
  $("stats").innerHTML = cards
    .map(
      (c) => `<div class="stat"><div class="k">${c.k}</div><div class="v">${c.v}</div><div class="h">${c.h}</div></div>`
    )
    .join("");
}

function renderEndpoints(list, mountId) {
  const el = $(mountId);
  if (!list?.length) {
    el.innerHTML = `<div class="ep"><div class="ep-name">None configured</div></div>`;
    return;
  }
  el.innerHTML = list
    .map((ep) => {
      const ok = ep.reachable || ep.healthy ? "1" : "0";
      const sync = ep.syncing ? "1" : "0";
      const lineParts = [];
      if (ep.blockNumber != null) lineParts.push(`block ${fmtBlock(ep.blockNumber)}`);
      if (ep.latencyMs != null) lineParts.push(`${ep.latencyMs} ms`);
      if (ep.chainId != null) lineParts.push(`chain ${ep.chainId}`);
      if (ep.syncing) lineParts.push("syncing flag");
      if (ep.error) lineParts.push(`<span class="ep-err">${escapeHtml(ep.error)}</span>`);
      return `<article class="ep" data-ok="${ok}" data-sync="${sync}">
        <div class="ep-top">
          <div class="ep-name">${escapeHtml(ep.name)}</div>
          <div class="ep-status">${escapeHtml(ep.status || (ep.reachable || ep.healthy ? "ok" : "down"))}</div>
        </div>
        <div class="ep-line">${lineParts.join(" · ") || "—"}</div>
      </article>`;
    })
    .join("");
}

function renderChart(samples) {
  const el = $("chart");
  const rows = samples?.length ? samples : [];
  if (rows.length < 2) {
    el.innerHTML = `<svg viewBox="0 0 100 24" preserveAspectRatio="none" role="img" aria-label="Not enough history yet">
      <text x="2" y="14" fill="#5e5a54" font-size="4" font-family="monospace">History builds as probes run…</text>
    </svg>`;
    return;
  }
  const w = 600;
  const h = 72;
  const pad = 4;
  const n = rows.length;
  const pts = rows.map((r, i) => {
    const x = pad + (i / (n - 1)) * (w - pad * 2);
    const up = r.verdict === "UP" || r.verdict === "DEGRADED";
    const y = up ? h * 0.28 : h * 0.78;
    const color = r.verdict === "UP" ? "#3ecf8e" : r.verdict === "DEGRADED" ? "#e8a838" : "#e24b4b";
    return { x, y, color };
  });
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const dots = pts
    .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.2" fill="${p.color}" />`)
    .join("");
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Uptime sparkline">
    <line x1="${pad}" y1="${h * 0.28}" x2="${w - pad}" y2="${h * 0.28}" stroke="#2a2a32" stroke-dasharray="3 4" />
    <line x1="${pad}" y1="${h * 0.78}" x2="${w - pad}" y2="${h * 0.78}" stroke="#2a2a32" stroke-dasharray="3 4" />
    <path d="${line}" fill="none" stroke="#9a958c" stroke-width="1.5" />
    ${dots}
  </svg>`;
}

function render(payload) {
  const sample = payload.sample;
  const summary = payload.summary;
  if (!sample) {
    $("verdictBig").textContent = "…";
    $("verdictDetail").textContent = payload.lastError || "No sample yet";
    return;
  }

  $("verdictCard").dataset.verdict = sample.verdict;
  $("verdictBig").textContent = sample.verdict;
  $("verdictDetail").textContent = sample.verdictDetail;
  $("shareText").textContent = sample.shareLine;
  const modeNote = mode === "pages" ? "browser probe · local history" : "auto every 60s";
  $("meta").innerHTML = [
    `Checked ${fmtTime(sample.checkedAt)}`,
    `${sample.network} · chain ${sample.chainId}`,
    modeNote,
  ].join("<br>");

  $("rpcSummary").textContent = sample.rpc
    ? `${sample.rpc.reachable ?? sample.rpc.healthy}/${sample.rpc.total} reachable · ${sample.rpc.healthy} ready`
    : "—";

  renderStats(sample, summary);
  renderEndpoints(sample.rpc?.endpoints, "rpcGrid");
  renderEndpoints(sample.explorers, "explorerGrid");
  renderChart(summary?.recent || []);
}

async function detectMode() {
  if (mode) return mode;
  try {
    const res = await fetch("api/live", { cache: "no-store" });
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

async function pagesLive(force) {
  let previous = null;
  try {
    previous = JSON.parse(localStorage.getItem(LATEST_KEY) || "null");
  } catch {
    previous = null;
  }
  const age = previous?.checkedAt ? Date.now() - Date.parse(previous.checkedAt) : Infinity;
  if (!force && previous && age < INTERVAL_MS) {
    return {
      ok: true,
      intervalMs: INTERVAL_MS,
      sample: previous,
      summary: localSummary(readLocalHistory()),
    };
  }

  const [{ loadConfig, runProbe }, raw] = await Promise.all([
    import("./probe-core.js"),
    fetch("config.json", { cache: "no-store" }).then((r) => r.json()),
  ]);
  const config = loadConfig(raw);
  const sample = await runProbe(config, previous);
  const samples = appendLocalSample(sample);
  return {
    ok: true,
    intervalMs: INTERVAL_MS,
    sample,
    summary: localSummary(samples),
  };
}

async function loadLive(force = false) {
  const m = await detectMode();
  if (m === "server") {
    const url = force ? "api/live?force=1" : "api/live";
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  return pagesLive(force);
}

async function runProbeNow() {
  const m = await detectMode();
  if (m === "server") {
    await fetch("api/probe", { method: "POST" });
    return loadLive(false);
  }
  return pagesLive(true);
}

async function refresh(force = false) {
  try {
    const data = await loadLive(force);
    render(data);
  } catch (err) {
    $("verdictDetail").textContent = `Failed to load: ${err.message}`;
  }
}

$("btnCopy").addEventListener("click", async () => {
  const text = $("shareText").textContent || "";
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied");
  } catch {
    toast("Copy failed");
  }
});

$("btnProbe").addEventListener("click", async () => {
  const btn = $("btnProbe");
  btn.disabled = true;
  btn.textContent = "Checking…";
  try {
    const data = await runProbeNow();
    render(data);
    toast("Updated");
  } catch (err) {
    toast(err?.name === "AbortError" ? "Probe timed out" : err.message);
    await refresh(false);
  } finally {
    btn.disabled = false;
    btn.textContent = "Check now";
  }
});

function setProjectsOpen(open) {
  const menu = $("projectsMenu");
  const btn = $("btnProjects");
  if (!menu || !btn) return;
  menu.hidden = !open;
  btn.setAttribute("aria-expanded", open ? "true" : "false");
}

function renderProjectItems(items) {
  const list = $("projectsList");
  if (!items?.length) {
    list.innerHTML = `<div class="empty">No projects listed</div>`;
    return;
  }
  list.innerHTML = items
    .map((p) => {
      const note = escapeHtml(p.note || (p.source === "desk" ? "desk" : ""));
      const cur = p.current ? ` aria-current="page"` : "";
      return `<a href="${escapeHtml(p.href)}"${cur} ${p.current ? "" : 'target="_blank" rel="noopener"'}>
        <span class="proj-name">${escapeHtml(p.name)}</span>
        <span class="proj-note">${note}</span>
      </a>`;
    })
    .join("");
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
    list.innerHTML = `<div class="empty">Couldn’t load projects</div>`;
  }
}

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

const DONATE_FALLBACK = "0x64fB4919D9336a059cbD5F4428E319d0F232F64d";
const DONATE_JSON_URL = "https://ihelpmaybe.github.io/donate.json";
const ADDR_RE = /^0x[a-fA-F0-9]{40}$/;
let donateAddr = DONATE_FALLBACK;

function shortDonate(addr) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function applyDonate(addr) {
  donateAddr = addr;
  const el = document.querySelector(".site-donate-addr");
  if (el) {
    el.textContent = shortDonate(addr);
    el.setAttribute("title", addr);
  }
}

async function resolveDonate() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2500);
  try {
    const res = await fetch(DONATE_JSON_URL, {
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (!res.ok) return DONATE_FALLBACK;
    const data = await res.json();
    const address = data?.pulse?.address || data?.address || "";
    return ADDR_RE.test(address) ? address : DONATE_FALLBACK;
  } catch {
    return DONATE_FALLBACK;
  } finally {
    clearTimeout(timer);
  }
}

$("btnCopyDonate")?.addEventListener("click", async () => {
  const btn = $("btnCopyDonate");
  try {
    await navigator.clipboard.writeText(donateAddr);
    if (btn) {
      btn.textContent = "Copied";
      setTimeout(() => {
        btn.textContent = "Copy";
      }, 1600);
    }
  } catch {
    /* ignore */
  }
});

applyDonate(await resolveDonate());

await loadProjects();
await refresh(true);
setInterval(() => refresh(false), 30_000);
