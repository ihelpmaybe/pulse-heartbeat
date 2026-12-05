import { useEffect, useState } from "react";
import type { ChainValidatorSnapshot } from "../types";
import {
  fetchEthValidatorSnapshot,
  fetchPulseValidatorSnapshot,
} from "../adapters/beacon";
import { buildMockEthValidators, buildMockPulseValidators } from "./mockValidators";

export function useValidatorFeed(chain: "pls" | "eth"): {
  snap: ChainValidatorSnapshot;
  loading: boolean;
  error: string | null;
} {
  const [snap, setSnap] = useState<ChainValidatorSnapshot>(() =>
    chain === "pls" ? buildMockPulseValidators() : buildMockEthValidators(),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      const fallback = chain === "pls" ? buildMockPulseValidators() : buildMockEthValidators();
      try {
        const live =
          chain === "pls"
            ? await fetchPulseValidatorSnapshot()
            : await fetchEthValidatorSnapshot();
        if (cancelled) return;
        setSnap(live ?? fallback);
        setError(null);
      } catch (e) {
        if (cancelled) return;
        setSnap(fallback);
        setError(e instanceof Error ? e.message : "validator feed failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [chain]);

  return { snap, loading, error };
}
