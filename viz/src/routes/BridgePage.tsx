import { useBridgeFeed } from "../data/feeds/bridgeFeed";
import { BridgeStage } from "../scene/BridgeStage";
import { StatStrip, formatUsd } from "../ui/StatStrip";

export function BridgePage() {
  const { snap, loading, error, refresh } = useBridgeFeed();

  const online = snap.validators.filter((v) => v.online).length;

  return (
    <div className="page">
      <div>
        <BridgeStage snap={snap} />
        {snap.source === "mock" ? (
          <p className="demo-banner" role="status">
            Demo data — RPCs refused live reads. Theater until public gateways answer.
          </p>
        ) : null}
        <p className="muted" style={{ marginTop: "0.5rem", fontSize: "0.8rem" }}>
          {loading ? "Refreshing… " : ""}
          source: {snap.source}
          {snap.note ? ` · ${snap.note}` : ""}
          {error ? ` · ${error}` : ""}{" "}
          <button type="button" onClick={refresh}>
            Refresh
          </button>
        </p>
      </div>

      <aside className="side">
        <StatStrip
          items={[
            { label: "TVL", value: formatUsd(snap.tvlUsd) },
            { label: "In 24h", value: formatUsd(snap.volumeInUsd24h) },
            { label: "Out 24h", value: formatUsd(snap.volumeOutUsd24h) },
            {
              label: "Avg time",
              value: snap.avgMinutes != null ? `${snap.avgMinutes.toFixed(1)}m` : "—",
            },
            {
              label: "Bridge vals",
              value: `${online}/${snap.validators.length}`,
            },
            {
              label: "Gas ETH",
              value: snap.gasGweiEth != null ? `${snap.gasGweiEth} gwei` : "—",
            },
          ]}
        />

        <div className="feed-list">
          <h3>Validators</h3>
          {snap.validators.map((v) => (
            <div className="feed-row" key={v.index}>
              <span className={`dot ${v.online ? "ok" : "bad"}`} />
              <span>
                #{v.index} {v.address}
              </span>
              <span className="muted">{v.affirmations}</span>
            </div>
          ))}
        </div>

        <div className="feed-list">
          <h3>Transfers</h3>
          {snap.transfers.map((t) => (
            <div className="feed-row" key={t.id}>
              <span className={`pill ${t.direction === "eth_to_pls" ? "in" : "out"}`}>
                {t.direction === "eth_to_pls" ? "IN" : "OUT"}
              </span>
              <span>
                {t.amount} {t.symbol} · {formatUsd(t.usd)}
              </span>
              <span className="muted">{t.status}</span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
