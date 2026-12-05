import { useEffect, useState } from "react";
import type { BridgeSnapshot } from "../types";
import { fetchDefiLlamaBridgeTvl } from "../adapters/defillama";
import {
  fetchChainGasGwei,
  fetchOmniBridgeTransfers,
  fetchOmniBridgeValidators,
} from "../adapters/omnibridge";
import { buildMockBridgeSnapshot } from "./mockBridge";

const POLL_MS = 45_000;

/**
 * Bridge feed: live OmniBridge logs + validatorList + DefiLlama TVL.
 * Falls back to mock theater if RPCs refuse getLogs.
 */
export function useBridgeFeed(): {
  snap: BridgeSnapshot;
  loading: boolean;
  error: string | null;
  refresh: () => void;
} {
  const [snap, setSnap] = useState<BridgeSnapshot>(() => buildMockBridgeSnapshot());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), POLL_MS);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      const fallback = buildMockBridgeSnapshot();

      const [llamaR, xferR, valR, gasR] = await Promise.allSettled([
        fetchDefiLlamaBridgeTvl(),
        fetchOmniBridgeTransfers({ limit: 20 }),
        fetchOmniBridgeValidators(),
        fetchChainGasGwei(),
      ]);

      if (cancelled) return;

      const notes: string[] = [];
      let source: BridgeSnapshot["source"] = "mock";
      let liveBits = 0;

      const llama = llamaR.status === "fulfilled" ? llamaR.value : null;
      const transfers =
        xferR.status === "fulfilled" && xferR.value.length > 0
          ? xferR.value
          : fallback.transfers;
      const validators =
        valR.status === "fulfilled" && valR.value.validators.length > 0
          ? valR.value.validators
          : fallback.validators;
      const gas = gasR.status === "fulfilled" ? gasR.value : null;

      if (llama?.tvlUsd != null) {
        liveBits += 1;
        notes.push(`TVL DefiLlama (${llama.rawName ?? "pulse bridge"})`);
      }
      if (xferR.status === "fulfilled" && xferR.value.length > 0) {
        liveBits += 1;
        notes.push(`${xferR.value.length} OmniBridge events (viem getLogs)`);
      } else if (xferR.status === "rejected") {
        notes.push(`transfers mock — ${xferR.reason instanceof Error ? xferR.reason.message : "RPC logs failed"}`);
      } else {
        notes.push("transfers mock — no recent logs in lookback");
      }
      if (valR.status === "fulfilled" && valR.value.validators.length > 0) {
        liveBits += 1;
        const req = valR.value.requiredSignatures;
        notes.push(
          req != null
            ? `validators on-chain (${req}-of-${valR.value.validators.length})`
            : "validators on-chain",
        );
      }
      if (gas?.eth != null || gas?.pls != null) liveBits += 1;

      if (liveBits >= 2) source = "live";
      else if (liveBits === 1) source = "mixed";

      setSnap({
        tvlUsd: llama?.tvlUsd ?? fallback.tvlUsd,
        volumeInUsd24h: llama?.volumeInUsd ?? fallback.volumeInUsd24h,
        volumeOutUsd24h: llama?.volumeOutUsd ?? fallback.volumeOutUsd24h,
        avgMinutes: fallback.avgMinutes,
        gasGweiEth: gas?.eth ?? fallback.gasGweiEth,
        gasGweiPls: gas?.pls ?? fallback.gasGweiPls,
        validators,
        transfers,
        source,
        note: notes.join(" · "),
      });

      const errs = [llamaR, xferR, valR, gasR]
        .filter((r) => r.status === "rejected")
        .map((r) =>
          r.status === "rejected"
            ? r.reason instanceof Error
              ? r.reason.message
              : "fail"
            : "",
        );
      setError(errs.length === 4 ? errs.join("; ") : null);
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [tick]);

  return {
    snap,
    loading,
    error,
    refresh: () => setTick((t) => t + 1),
  };
}
