/** Footgun guards for URLs and async races. */

/**
 * Allow only http(s) or same-origin relative paths.
 * @param {string} raw
 * @param {string} [base]
 */
export function safeHref(raw, base = "http://127.0.0.1/") {
  const s = String(raw || "").trim();
  if (!s || s === "#") return "#";
  if (s.startsWith("/") || s.startsWith("./") || s.startsWith("../")) return s;
  try {
    const originBase =
      typeof location !== "undefined" && location?.href ? location.href : base;
    const u = new URL(s, originBase);
    if (u.protocol === "http:" || u.protocol === "https:") return u.href;
  } catch {
    /* fall through */
  }
  return "#";
}

export function createRenderGate() {
  let gen = 0;
  return {
    next() {
      gen += 1;
      return gen;
    },
    isCurrent(token) {
      return token === gen;
    },
  };
}
