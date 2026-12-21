/**
 * Multi-RPC PulseChain probe.
 * Verdict separates "chain alive" from "some RPCs flaky".
 */

export function loadConfig(raw) {
  return {
    chainId: raw.chainId ?? 369,
    network: raw.network ?? "PulseChain mainnet",
    requestTimeoutMs: raw.requestTimeoutMs ?? 8000,
    staleBlockMs: raw.staleBlockMs ?? 180_000,
    endpoints: Array.isArray(raw.endpoints) ? raw.endpoints : [],
    explorers: Array.isArray(raw.explorers) ? raw.explorers : [],
  };
}

function describeFetchError(err) {
  if (err?.name === "AbortError") return "timeout";
  const msg = String(err?.message || err);
  if (msg === "Failed to fetch" || /networkerror/i.test(msg)) {
    return "no response from this browser";
  }
  return msg;
}

function explorerJsonOk(kind, body) {
  if (!body || typeof body !== "object") return false;
  if (kind === "json") {
    if (body.status === "0" || body.error) return false;
    return Object.keys(body).length > 0;
  }
  // Blockscout ethsupply-style: { status:"1", message:"OK", result: ... }
  return body.status === "1" || body.message === "OK" || body.result != null;
}

async function rpcCall(url, method, params, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: ctrl.signal,
    });
    const latencyMs = Date.now() - started;
    if (!res.ok) {
      return { ok: false, latencyMs, error: `HTTP ${res.status}` };
    }
    const body = await res.json();
    if (body.error) {
      return { ok: false, latencyMs, error: body.error.message || "RPC error" };
    }
    return { ok: true, latencyMs, result: body.result };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      error: describeFetchError(err),
    };
  } finally {
    clearTimeout(t);
  }
}

async function probeRpc(ep, timeoutMs, expectedChainId) {
  const chain = await rpcCall(ep.url, "eth_chainId", [], timeoutMs);
  if (!chain.ok) {
    return {
      id: ep.id,
      name: ep.name,
      url: ep.url,
      kind: "rpc",
      reachable: false,
      healthy: false,
      status: "unreachable",
      error: chain.error,
      latencyMs: chain.latencyMs,
    };
  }

  const chainId = Number.parseInt(chain.result, 16);
  if (chainId !== expectedChainId) {
    return {
      id: ep.id,
      name: ep.name,
      url: ep.url,
      kind: "rpc",
      reachable: false,
      healthy: false,
      status: "wrong-chain",
      chainId,
      error: `chainId ${chainId} ≠ ${expectedChainId}`,
      latencyMs: chain.latencyMs,
    };
  }

  const block = await rpcCall(ep.url, "eth_blockNumber", [], timeoutMs);
  if (!block.ok) {
    return {
      id: ep.id,
      name: ep.name,
      url: ep.url,
      kind: "rpc",
      reachable: false,
      healthy: false,
      status: "degraded",
      chainId,
      error: block.error,
      latencyMs: block.latencyMs,
    };
  }

  const blockNumber = Number.parseInt(block.result, 16);
  let syncing = false;
  const sync = await rpcCall(ep.url, "eth_syncing", [], timeoutMs);
  if (sync.ok && sync.result && sync.result !== false) syncing = true;

  // Reachable = proves chain 369 answers. Syncing flag alone ≠ "Pulse is down"
  // (some lite gateways report syncing while serving tip).
  return {
    id: ep.id,
    name: ep.name,
    url: ep.url,
    kind: "rpc",
    reachable: true,
    healthy: !syncing,
    status: syncing ? "syncing" : "healthy",
    chainId,
    blockNumber,
    blockHex: block.result,
    syncing,
    latencyMs: Math.round((chain.latencyMs + block.latencyMs) / 2),
  };
}

async function probeExplorer(ex, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  const started = Date.now();
  const kind = ex.kind || "http";
  try {
    const res = await fetch(ex.url, {
      headers: {
        accept: kind === "http" ? "text/html,application/json" : "application/json",
      },
      signal: ctrl.signal,
      redirect: "follow",
    });
    const latencyMs = Date.now() - started;
    if (!res.ok) {
      return {
        id: ex.id,
        name: ex.name,
        url: ex.url,
        kind: "explorer",
        healthy: false,
        status: "unreachable",
        error: `HTTP ${res.status}`,
        latencyMs,
      };
    }

    if (kind === "http") {
      return {
        id: ex.id,
        name: ex.name,
        url: ex.url,
        kind: "explorer",
        healthy: true,
        status: "healthy",
        latencyMs,
      };
    }

    const body = await res.json().catch(() => null);
    if (explorerJsonOk(kind, body)) {
      return {
        id: ex.id,
        name: ex.name,
        url: ex.url,
        kind: "explorer",
        healthy: true,
        status: "healthy",
        latencyMs,
      };
    }

    return {
      id: ex.id,
      name: ex.name,
      url: ex.url,
      kind: "explorer",
      healthy: false,
      status: "degraded",
      error: "unexpected response",
      latencyMs,
    };
  } catch (err) {
    return {
      id: ex.id,
      name: ex.name,
      url: ex.url,
      kind: "explorer",
      healthy: false,
      status: "unreachable",
      error: describeFetchError(err),
      latencyMs: Date.now() - started,
    };
  } finally {
    clearTimeout(t);
  }
}

function median(nums) {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

/**
 * @param {object} config
 * @param {{ checkedAt?: string, headBlock?: number | null, stuckSince?: string | null } | null} previous
 */
export async function runProbe(config, previous = null) {
  const checkedAt = new Date().toISOString();
  const rpcResults = await Promise.all(
    config.endpoints.map((ep) => probeRpc(ep, config.requestTimeoutMs, config.chainId))
  );
  const explorerResults = await Promise.all(
    config.explorers.map((ex) => probeExplorer(ex, config.requestTimeoutMs))
  );

  const reachableRpcs = rpcResults.filter((r) => r.reachable && typeof r.blockNumber === "number");
  const readyRpcs = reachableRpcs.filter((r) => r.healthy);
  const blocks = reachableRpcs.map((r) => r.blockNumber);
  const headBlock = blocks.length ? Math.max(...blocks) : null;
  const medianBlock = median(blocks);
  const reachableCount = reachableRpcs.length;
  const healthyCount = readyRpcs.length;
  const totalRpcs = rpcResults.length;
  // Explorer is a side signal only — never downgrade chain verdict on explorer flake.
  const explorerOk = explorerResults.some((e) => e.healthy);

  let headAdvancing = null;
  let stalledMs = null;
  let stuckSince = null;
  if (previous?.headBlock != null && headBlock != null) {
    if (headBlock > previous.headBlock) {
      headAdvancing = true;
      stuckSince = null;
    } else if (headBlock === previous.headBlock) {
      headAdvancing = false;
      stuckSince = previous.stuckSince || previous.checkedAt || checkedAt;
      const since = Date.parse(stuckSince);
      stalledMs = Number.isFinite(since) ? Date.now() - since : null;
    } else {
      // head went backwards — treat as RPC skew, not down
      headAdvancing = true;
      stuckSince = null;
    }
  }

  const chainReachable = reachableCount > 0;
  const chainStalled =
    chainReachable &&
    headAdvancing === false &&
    stalledMs != null &&
    stalledMs >= config.staleBlockMs;

  let verdict;
  let verdictDetail;
  if (!chainReachable) {
    verdict = "DOWN";
    verdictDetail = "No public RPC returned chain 369 + a block. Chain may be fine; all probed gateways are dark.";
  } else if (chainStalled) {
    verdict = "DOWN";
    verdictDetail = `Head stuck at block ${headBlock.toLocaleString()} for ~${Math.round(stalledMs / 1000)}s across reachable RPCs.`;
  } else if (reachableCount < Math.ceil(totalRpcs / 2)) {
    verdict = "DEGRADED";
    verdictDetail = `${reachableCount}/${totalRpcs} RPCs reachable (${healthyCount} ready) — chain answering, most public gateways flaky.`;
  } else {
    verdict = "UP";
    verdictDetail = `${reachableCount}/${totalRpcs} RPCs reachable · head ${headBlock?.toLocaleString() ?? "—"}.`;
    if (!explorerOk) {
      verdictDetail += " Explorer side-check soft-failed (does not mean chain down).";
    }
  }

  const shareLine =
    verdict === "UP"
      ? `PulseChain is UP · block ${headBlock?.toLocaleString() ?? "?"} · ${reachableCount}/${totalRpcs} RPCs · ${checkedAt}`
      : verdict === "DEGRADED"
        ? `PulseChain is DEGRADED (chain answering) · block ${headBlock?.toLocaleString() ?? "?"} · ${reachableCount}/${totalRpcs} RPCs · ${checkedAt}`
        : `PulseChain probe: DOWN/unreachable from these public RPCs · ${reachableCount}/${totalRpcs} · ${checkedAt}`;

  return {
    checkedAt,
    chainId: config.chainId,
    network: config.network,
    verdict,
    verdictDetail,
    shareLine,
    headBlock,
    medianBlock,
    headAdvancing,
    stalledMs,
    stuckSince,
    rpc: {
      reachable: reachableCount,
      healthy: healthyCount,
      total: totalRpcs,
      endpoints: rpcResults,
    },
    explorers: explorerResults,
    previousHeadBlock: previous?.headBlock ?? null,
  };
}
