import { Link } from "react-router-dom";

export function HubPage() {
  return (
    <div className="hub-grid">
      <Link className="hub-card" to="/bridge">
        <h2>Bridge</h2>
        <p>
          Pulse ↔ Ethereum OmniBridge corridor — live transfers, bridge validators, TVL,
          volume, and gas.
        </p>
      </Link>
      <Link className="hub-card" to="/validators">
        <h2>Validators</h2>
        <p>
          Pulse and Ethereum consensus beacons are pinned. Live reachability + head slot;
          owner clusters stay mock until an indexed explorer is wired.
        </p>
      </Link>
      <a className="hub-card hub-card-ext" href="../#bridge">
        <h2>Uptime board</h2>
        <p>
          Back to the Heartbeats Bridge tab — contract UP / DEGRADED / DOWN, not theater.
        </p>
      </a>
    </div>
  );
}
