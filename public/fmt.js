export function fmtBlock(n) {
  if (n == null) return "—";
  return Number(n).toLocaleString();
}

export function fmtPct(n) {
  if (n == null) return "—";
  return `${n.toFixed(2)}%`;
}

export function fmtTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
