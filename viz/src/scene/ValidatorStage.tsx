import type { ChainValidatorSnapshot } from "../data/types";

export function ValidatorStage({ snap }: { snap: ChainValidatorSnapshot }) {
  const clusters = snap.clusters.slice(0, 12);
  const max = Math.max(1, ...clusters.map((c) => c.count));

  return (
    <div className="stage-wrap" aria-label="Validator cluster stage">
      <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <text x="4" y="8" fill="#8b909a" fontSize="3.5">
          {snap.chain === "pls" ? "PulseChain validators" : "Ethereum validators"} · owner
          clusters
        </text>

        {clusters.map((c, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const cx = 16 + col * 22;
          const cy = 28 + row * 24;
          const r = 4 + (c.count / max) * 10;
          const fill = snap.chain === "pls" ? "#6ef0c8" : "#8ea8ff";
          return (
            <g key={`${c.owner}-${i}`}>
              <circle cx={cx} cy={cy} r={r} fill={fill} opacity={0.25 + (c.count / max) * 0.55} />
              <text x={cx} y={cy + 1.2} textAnchor="middle" fill="#e8e8e8" fontSize="2.6">
                {(c.count / 1000).toFixed(c.count >= 1000 ? 1 : 0)}
                {c.count >= 1000 ? "k" : ""}
              </text>
              <text x={cx} y={cy + r + 4} textAnchor="middle" fill="#8b909a" fontSize="2.2">
                {c.label ?? c.owner.slice(0, 10)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
