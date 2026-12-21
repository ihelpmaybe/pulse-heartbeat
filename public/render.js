import { clearEl, renderEpGrid, setRichNote } from "./dom.js?v=15";
import { fmtBlock, fmtTime } from "./fmt.js";
import { LANE_META, normalizeLane } from "./lane-meta.js?v=15";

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
  const laneId = normalizeLane(payload.lane);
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
  const modeNote = mode === "pages" ? "browser probe" : "auto every 60s";
  const metaEl = $("meta");
  clearEl(metaEl);
  const metaLines = [
    `Checked ${fmtTime(sample.checkedAt)}`,
    String(sample.network || metaFor(laneId).id),
    sample.chainId != null ? `chain ${sample.chainId}` : metaFor(laneId).id,
    modeNote,
  ];
  metaLines.forEach((line, i) => {
    if (i) metaEl.appendChild(document.createElement("br"));
    metaEl.appendChild(document.createTextNode(line));
  });

  const showBridge = metaFor(laneId).showBridge;
  if (showBridge) {
    const b = sample.bridge || {};
    $("bridgeSummary").textContent = `ETH ${b.ethOk ? "ok" : "fail"} · PLS ${b.plsOk ? "ok" : "fail"}`;
    renderBridgeSides(sample);
  }

  $("rpcSummary").textContent = sample.rpc
    ? `${sample.rpc.reachable ?? sample.rpc.healthy}/${sample.rpc.total} reachable · ${sample.rpc.healthy} ready`
    : "—";

  renderEndpoints(sample.rpc?.endpoints, "rpcGrid");
  const sides = sample.explorers || [];
  const sideSection = $("sideSection");
  const explorerGrid = $("explorerGrid");
  const showSides = sides.length > 0;
  if (sideSection) sideSection.hidden = !showSides;
  if (explorerGrid) explorerGrid.hidden = !showSides;
  if (showSides) renderEndpoints(sides, "explorerGrid");
  else if (explorerGrid) clearEl(explorerGrid);
}
