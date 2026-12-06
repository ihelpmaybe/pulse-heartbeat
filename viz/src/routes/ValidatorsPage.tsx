import { useState } from "react";
import { useValidatorFeed } from "../data/feeds/validatorFeed";
import { ValidatorStage } from "../scene/ValidatorStage";
import { StatStrip, formatNum } from "../ui/StatStrip";

export function ValidatorsPage() {
  const [chain, setChain] = useState<"pls" | "eth">("pls");
  const { snap, loading, error } = useValidatorFeed(chain);

  return (
    <div className="page">
      <div>
        <div style={{ display: "flex", gap: "0.4rem", marginBottom: "0.5rem" }}>
          <button type="button" onClick={() => setChain("pls")}>
            PulseChain
          </button>
          <button type="button" onClick={() => setChain("eth")}>
            Ethereum
          </button>
        </div>
        <ValidatorStage snap={snap} />
        {snap.source === "mock" ? (
          <p className="demo-banner" role="status">
            Demo data — public beacon unreachable from this browser. Counts are theater until
            the pinned beacon answers.
          </p>
        ) : (
          <p className="muted" role="status" style={{ marginTop: "0.35rem", fontSize: "0.8rem" }}>
            Beacon pinned and reachable. Active/owner counts need an indexed explorer — not
            invented here.
          </p>
        )}
        <p className="muted" style={{ marginTop: "0.5rem", fontSize: "0.8rem" }}>
          {loading ? "Loading… " : ""}
          source: {snap.source}
          {snap.note ? ` · ${snap.note}` : ""}
          {error ? ` · ${error}` : ""}
        </p>
      </div>

      <aside className="side">
        <StatStrip
          items={[
            { label: "Active", value: formatNum(snap.active) },
            { label: "Owners", value: formatNum(snap.owners) },
            {
              label: "Participation",
              value: snap.participationPct != null ? `${snap.participationPct}%` : "—",
            },
          ]}
        />

        <div className="feed-list">
          <h3>Owner clusters</h3>
          {snap.clusters.map((c) => (
            <div className="feed-row" key={c.owner}>
              <span className="dot ok" />
              <span>{c.label ?? c.owner}</span>
              <span className="muted">{formatNum(c.count)}</span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
