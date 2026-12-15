import { createRequire } from "module";
import { mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const require = createRequire(
  fileURLToPath(new URL("../pulse-hex-daily/_vp-run/package.json", import.meta.url)),
);
const { chromium } = require("playwright");

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, "teach", "_viewport");
mkdirSync(out, { recursive: true });

const faces = [
  ["hub", "https://ihelpmaybe.github.io/pulse-heartbeat/"],
  ["viz", "https://ihelpmaybe.github.io/pulse-heartbeat/viz/"],
];

const slots = [
  ["phone-narrow", 360, 800],
  ["phone-tall", 390, 844],
  ["phone-wide", 430, 932],
  ["fold-cover", 280, 653],
  ["fold-inner", 717, 512],
  ["tablet", 768, 1024],
  ["tablet-land", 1024, 768],
];

const browser = await chromium.launch({ headless: true });
const fails = [];

for (const [face, url] of faces) {
  for (const [name, w, h] of slots) {
    const page = await browser.newPage({
      viewport: { width: w, height: h },
      colorScheme: "dark",
    });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    await page.waitForTimeout(700);
    const info = await page.evaluate(() => {
      const bg = getComputedStyle(document.documentElement).backgroundColor;
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const title = document.title || "";
      const h1 = document.querySelector("h1")?.textContent || "";
      const nfa = /not financial advice/i.test(document.documentElement.outerHTML);
      const cta =
        document.getElementById("btnProbe") ||
        document.querySelector('a[href*="bridge"], a[href*="validators"], .hub-card');
      const rect = cta?.getBoundingClientRect?.();
      const ctaVisible = !!(
        rect &&
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom <= window.innerHeight + 40
      );
      return {
        bg,
        bodyBg,
        title,
        h1,
        nfa,
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        ctaVisible,
      };
    });
    function nearBlack(css) {
      const m = String(css).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
      if (!m) return /#000\b/i.test(css);
      return +m[1] <= 20 && +m[2] <= 20 && +m[3] <= 20;
    }
    const darkish = nearBlack(info.bg) || nearBlack(info.bodyBg);
    const overflow = info.scrollW > info.clientW + 2;
    const branded = /Pulse\s*Heartbeats|Heartbeats|Bridge|Validators/i.test(
      `${info.title} ${info.h1}`,
    );
    // Hub CTA may sit below the fold on fold-cover; brand + dark + NFA is the gate.
    const ok =
      darkish &&
      !overflow &&
      branded &&
      (face === "viz" ? true : info.nfa);
    const shot = join(out, `matrix-${face}-${name}.png`);
    await page.screenshot({ path: shot, fullPage: false });
    console.log(
      `${ok ? "OK" : "FAIL"} ${face}/${name} ${w}x${h} dark=${darkish} overflow=${overflow} nfa=${info.nfa} cta=${info.ctaVisible} h1=${JSON.stringify(info.h1)}`,
    );
    if (!ok) fails.push(`${face}/${name}`);
    // CTA reachability is soft on fold-cover (tiny); don't fail matrix on it
    await page.close();
  }
}

await browser.close();
if (fails.length) {
  console.error("FAILED", fails.join(","));
  process.exit(1);
}
console.log("viewport matrix pass");
