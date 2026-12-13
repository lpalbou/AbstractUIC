#!/usr/bin/env node
/**
 * The thread's general behaviours in a real browser (installed Google Chrome, one page at a time):
 * - an automation with many failed runs: the earlier ones hidden, ONE toggle at the top, Show keeps
 *   the reading position, the newest failed run visible;
 * - a send that fails: the person's bubble stays "Not sent" with the reason and Retry; Retry goes
 *   through `onSend` again and, on success, leaves no copy;
 * - the jump buttons: shown by the person's scroll (a wheel), two circles at the bottom right.
 * In a dark and a light theme. Not part of `npm test` (it needs Chrome and Playwright):
 *   CHAT_PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node scripts/check_chat_threads_browser.mjs
 * `SHOTS_DIR=<dir>` saves a screenshot per scene and theme; `PANEL_CHAT_DIST=<dir>` renders another
 * build's dist (e.g. the previous release, for before/after pictures; its behaviour checks are then skipped).
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, mkdirSync } from "node:fs";
import { build } from "esbuild";
import { pathToFileURL, fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = resolve(process.env.PANEL_CHAT_DIST || resolve(root, "dist"));
const other = Boolean(process.env.PANEL_CHAT_DIST);
const shots = process.env.SHOTS_DIR || "";
const { chromium } = await import(
  pathToFileURL(process.env.CHAT_PLAYWRIGHT_MODULE || resolve(root, "../../abstractassistant/web/node_modules/playwright/index.mjs")).href
);
const bundle = await build({
  stdin: {
    contents: `
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { AutomationChat, WorkflowChat } from ${JSON.stringify(resolve(dist, "index.js"))};
const scene = new URLSearchParams(location.search).get("scene");
const fired = (i) => new Date(Date.UTC(2026, 10, 1, 8) + i * 3600e3).toISOString();
const row = (i, extra = {}) => ({ run_id: "run-" + i, index: i, attempts: 1, fired_at: fired(i), finished_at: fired(i), status: "completed",
  trigger: { source_id: "schedule", summary: "schedule: every hour" }, user_turn: "Check the build and report.", task: "Check the build and report.",
  answer: "The build is green. 214 tests passed.", notify: null, artifacts: [], waits: [], ledger_url: "", ...extra });
const failed = (i) => row(i, { status: "failed", answer: "", failure: { reason_code: "occurrence_failed", message: "The run finished without success and gave no reason." } });
function Automation() {
  const rows = [row(88), row(89), ...Array.from({ length: 28 }, (_, k) => failed(90 + k)), row(118, { answer: "Back to green: the flaky test is fixed." })];
  // 12 of the failed runs are unseen results, and so is the newest (successful) run.
  const items = [...Array.from({ length: 12 }, (_, k) => 100 + k), 118].map((i) => ({ kind: "notify", automation_id: "a1", run_id: "run-" + i, index: i, at: fired(i), title: "", cursor: "c" + i }));
  const summary = { automation_id: "a1", title: "Nightly build", status: "active", occurrence_count: rows.length, current_occurrence: null, attention: { items, waits: [], pending_waits: 0, unseen_count: 13 } };
  window.seen = [];
  return <AutomationChat summary={summary} occurrences={rows} onSeen={async (c) => { window.seen.push(c); }} />;
}
window.calls = 0;
window.failNext = true;
function FailedSend() {
  const [messages, setMessages] = useState([
    { id: "u1", role: "user", content: "What changed in the last release?" },
    { id: "a1", role: "assistant", content: "The release moved the jump buttons into every chat and fixed two layout bugs on phones." },
  ]);
  const [draft, setDraft] = useState("Summarise the open issues for me.");
  return <WorkflowChat messages={messages} draft={draft} onDraftChange={setDraft} onSend={async (text) => {
    window.calls += 1;
    await new Promise((r) => setTimeout(r, 300));
    if (window.failNext) throw new Error("Connect to your gateway first.");
    setMessages((m) => [...m, { id: "u" + m.length, role: "user", content: text }]);
    setDraft("");
  }} />;
}
function FullWidth() {
  const messages = [{ id: "u1", role: "user", content: "Run the build" }, ...Array.from({ length: 8 }, (_, i) => ({ id: "s" + i, role: "system", level: i % 2 ? "warn" : undefined, title: "Status", content: "A full-width status card " + i + " with enough words to reach across the whole thread width." })), { id: "u2", role: "user", content: "And now?" }, { id: "e", role: "system", level: "error", title: "Failed", content: "The run finished without success and gave no reason." }];
  return <WorkflowChat messages={messages} draft="" onDraftChange={() => {}} onSend={async () => {}} />;
}
function Jump() {
  const messages = Array.from({ length: 40 }, (_, i) => ({ id: "m" + i, role: i % 2 ? "assistant" : "user", content: i % 2 ? "Answer " + i + ": " + "a longer reply that wraps over a couple of lines so the thread scrolls. ".repeat(2) : "Question " + i }));
  return <WorkflowChat messages={messages} draft="" onDraftChange={() => {}} onSend={async () => {}} />;
}
createRoot(document.getElementById("root")).render(scene === "automation" ? <Automation /> : scene === "send" ? <FailedSend /> : scene === "wide" ? <FullWidth /> : <Jump />);`,
    resolveDir: dirname(dist),
    loader: "tsx",
  },
  bundle: true,
  write: false,
  format: "esm",
  logLevel: "error",
});
const css = readFileSync(resolve(root, other ? resolve(dist, "../src/panel_chat.css") : "src/panel_chat.css"), "utf8") + readFileSync(resolve(root, "../ui-kit/src/theme.css"), "utf8");
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  const theme = url.searchParams.get("theme") || "dark";
  res.setHeader("Content-Type", url.pathname === "/app.js" ? "text/javascript" : url.pathname === "/style.css" ? "text/css" : "text/html");
  res.end(
    url.pathname === "/app.js"
      ? bundle.outputFiles[0].contents
      : url.pathname === "/style.css"
        ? css
        : `<!doctype html><html class="theme-${theme}"><link rel="stylesheet" href="/style.css"><style>*,*::before,*::after{box-sizing:border-box}body{margin:0;background:var(--bg-primary);color:var(--text-primary);font-family:system-ui}#root{height:100vh;max-width:820px;margin:auto;display:flex;flex-direction:column}#root>.pc-workflow-chat{flex:1;min-height:0}</style><div id="root"></div><script type="module" src="/app.js"></script>`,
  );
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
if (shots) mkdirSync(shots, { recursive: true });
const shot = async (page, name) => {
  if (shots) await page.screenshot({ path: resolve(shots, `${name}.png`) });
};
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
  const context = await browser.newContext({ viewport: { width: 900, height: 760 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const theme of ["dark", "light"]) {
    // --- an automation with many failed runs
    await page.goto(`${base}/?scene=automation&theme=${theme}`);
    await page.locator(".pc-chat-item").first().waitFor();
    await page.waitForTimeout(300);
    await shot(page, `automation-${theme}`);
    if (!other) {
      const toggle = page.getByRole("button", { name: "Show" });
      assert.equal(await page.locator("[data-unseen]").count(), 1, "only the visible unseen run draws its own New");
      // The line on screen is the hidden runs' New: acknowledged in order, then the newer run, without Show.
      await page.bringToFront();
      await page.waitForFunction(() => window.seen.includes("c118"), null, { timeout: 5000 });
      const seen = await page.evaluate(() => window.seen);
      assert.ok(seen.at(-1) === "c118" && seen.length <= 2 && seen.every((c) => c === "c111" || c === "c118"), "the 12 hidden and the newer visible run acknowledged in at most two /seen calls: " + JSON.stringify(seen));
      await page.waitForTimeout(600);
      assert.equal(await page.locator(".pc-chat-errors__label").textContent(), "28 failed runs hidden, 12 new", "the line keeps saying new for the visit");
      // The seen probe covers no control: the Show button's bottom pixel row is the button's.
      assert.equal(await page.evaluate(() => { const b = document.querySelector('[data-action="toggle-errors"]').getBoundingClientRect(); const hit = document.elementFromPoint(b.left + b.width / 2, b.bottom - 0.5); return Boolean(hit && hit.closest('[data-action="toggle-errors"]')); }), true, "the Show button keeps its bottom row");
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      assert.equal(await page.locator(".pc-chat-item--error").count(), 0, "earlier failed runs hidden");
      assert.ok(await toggle.isVisible(), "the toggle is on screen at the bottom of a long thread (sticky)");
      // Show keeps the reading position: the last answer stays where it is.
      const last = page.locator(".pc-chat-item--assistant").last();
      const before = (await last.boundingBox()).y;
      await toggle.click();
      await page.waitForTimeout(100);
      assert.equal(await page.locator(".pc-chat-item--error").count(), 28);
      // Their "New" stays, as for any acknowledged result, until the host re-reads (this host does not).
      assert.equal(await page.locator("[data-unseen]").count(), 13, "Show draws the runs with their New");
      const after = (await last.boundingBox()).y;
      assert.ok(Math.abs(after - before) < 2, "showing keeps what the person reads in place");
      await shot(page, `automation-shown-${theme}`);
    }
    // --- a send that fails
    await page.goto(`${base}/?scene=send&theme=${theme}`);
    await page.getByRole("textbox", { name: "Message" }).press("Enter");
    await page.waitForTimeout(600);
    await shot(page, `failed-send-${theme}`);
    if (!other) {
      const bubble = page.locator(".pc-chat-item--unsent");
      assert.equal(await bubble.count(), 1);
      assert.match(await bubble.textContent(), /Summarise the open issues for me\.[\s\S]*Not sent[\s\S]*Connect to your gateway first\./);
      assert.equal(await page.getByRole("textbox", { name: "Message" }).inputValue(), "", "the words moved to the thread");
      assert.equal(await page.locator(".pc-workflow-chat__error").count(), 0, "no banner");
      await page.evaluate(() => (window.failNext = false));
      await bubble.getByRole("button", { name: "Retry" }).click();
      await page.locator('.pc-chat-item--unsent[data-unsent="sending"]').waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("data-action")), "retry-send", "focus stays on Retry while sending");
      await page.waitForTimeout(600);
      assert.equal(await page.locator(".pc-chat-item--unsent").count(), 0);
      assert.equal(await page.locator(".pc-chat-item--user", { hasText: "Summarise the open issues for me." }).count(), 1, "no duplicate");
      assert.equal(await page.evaluate(() => window.calls), 2, "Retry sent once");
      // Edit and Delete: focus to the message box.
      await page.evaluate(() => (window.failNext = true));
      const box = page.getByRole("textbox", { name: "Message" });
      for (const action of ["Edit", "Delete"]) {
        await box.fill("Another question");
        await box.press("Enter");
        await page.locator(".pc-chat-item--unsent").waitFor();
        await page.waitForTimeout(400);
        await page.locator(".pc-chat-item--unsent").getByRole("button", { name: action }).click();
        await page.waitForTimeout(100);
        assert.equal(await page.evaluate(() => document.activeElement?.tagName), "TEXTAREA", `focus to the message box after ${action}`);
        assert.equal(await box.inputValue(), action === "Edit" ? "Another question" : "", `${action}: the box`);
      }
    }
    // --- full-width cards at 600 px with a border-box reset: no sideways scroll, nothing under the buttons
    if (!other) {
      await page.setViewportSize({ width: 600, height: 700 });
      await page.goto(`${base}/?scene=wide&theme=${theme}`);
      await page.locator(".pc-chat-item").first().waitFor();
      const tb = await page.locator(".pc-chat-thread").boundingBox();
      await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
      await page.mouse.wheel(0, -500);
      await page.waitForTimeout(250);
      const r = await page.evaluate(() => {
        const t = document.querySelector(".pc-chat-thread");
        const stack = document.querySelector(".pc-chat-jump__stack").getBoundingClientRect();
        const over = [...document.querySelectorAll(".pc-chat-item")].map((e) => e.getBoundingClientRect()).filter((b) => b.right > stack.left && b.left < stack.right && b.bottom > stack.top && b.top < stack.bottom).length;
        return { sideways: t.scrollWidth - t.clientWidth, over };
      });
      assert.equal(r.sideways, 0, "no horizontal scroll with full-width cards");
      assert.equal(r.over, 0, "no full-width card under the buttons");
      await shot(page, `full-width-600-${theme}`);
      await page.setViewportSize({ width: 900, height: 760 });
    }
    // --- the jump buttons: a fixed spot at the bottom right, over nothing, at every scroll position
    for (const width of [900, 320]) {
      await page.setViewportSize({ width, height: 760 });
      await page.goto(`${base}/?scene=jump&theme=${theme}`);
      await page.locator(".pc-chat-item").first().waitFor();
      await page.waitForTimeout(200);
      const thread = page.locator(".pc-chat-thread");
      const box = await thread.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      const spots = [];
      for (const [i, dy] of [-700, -900, -1300, -400].entries()) {
        await page.mouse.wheel(0, dy);
        await page.waitForTimeout(250);
        if (width === 900 || i === 0) await shot(page, `jump-${width}-${i + 1}-${theme}`);
        if (other) continue;
        const r = await page.evaluate(() => {
          const stack = document.querySelector(".pc-chat-jump__stack").getBoundingClientRect();
          const hit = [...document.querySelectorAll(".pc-chat-item, .pc-chat-item button")].map((e) => e.getBoundingClientRect()).filter((b) => b.right > stack.left && b.left < stack.right && b.bottom > stack.top && b.top < stack.bottom && b.height > 0);
          const vis = getComputedStyle(document.querySelector(".pc-chat-jump__stack")).opacity;
          return { x: Math.round(stack.left), y: Math.round(stack.top), over: hit.length, vis };
        });
        assert.equal(r.vis, "1", "the person's scroll shows them");
        // Wide: in the gutter, over nothing. Narrow: the band (the chat's surface behind the buttons)
        // is the thread's bottom edge; messages scroll under the edge, never under a bare button.
        if (width === 900) assert.equal(r.over, 0, `width ${width}: the buttons cover no message, no action (scroll stop ${i + 1})`);
        else assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".pc-chat-jump"), "::before").opacity), "1", "narrow: the band's surface is behind the buttons");
        spots.push(`${r.x},${r.y}`);
      }
      if (!other) {
        assert.equal(new Set(spots).size, 1, `width ${width}: one fixed spot (${spots.join(" ")})`);
        const up = await page.getByRole("button", { name: "Go to the beginning" }).boundingBox();
        const down = await page.getByRole("button", { name: "Go to the latest" }).boundingBox();
        if (width === 900) assert.ok(Math.abs(up.x - down.x) < 1 && up.y < down.y, "one above the other");
        else assert.ok(Math.abs(up.y - down.y) < 1, "narrow thread: side by side in the band");
      }
    }
    await page.setViewportSize({ width: 900, height: 760 });
  }
  assert.deepEqual(errors, []);
  console.log(`check_chat_threads_browser: OK${other ? " (pictures of another build only)" : ""}${shots ? ` (screenshots in ${shots})` : ""}`);
} finally {
  await browser?.close();
  server.close();
}
