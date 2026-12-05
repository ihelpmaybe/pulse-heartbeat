import fs from "node:fs";
import path from "node:path";

/**
 * Build Projects dropdown items (local extras + optional desk list).
 * Desk paths are local-only — never ship vault paths into static Pages.
 */
export function loadProjectsMenu(root, readProjectsCfg) {
  const cfg = {
    deskBase: "http://127.0.0.1:8765",
    deskProjectsPath: "../tts/out/projects.json",
    currentId: "pulse-heartbeat",
    extras: [],
    ...readProjectsCfg(),
  };

  const items = [];
  const seen = new Set();

  for (const ex of cfg.extras || []) {
    if (!ex?.name || !ex?.href) continue;
    const id = ex.id || ex.href;
    if (seen.has(id)) continue;
    seen.add(id);
    items.push({
      id,
      name: ex.name,
      href: ex.href,
      note: ex.note || null,
      source: "local",
      current: id === cfg.currentId,
    });
  }

  const deskPath = path.resolve(root, cfg.deskProjectsPath || "../tts/out/projects.json");
  try {
    if (fs.existsSync(deskPath)) {
      const desk = JSON.parse(fs.readFileSync(deskPath, "utf8"));
      const deskBase = (cfg.deskBase || "http://127.0.0.1:8765").replace(/\/$/, "");
      for (const p of desk.projects || []) {
        if (!p?.name || p.status === "parked") continue;
        if (!p.url) continue;
        const href = String(p.url).startsWith("http")
          ? p.url
          : `${deskBase}${p.url.startsWith("/") ? p.url : `/${p.url}`}`;
        const id = `desk:${p.name}`;
        if (seen.has(id) || seen.has(href)) continue;
        seen.add(id);
        seen.add(href);
        items.push({
          id,
          name: p.name,
          href,
          note: "desk",
          source: "desk",
          current: false,
        });
      }
    }
  } catch (err) {
    console.error("[projects]", err?.message || err);
  }

  return { ok: true, items, deskBase: cfg.deskBase };
}
