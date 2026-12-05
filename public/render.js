import { clearEl, renderEpGrid, renderStatCards, setRichNote } from "./dom.js";
import { fmtBlock, fmtPct, fmtTime } from "./fmt.js";
import { LANE_META, normalizeLane } from "./lane-meta.js";

const $ = (id) => document.getElementById(id);

function metaFor(laneId) {
  return LANE_META[normalizeLane(laneId)];
}

export function applyLaneChrome(laneId) {
  const meta = metaFor(laneId);
  document.title = meta.title;
  $("laneSub").textContent = meta.sub;
  $("verdictLabel").textContent = meta.verdictLabel;
  $("sharePrompt").textContent = meta.sharePrompt;
  $("chartHint").textContent = meta.chartHint;
  $("rpcHead").textContent = meta.rpcHead;
  $("sideHead").textContent = meta.sideHead;
  $("sideHint").textContent = meta.sideHint;
  setRichNote($("laneNote"), meta.noteParts);

  const panel = $("lanePanel");
  if (panel) panel.setAttribute("aria-labelledby", `tab-${laneId}`);

  for (const el of document.querySelectorAll(".lane-only-bridge")) {
    el.hidden = !meta.showBridge;
  }

  for (const btn of document.querySelectorAll(".lane-tab")) {
    if (!btn.dataset?.lane) continue;
    const selected = btn.dataset.lane === laneId;
    btn.setAttribute("aria-selected", selected ? "true" : "false");
    btn.tabIndex = selected ? 0 : -1;
  }

  for (const card of document.querySelectorAll(".suite-card")) {
    const selected = card.dataset.lane === laneId;
    if (selected) card.setAttribute("aria-current", "true");
    else card.removeAttribute("aria-current");
  }
}

export function renderStats(sample, summary, showBridge) {
  const s = sample || {};
  const cu = summary?.chainUptime || {};
  const gw = summary?.avgGatewayHealth || {};
  const cards = showBridge
    ? [
        {
          k: "ETH validators",
          v:
            s.bridge?.ethValidators != null
              ? `${s.bridge.ethValidators} / need ${s.bridge.ethRequired ?? "?"}`
              : "—",
          h: s.bridge?.ethOk ? "contracts ok" : "unread / incomplete",
        },
        {
          k: "PLS validators",
          v:
            s.bridge?.plsValidators != null
              ? `${s.bridge.plsValidators} / need ${s.bridge.plsRequired ?? "?"}`
              : "—",
          h: s.bridge?.plsOk ? "contracts ok" : "unread / incomplete",
        },
        { k: "ETH head", v: fmtBlock(s.ethHeadBlock), h: "max reachable" },
        { k: "PLS head", v: fmtBlock(s.plsHeadBlock ?? s.headBlock), h: "max reachable" },
        { k: "Bridge 24h", v: fmtPct(cu.h24), h: "UP + DEGRADED" },
        { k: "Bridge 7d", v: fmtPct(cu.d7), h: "rolling" },
        {
          k: "Samples",
          v: summary?.sampleCount != null ? String(summary.sampleCount) : "—",
          h: summary?.firstAt ? `since ${fmtTime(summary.firstAt)}` : "keep probing",
        },
      ]
    : [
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
  renderStatCards($("stats"), cards);
}

export function renderBridgeSides(sample) {
  const el = $("bridgeGrid");
  if (!el || el.hidden) return;
  const sides = [sample?.eth, sample?.pls].filter(Boolean);
  if (!sides.length) {
    clearEl(el);
    const empty = document.createElement("div");
    empty.className = "ep";
    const name = document.createElement("div");
    name.className = "ep-name";
    name.textContent = "No bridge data";
    empty.appendChild(name);
    el.appendChild(empty);
    return;
  }
  renderEpGrid(el, sides, (side) => {
    const c = side.contracts || {};
    const lineBits = [];
    if (c.validatorCount != null) {
      lineBits.push({
        text: `${c.validatorCount} validators · need ${c.requiredSignatures ?? "?"}`,
      });
    }
    if (side.headBlock != null) lineBits.push({ text: `head ${fmtBlock(side.headBlock)}` });
    if (c.ambInitialized != null) {
      lineBits.push({ text: `AMB ${c.ambInitialized ? "init" : "not init"}` });
    }
    if (c.via) lineBits.push({ text: `via ${c.via}` });
    if (c.latencyMs != null) lineBits.push({ text: `${c.latencyMs} ms` });
    if (c.error && !c.ok) lineBits.push({ err: String(c.error) });
    return {
      ok: !!c.ok,
      name: `${side.name || "side"} · chain ${side.chainId ?? "?"}`,
      status: c.ok ? "contracts ok" : "contracts fail",
      lineBits,
    };
  });
}

export function renderEndpoints(list, mountId) {
  renderEpGrid($(mountId), list, (ep) => {
    const lineBits = [];
    if (ep.chain) lineBits.push({ text: String(ep.chain).toUpperCase() });
    if (ep.blockNumber != null) lineBits.push({ text: `block ${fmtBlock(ep.blockNumber)}` });
    if (ep.latencyMs != null) lineBits.push({ text: `${ep.latencyMs} ms` });
    if (ep.chainId != null) lineBits.push({ text: `chain ${ep.chainId}` });
    if (ep.syncing) lineBits.push({ text: "syncing flag" });
    if (ep.error) lineBits.push({ err: String(ep.error) });
    return {
      ok: !!(ep.reachable || ep.healthy),
      sync: !!ep.syncing,
      name: ep.name || ep.id || "endpoint",
      status: ep.status || (ep.reachable || ep.healthy ? "ok" : "down"),
      lineBits,
    };
  });
}

function svgEl(name, attrs = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

export function renderChart(samples) {
  const el = $("chart");
  clearEl(el);
  const rows = samples?.length ? samples : [];
  if (rows.length < 2) {
    const svg = svgEl("svg", {
      viewBox: "0 0 100 24",
      preserveAspectRatio: "none",
      role: "img",
      "aria-label": "Not enough history yet",
    });
    const text = svgEl("text", {
      x: "2",
      y: "14",
      fill: "#5e5a54",
      "font-size": "4",
      "font-family": "monospace",
    });
    text.textContent = "History builds as probes run…";
    svg.appendChild(text);
    el.appendChild(svg);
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
  const svg = svgEl("svg", {
    viewBox: `0 0 ${w} ${h}`,
    preserveAspectRatio: "none",
    role: "img",
    "aria-label": "Uptime sparkline",
  });
  svg.appendChild(
    svgEl("line", {
      x1: pad,
      y1: h * 0.28,
      x2: w - pad,
      y2: h * 0.28,
      stroke: "#2a2a32",
      "stroke-dasharray": "3 4",
    })
  );
  svg.appendChild(
    svgEl("line", {
      x1: pad,
      y1: h * 0.78,
      x2: w - pad,
      y2: h * 0.78,
      stroke: "#2a2a32",
      "stroke-dasharray": "3 4",
    })
  );
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  svg.appendChild(svgEl("path", { d, fill: "none", stroke: "#9a958c", "stroke-width": "1.5" }));
  for (const p of pts) {
    svg.appendChild(
      svgEl("circle", { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: "2.2", fill: p.color })
    );
  }
  el.appendChild(svg);
}

export function paintTabVerdict(laneId, verdict) {
  const btn = document.querySelector(`.lane-tab[data-lane="${laneId}"]`);
  if (btn) {
    if (verdict) btn.dataset.verdict = verdict;
    else delete btn.dataset.verdict;
    let pill = btn.querySelector(".lane-pill");
    if (!pill) {
      pill = document.createElement("span");
      pill.className = "lane-pill";
      btn.appendChild(pill);
    }
    pill.textContent = verdict || "";
  }

  const card = document.querySelector(`.suite-card[data-lane="${laneId}"]`);
  if (card) {
    if (verdict) card.dataset.verdict = verdict;
    else delete card.dataset.verdict;
    const label = card.querySelector('[data-role="verdict"]');
    if (label) label.textContent = verdict || "…";
  }
}

export function renderPayload(payload, mode) {
  const sample = payload.sample;
  const summary = payload.summary;
  if (payload.lane) paintTabVerdict(payload.lane, sample?.verdict);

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
  const metaEl = $("meta");
  clearEl(metaEl);
  const metaLines = [
    `Checked ${fmtTime(sample.checkedAt)}`,
    String(sample.network || metaFor().id),
    sample.chainId != null ? `chain ${sample.chainId}` : metaFor().id,
    modeNote,
  ];
  metaLines.forEach((line, i) => {
    if (i) metaEl.appendChild(document.createElement("br"));
    metaEl.appendChild(document.createTextNode(line));
  });

  const showBridge = metaFor().showBridge;
  if (showBridge) {
    const b = sample.bridge || {};
    $("bridgeSummary").textContent = `ETH ${b.ethOk ? "ok" : "fail"} · PLS ${b.plsOk ? "ok" : "fail"}`;
    renderBridgeSides(sample);
  }

  $("rpcSummary").textContent = sample.rpc
    ? `${sample.rpc.reachable ?? sample.rpc.healthy}/${sample.rpc.total} reachable · ${sample.rpc.healthy} ready`
    : "—";

  renderStats(sample, summary, showBridge);
  renderEndpoints(sample.rpc?.endpoints, "rpcGrid");
  renderEndpoints(sample.explorers, "explorerGrid");
  renderChart(summary?.recent || []);
}
