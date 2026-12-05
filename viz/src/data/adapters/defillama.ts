import { DEFILLAMA_BRIDGE_SLUG } from "../../config/chains";

type LlamaBridge = {
  id?: string;
  name?: string;
  displayName?: string;
  tvl?: number;
  currentDayVolume?: number;
};

type LlamaVolumeDay = {
  date?: number;
  depositUSD?: number;
  withdrawUSD?: number;
};

/**
 * DefiLlama bridges — public, no key.
 * List endpoint for TVL; per-bridge endpoint for deposit/withdraw series when available.
 */
export async function fetchDefiLlamaBridgeTvl(
  slug = DEFILLAMA_BRIDGE_SLUG,
): Promise<{
  tvlUsd: number | null;
  volumeUsd: number | null;
  volumeInUsd: number | null;
  volumeOutUsd: number | null;
  rawName?: string;
}> {
  const listRes = await fetch("https://bridges.llama.fi/bridges?includeChains=true");
  if (!listRes.ok) throw new Error(`defillama bridges HTTP ${listRes.status}`);
  const body = (await listRes.json()) as { bridges?: LlamaBridge[] };
  const hit = (body.bridges ?? []).find(
    (b) =>
      (b.id ?? "").toLowerCase() === slug.toLowerCase() ||
      (b.name ?? "").toLowerCase().includes("pulse") ||
      (b.displayName ?? "").toLowerCase().includes("pulse"),
  );

  let volumeInUsd: number | null = null;
  let volumeOutUsd: number | null = null;
  try {
    const id = hit?.id ?? slug;
    const detailRes = await fetch(`https://bridges.llama.fi/bridge/${id}`);
    if (detailRes.ok) {
      const detail = (await detailRes.json()) as {
        chainBreakdown?: Record<string, LlamaVolumeDay[]>;
        last24hVolume?: number;
      };
      // Prefer ethereum/pulsechain series last points when present
      const series =
        detail.chainBreakdown?.ethereum ??
        detail.chainBreakdown?.pulsechain ??
        Object.values(detail.chainBreakdown ?? {})[0];
      if (Array.isArray(series) && series.length > 0) {
        const last = series[series.length - 1]!;
        volumeInUsd = typeof last.depositUSD === "number" ? last.depositUSD : null;
        volumeOutUsd =
          typeof last.withdrawUSD === "number" ? last.withdrawUSD : null;
      }
    }
  } catch {
    // TVL-only is fine
  }

  if (!hit) {
    return { tvlUsd: null, volumeUsd: null, volumeInUsd, volumeOutUsd };
  }
  return {
    tvlUsd: typeof hit.tvl === "number" ? hit.tvl : null,
    volumeUsd: typeof hit.currentDayVolume === "number" ? hit.currentDayVolume : null,
    volumeInUsd,
    volumeOutUsd,
    rawName: hit.displayName ?? hit.name,
  };
}
