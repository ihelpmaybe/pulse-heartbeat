/** Small DOM helpers — keep API/user strings out of raw HTML. */

export function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function clearEl(el) {
  if (!el) return;
  while (el.firstChild) el.removeChild(el.firstChild);
}

/** Set note from plain parts; optional `code` tokens become <code>. */
export function setRichNote(el, parts) {
  clearEl(el);
  if (!el || !parts?.length) return;
  for (const part of parts) {
    if (part == null) continue;
    if (typeof part === "string") {
      el.appendChild(document.createTextNode(part));
      continue;
    }
    if (part.code) {
      const code = document.createElement("code");
      code.textContent = part.code;
      el.appendChild(code);
      continue;
    }
    if (part.strong) {
      const strong = document.createElement("strong");
      strong.textContent = part.strong;
      el.appendChild(strong);
      continue;
    }
    if (part.text) el.appendChild(document.createTextNode(part.text));
  }
}

export function renderStatCards(mount, cards) {
  clearEl(mount);
  if (!mount) return;
  for (const c of cards || []) {
    const card = document.createElement("div");
    card.className = "stat";
    const k = document.createElement("div");
    k.className = "k";
    k.textContent = c.k ?? "";
    const v = document.createElement("div");
    v.className = "v";
    v.textContent = c.v ?? "";
    const h = document.createElement("div");
    h.className = "h";
    h.textContent = c.h ?? "";
    card.append(k, v, h);
    mount.appendChild(card);
  }
}

export function renderEpGrid(mount, list, mapRow) {
  clearEl(mount);
  if (!mount) return;
  if (!list?.length) {
    const empty = document.createElement("div");
    empty.className = "ep";
    const name = document.createElement("div");
    name.className = "ep-name";
    name.textContent = "None configured";
    empty.appendChild(name);
    mount.appendChild(empty);
    return;
  }
  for (const item of list) {
    const row = mapRow(item);
    const art = document.createElement("article");
    art.className = "ep";
    if (row.ok != null) art.dataset.ok = row.ok ? "1" : "0";
    if (row.sync) art.dataset.sync = "1";
    const top = document.createElement("div");
    top.className = "ep-top";
    const name = document.createElement("div");
    name.className = "ep-name";
    name.textContent = row.name ?? "";
    const status = document.createElement("div");
    status.className = "ep-status";
    status.textContent = row.status ?? "";
    top.append(name, status);
    const line = document.createElement("div");
    line.className = "ep-line";
    for (const bit of row.lineBits || []) {
      if (bit.err) {
        const err = document.createElement("span");
        err.className = "ep-err";
        err.textContent = bit.err;
        if (line.childNodes.length) line.appendChild(document.createTextNode(" · "));
        line.appendChild(err);
      } else {
        if (line.childNodes.length) line.appendChild(document.createTextNode(" · "));
        line.appendChild(document.createTextNode(String(bit.text ?? "")));
      }
    }
    if (!line.childNodes.length) line.textContent = "—";
    art.append(top, line);
    mount.appendChild(art);
  }
}
