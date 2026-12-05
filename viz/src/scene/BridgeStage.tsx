import type { BridgeSnapshot, BridgeTransfer } from "../data/types";

function laneY(direction: BridgeTransfer["direction"], i: number): number {
  const base = direction === "eth_to_pls" ? 28 : 72;
  return base + (i % 5) * 4;
}

function progress(transfer: BridgeTransfer, now: number): number {
  const age = Math.max(0, now - transfer.at);
  const cycle = 14_000;
  const p = (age % cycle) / cycle;
  if (transfer.direction === "eth_to_pls") return p;
  return 1 - p;
}

export function BridgeStage({ snap }: { snap: BridgeSnapshot }) {
  const now = Date.now();
  const flying = snap.transfers.slice(0, 10);

  return (
    <div className="stage-wrap" aria-label="Bridge corridor stage">
      <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="corridor" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#6ef0c8" stopOpacity="0.35" />
            <stop offset="50%" stopColor="#444" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#8ea8ff" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {/* chain poles */}
        <rect x="4" y="18" width="14" height="64" rx="3" fill="#0f1f1a" stroke="#1e4a3c" />
        <text x="11" y="52" textAnchor="middle" fill="#6ef0c8" fontSize="4.5">
          PLS
        </text>

        <rect x="82" y="18" width="14" height="64" rx="3" fill="#0f1420" stroke="#2a3558" />
        <text x="89" y="52" textAnchor="middle" fill="#8ea8ff" fontSize="4.5">
          ETH
        </text>

        <path
          d="M18 50 C 40 30, 60 70, 82 50"
          fill="none"
          stroke="url(#corridor)"
          strokeWidth="2.2"
        />
        <path
          d="M18 50 C 40 70, 60 30, 82 50"
          fill="none"
          stroke="#2a2e38"
          strokeWidth="1"
          strokeDasharray="2 2"
        />

        {/* bridge validators as dots along the corridor */}
        {snap.validators.map((v, i) => {
          const x = 22 + (i / Math.max(1, snap.validators.length - 1)) * 56;
          const y = 50 + (i % 2 === 0 ? -8 : 8);
          return (
            <g key={v.index}>
              <circle
                cx={x}
                cy={y}
                r="2.2"
                fill={v.online ? "#6ef0c8" : "#ff6b7a"}
                opacity={0.9}
              />
              <title>{`validator ${v.index} ${v.online ? "online" : "offline"}`}</title>
            </g>
          );
        })}

        {flying.map((t, i) => {
          const x = 20 + progress(t, now) * 60;
          const y = laneY(t.direction, i);
          const fill = t.direction === "eth_to_pls" ? "#6ef0c8" : "#8ea8ff";
          return (
            <g key={t.id}>
              <circle cx={x} cy={y} r={Math.min(3.5, 1.4 + t.usd / 25000)} fill={fill}>
                <animate
                  attributeName="opacity"
                  values="0.55;1;0.55"
                  dur="2.4s"
                  repeatCount="indefinite"
                />
              </circle>
              <text x={x} y={y - 3.2} textAnchor="middle" fill="#c8ccd4" fontSize="2.2">
                {t.symbol}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
