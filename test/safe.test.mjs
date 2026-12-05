import assert from "node:assert/strict";
import test from "node:test";
import { createRenderGate, safeHref } from "../public/safe.js";

test("safeHref allows https and relative", () => {
  assert.equal(safeHref("https://example.com/a"), "https://example.com/a");
  assert.equal(safeHref("/viz/"), "/viz/");
  assert.equal(safeHref("./x"), "./x");
  assert.equal(safeHref("../#bridge"), "../#bridge");
});

test("safeHref blocks javascript and odd schemes", () => {
  assert.equal(safeHref("javascript:alert(1)"), "#");
  assert.equal(safeHref("data:text/html,hi"), "#");
  assert.equal(safeHref(""), "#");
});

test("render gate ignores stale tokens", () => {
  const g = createRenderGate();
  const a = g.next();
  const b = g.next();
  assert.equal(g.isCurrent(a), false);
  assert.equal(g.isCurrent(b), true);
});
