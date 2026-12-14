#!/usr/bin/env node
/**
 * panel-chat responsive-layer guard (responsive workstream 2026-09-30;
 * reviewer B: the layer had no guard). Pins, over src/panel_chat.css and the
 * generated transcript.css:
 *  A. the query containers (pc-thread on .pc-chat-thread in BOTH files,
 *     pc-composer, pc-chat) and that each is used by an @container rule;
 *  B. container thresholds stay at the desktop-safe 359.98px (0.2.1 rule: a
 *     420px desktop drawer keeps the 0.2.0 look) and viewport queries use only
 *     the named breakpoints;
 *  C. touch (pointer: coarse): 44px approval / workflow buttons, .pc-btn,
 *     icon buttons, JSON viewer toggles; composer textarea >= 16px
 *     (--font-size-input), never --font-size-lg;
 *  D. the composer auto-grows (field-sizing + --pc-composer-rows) with a
 *     viewport cap, and composers pad the home indicator (--safe-bottom).
 * Optional argv[2]: a candidate panel_chat.css path.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "");
const css = strip(readFileSync(process.argv[2] || join(here, "..", "src", "panel_chat.css"), "utf8"));
const transcript = strip(readFileSync(join(here, "..", "transcript.css"), "utf8"));
let failures = 0;
const fail = (m) => { failures += 1; console.error(`  FAIL ${m}`); };

const blocks_of = (src, re) => {
  const out = [];
  for (const m of src.matchAll(re)) {
    let i = m.index + m[0].length, depth = 1;
    while (depth && i < src.length) { if (src[i] === "{") depth += 1; else if (src[i] === "}") depth -= 1; i += 1; }
    out.push(src.slice(m.index + m[0].length, i - 1));
  }
  return out.join("\n");
};
const resolve = (block, sel) => {
  const decls = {};
  for (const r of block.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!r[1].split(",").map((x) => x.trim()).includes(sel)) continue;
    for (const d of r[2].matchAll(/([a-z-]+)\s*:\s*([^;]+);/g)) decls[d[1]] = d[2].trim();
  }
  return decls;
};

// A. containers
const has_container = (src, sel, name) => new RegExp(`${sel.replace(/[.]/g, "\\.")}\\s*(,[^{]*)?\\{[^}]*container:\\s*${name}\\s*/\\s*inline-size`).test(src) || [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)].some((r) => r[1].split(",").map((x) => x.trim()).includes(sel) && new RegExp(`container:\\s*${name}\\s*/\\s*inline-size`).test(r[2]));
if (!has_container(css, ".pc-chat-thread", "pc-thread")) fail(".pc-chat-thread must be the pc-thread container (panel_chat.css)");
if (!has_container(transcript, ".pc-chat-thread", "pc-thread")) fail(".pc-chat-thread must be the pc-thread container in the generated transcript.css");
if (!has_container(css, ".pc-composer", "pc-composer")) fail(".pc-composer must be the pc-composer container");
for (const sel of [".pc-workflow-chat", ".pc-assistant"]) if (!has_container(css, sel, "pc-chat")) fail(`${sel} must be a pc-chat container`);
for (const name of ["pc-thread", "pc-composer", "pc-chat"]) if (!css.includes(`@container ${name} `)) fail(`no @container ${name} rule uses the declared container`);

// B. thresholds
// The one exception: the jump buttons' band (a thread under 480px has no room for their gutter),
// a block holding only `.pc-chat-jump` rules.
const jump_only = (at) => { const body = blocks_of(css.slice(at), /^@container[^{]*\{/g); return [...body.matchAll(/([^{}]+)\{/g)].every((r) => r[1].trim().startsWith(".pc-chat-jump")); };
for (const m of css.matchAll(/@container\s+(pc-[a-z]+)\s*\(max-width:\s*([\d.]+px)\)/g)) if (m[2] !== "359.98px" && !(m[1] === "pc-thread" && m[2] === "479.98px" && jump_only(m.index))) fail(`@container ${m[1]} (max-width: ${m[2]}): container rules fire below 360px only (a 420px desktop drawer keeps the 0.2.0 look)`);
const NAMED = new Set(["479.98px", "767.98px", "1023.98px", "1439.98px"]);
for (const m of css.matchAll(/@media([^{]*)\{/g)) for (const w of m[1].matchAll(/max-width:\s*([\d.]+px)/g)) if (!NAMED.has(w[1])) fail(`@media max-width ${w[1]} is not a named breakpoint`);
if (!/@media \(max-width: 479\.98px\)\s*\{[^}]*\.pc-tool-activity__preview/.test(css)) fail("phones must keep stacked tool rows via the 479.98px viewport fallback");

// C. touch
const coarse = blocks_of(css, /@media\s*\(pointer:\s*coarse\)\s*\{/g);
for (const sel of [".pc-btn", ".pc-workflow-interaction button", ".pc-workflow-chat__stop", ".pc-workflow-chat__error button", ".pc-assistant__suggestion", ".pc-ws__btn", ".pc-ws__entry", ".pc-tool-activity__summary", ".pc-chat-media__file-open", ".pc-chat-media__transcript > summary", ".pc-workflow-interaction__review > summary", ".pc-attachment-chip__action", ".pc-workflow-chat__steer-mode"]) {
  const v = resolve(coarse, sel)["min-height"] || "";
  if (!/^var\(--tap-min, 44px\)$|^44px$/.test(v)) fail(`coarse: ${sel} must reach 44px (min-height var(--tap-min, 44px)), got "${v}"`);
}
for (const sel of [".pc-workflow-chat__icon-button", ".pc-ws__icon-btn", ".pc-json-string__toggle"]) {
  const d = resolve(coarse, sel);
  if (!/tap-min|44px/.test(d["min-width"] || "") || !/tap-min|44px/.test(d["min-height"] || "")) fail(`coarse: ${sel} must be 44px in both axes`);
}
{
  const d = resolve(coarse, ".pc-chat-icon-btn");
  if (!/tap-min/.test(d.width || "") || !/tap-min/.test(d.height || "")) fail("coarse: .pc-chat-icon-btn must be tap-min sized");
}
if (!/tap-min/.test(resolve(coarse, ".pc-json-viewer__summary")["padding-block"] || "")) fail("coarse: JSON viewer disclosure lines must pad to a 44px row");
{
  const f = resolve(coarse, ".pc-composer__textarea")["font-size"] || "";
  if (!/--font-size-input/.test(f) || /^var\(--font-size-lg/.test(f)) fail(`coarse: the composer textarea must use --font-size-input (>= 16px; --font-size-lg is fluid-safe only by accident), got "${f}"`);
}
if (!/--font-size-input/.test(resolve(coarse, ".pc-workflow-interaction textarea")["font-size"] || "")) fail("coarse: the ask-user textarea must use --font-size-input");

// D. composer growth + safe area
const supports = blocks_of(css, /@supports\s*\(field-sizing:\s*content\)\s*\{/g);
const fs = resolve(supports, ".pc-composer__textarea");
if (fs["field-sizing"] !== "content" || !/--pc-composer-rows/.test(fs["min-height"] || "")) fail("the composer textarea must auto-grow (field-sizing: content, min-height from --pc-composer-rows)");
if (!/\.pc-composer__textarea\s*\{[^}]*max-height:\s*calc\(var\(--vh-full, 100vh\) \* 0\.4\)/.test(css)) fail("the composer textarea growth must be capped at 40% of --vh-full");
for (const sel of [".pc-workflow-chat__composer", ".pc-assistant__composer"]) {
  const all = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((r) => r[1].split(",").map((x) => x.trim()).includes(sel)).map((r) => r[2]).join(";");
  if (!/padding-bottom:\s*max\(10px, var\(--safe-bottom, 0px\)\)/.test(all)) fail(`${sel} must clear the home indicator (padding-bottom: max(10px, var(--safe-bottom, 0px)))`);
}

// E. an automation run's footer and the thread's jump buttons on a phone (2026-11-28: footer
// actions were 15px tall; at 400px the stacked jump buttons sat over message text).
for (const sel of [".pc-auto-foot__action", ".pc-auto-foot__sent-message > summary", ".pc-auto-foot a"]) {
  if (resolve(coarse, sel)["min-height"] !== "var(--tap-min, 44px)") fail(`coarse: the run footer's ${sel} must be a 44px row (min-height: var(--tap-min, 44px))`);
}
// Context is one short word (41px at 12px): its touch target is 44px wide as well (2026-11-28).
if (resolve(coarse, ".pc-auto-foot__action")["min-width"] !== "var(--tap-min, 44px)") fail("coarse: the run footer's Context button must be 44px wide too (min-width: var(--tap-min, 44px))");
{
  const one = resolve(css, ".pc-composer.pc-composer--compact[data-one-row]");
  if (one["flex-direction"] !== "row") fail("a one-line composer (rows=1) puts the actions beside the text: flex-direction: row");
  if (resolve(css, ".pc-composer--compact[data-one-row] > .pc-composer__textarea")["min-width"] !== "12ch") fail("a one-line composer keeps the text at least 12ch wide (wide actions wrap)");
}
if (resolve(coarse, ".pc-auto-foot button")["min-height"] !== "var(--tap-min, 44px)" || resolve(coarse, ".pc-auto-foot button")["min-width"] !== "var(--tap-min, 44px)") fail("coarse: the host's run actions in a footer are 44px targets (.pc-auto-foot button)");
{
  // A narrow THREAD (a phone, a 320px drawer on a desktop): a container query on the thread.
  const phone = blocks_of(css, /@container pc-thread \(max-width: 479\.98px\)\s*\{/g);
  const wide = blocks_of(css, /@container pc-thread \(min-width: 480px\)\s*\{/g);
  if (resolve(wide, ".pc-chat-thread > :not(.pc-chat-jump):not(.pc-chat-errors-band)")["margin-inline-end"] !== "var(--pc-jump-gutter)") fail("a thread 480px and wider keeps a gutter for the jump buttons on their side (margin-inline-end: var(--pc-jump-gutter))");
  if (!/\.pc-chat-thread\s*\{\s*--pc-jump-gutter:\s*40px;/.test(css) || resolve(coarse, ".pc-chat-thread")["--pc-jump-gutter"] !== "48px") fail("the gutter is sized to the buttons: 40px, 48px on touch screens (44px buttons)");
  for (const v of ["status", "warn", "error", "report_bug", "report_feature"]) if (resolve(css, `.pc-chat-item--${v}`).width === "100%") fail(`.pc-chat-item--${v} must stretch (width: auto), never width: 100%: it would overflow the gutter`);
  if (/--pc-jump-lift/.test(css)) fail("the jump buttons sit at a fixed spot (no measured lift)");
  // The hidden-errors line: its own opaque band across the thread while stuck (2026-12 review: the
  // pill overlaid message text and a sliver of the bubble above showed beside it).
  const errBand = resolve(css, ".pc-chat-errors-band");
  if (errBand.position !== "sticky" || errBand["align-self"] !== "stretch" || !/--pc-thread-bg/.test(errBand.background || "")) fail(`the errors line sits in a sticky, full-width, opaque band (position: sticky; align-self: stretch; background: var(--pc-thread-bg, …)), got ${JSON.stringify(errBand)}`);
  if (resolve(css, ".pc-chat-errors").position === "sticky") fail("the pill itself is not sticky: the band is");
  const band = resolve(phone, ".pc-chat-jump");
  if (band.height !== "var(--tap-min, 44px)" || band["align-self"] !== "stretch") fail(`phone: the jump row must be a real 44px band across the thread's bottom edge (height: var(--tap-min, 44px); align-self: stretch), got ${JSON.stringify(band)}`);
  if (!/^var\(--pc-thread-bg,/.test(resolve(phone, ".pc-chat-jump::before").background || "")) fail("phone: the jump band must put the thread's own background behind the buttons (::before background var(--pc-thread-bg, …)), so text scrolls under the edge, never under a button");
  const st = resolve(phone, ".pc-chat-jump__stack");
  if (st["flex-direction"] !== "row" || st.bottom !== "0") fail(`phone: the jump buttons sit side by side at the band's bottom, never lifted over text (flex-direction: row; bottom: 0), got ${JSON.stringify(st)}`);
  const b = resolve(phone, ".pc-chat-jump__button");
  if (b.width !== "var(--tap-min, 44px)" || b.height !== "var(--tap-min, 44px)") fail("phone: each jump button keeps a 44px hit area");
  if (!/^\d+px$/.test(resolve(phone, ".pc-chat-jump__button::before").inset || "")) fail("phone: the visible circle is drawn smaller inside the 44px hit area (::before inset)");
  const tr = strip(readFileSync(join(here, "..", "transcript.css"), "utf8"));
  if (resolve(blocks_of(tr, /@container pc-thread \(max-width: 479\.98px\)\s*\{/g), ".pc-chat-jump").height !== "var(--tap-min, 44px)") fail("transcript.css lacks the phone jump band: regenerate it (node scripts/extract_transcript_slice.mjs)");
}

if (failures) { console.error(`check_responsive (panel-chat): ${failures} failure(s)`); process.exit(1); }
console.log("check_responsive (panel-chat): OK (containers, desktop-safe thresholds, 44px touch targets, 16px composer, auto-grow, safe area)");
