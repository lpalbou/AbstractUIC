#!/usr/bin/env node
/**
 * `AutomationView` (0.9.18): one automation's page, the same in every app. The runs keep at least
 * 55% of the height: the full header stays only while it leaves them that much (`automationHeaderCompact`,
 * measured on the view); otherwise ONE row (the host's start, title, state, Controls) and the full
 * card opens OVER the runs (aria-expanded, focus in and back). On a short pane the chips are one
 * swipeable row and the composer starts at one line. No DOM: the hook harness. Run after `npm run build`.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mount, find } from "./hook_harness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const pc = await import(join(here, "..", "dist", "index.js"));
const uk = await import("@abstractframework/ui-kit");
const { AutomationView, AutomationChat, automationHeaderCompact, AUTOMATION_THREAD_SHARE, AUTOMATION_SHORT_PANE_PX } = pc;
let failures = 0;
let checks = 0;
const check = (name, cond, detail) => {
  checks += 1;
  if (!cond) {
    failures += 1;
    console.error(`  FAIL ${name}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ""}`);
  }
};
const h = React.createElement;

check("rule: the runs' share is 55%, a short pane under 600px", AUTOMATION_THREAD_SHARE === 0.55 && AUTOMATION_SHORT_PANE_PX === 600);
check("rule: a header leaving the runs ≥ 55% stays full", automationHeaderCompact(900, 300) === false && automationHeaderCompact(900, 405) === false);
check("rule: one leaving them less is compact", automationHeaderCompact(900, 406) === true && automationHeaderCompact(390, 250) === true);
check("rule: no height measured yet → full", automationHeaderCompact(0, 500) === false);

const { readFileSync } = await import("node:fs");
const list = JSON.parse(readFileSync(join(here, "..", "..", "ui-kit", "scripts", "fixtures", "automations", "list.json"), "utf8")).items;
const summary = { ...list.find((x) => x.title === "Inbox triage"), automation_id: "a1", title: "A very long automation title that will not fit on one row of a phone at all" };
const header = { summary, occurrences: [], triggerSources: [], busy: false, previewSchedule: async () => ({}), onRevise: async () => ({}), onCommand: async () => ({}) };
const chat = { summary, occurrences: [] };
const props = { header, chat, start: h("button", { type: "button", id: "back" }, "Back") };
const plain = renderToStaticMarkup(h(AutomationView, props));
check("markup: the header card, then the runs, the host's start in the top row", plain.includes('class="pc-automation-view"') && plain.includes("af-auto-headcard") && plain.indexOf("af-auto-headcard") < plain.indexOf("pc-automation-chat") && plain.includes('id="back"'));

function view(page, threadHeight) {
  // Mounted on another automation, then this one: the measurement runs once the view's element is known.
  const t = mount(AutomationView, { ...props, header: { ...header, summary: { ...summary, automation_id: "a0" } } });
  const root = { clientHeight: page, querySelector: (sel) => (sel === ".pc-chat-thread" ? { clientHeight: threadHeight } : null) };
  t.tree.ref.current = root;
  t.rerender({ header });
  return t;
}
{
  // 900px page, the full header leaving the thread 600px (67%): full.
  const t = view(900, 600);
  check("measured: a tall page keeps the full header", t.tree.props["data-header"] === "full" && !find(t.tree, (n) => n.props?.["data-action"] === "toggle-header"));
}
{
  // 650px page, the full header leaving the thread 177px (27%): compact; the card hidden.
  const t = view(650, 177);
  const toggle = () => find(t.tree, (n) => n.props?.["data-action"] === "toggle-header");
  const head = () => find(t.tree, (n) => n.props?.className === "pc-automation-view__head");
  check("measured: a short page makes the header ONE row with Controls", t.tree.props["data-header"] === "compact" && toggle()?.props["aria-expanded"] === false && head()?.props.hidden === true);
  check("compact: the title and the state in the row", Boolean(find(t.tree, (n) => n.props?.className === "pc-automation-view__title")) && Boolean(find(t.tree, (n) => n.type === uk.AutomationStateLabel)));
  toggle().props.onClick();
  t.render();
  check("Controls: opens the full card over the runs (aria-expanded, shown)", toggle().props["aria-expanded"] === true && head().props.hidden === false && find(t.tree, (n) => n.props?.className === "pc-automation-view__top")?.props["data-expanded"] === "true");
  toggle().props.onClick();
  t.render();
  check("Hide controls: closes it", toggle().props["aria-expanded"] === false && head().props.hidden === true);
  check("650px is not a short pane: chips wrap, the composer from two lines", find(t.tree, (n) => n.type === uk.AutomationHeaderCard)?.props.chipRow === undefined && find(t.tree, (n) => n.type === AutomationChat)?.props.composerRows === undefined);
}
{
  const t = view(390, 120);
  check("short pane (<600px): chips on one row, the composer from one line", find(t.tree, (n) => n.type === uk.AutomationHeaderCard)?.props.chipRow === "scroll" && find(t.tree, (n) => n.type === AutomationChat)?.props.composerRows === 1);
}

{
  // Anti-flapping: once compact, the full header's last measurement decides (a taller page alone
  // does not bring it back until the full header would leave the runs 55%).
  const t = view(650, 177);
  const root = t.tree.ref.current;
  root.clientHeight = 700;
  root.querySelector = (sel) => (sel === ".pc-chat-thread" ? { clientHeight: 600 } : null);
  t.rerender({ header: { ...header, summary: { ...summary, automation_id: "a2" } } });
  check("re-measure while compact: a little taller stays compact (no flapping)", t.tree.props["data-header"] === "compact");
  root.clientHeight = 1400;
  t.rerender({ header: { ...header, summary: { ...summary, automation_id: "a3" } } });
  check("re-measure while compact: tall enough for the full header → full", t.tree.props["data-header"] === "full");
}
{
  const notes = h("span", { id: "note" }, "A long status note");
  const t = mount(AutomationView, { ...props, notes, header: { ...header, summary: { ...summary, automation_id: "b0" } } });
  t.tree.ref.current = { clientHeight: 650, querySelector: (sel) => (sel === ".pc-chat-thread" ? { clientHeight: 177 } : null) };
  t.rerender({ header });
  const head = find(t.tree, (n) => n.props?.className === "pc-automation-view__head");
  const row = find(t.tree, (n) => n.props?.className === "pc-automation-view__row");
  check("compact: the notes move into the card (the row stays one line)", Boolean(find(head, (n) => n.props?.id === "note")) && !find(row, (n) => n.props?.id === "note"));
  check("the chat is not remounted per automation (a Not-sent message survives a round trip)", find(t.tree, (n) => n.type === AutomationChat)?.key == null);
}
{
  // RovingToolbar: every action group is ONE tab stop; arrows move; keys in a disclosure body stay.
  const { RovingToolbar } = pc;
  const t = mount(RovingToolbar, { label: "Run #1", children: null });
  let focused = null;
  const el = (tag) => ({ tagName: tag, tabIndex: 0, closest: () => null, focus() { focused = this; } });
  const items = [el("BUTTON"), el("BUTTON"), el("A")];
  t.tree.ref.current = { querySelectorAll: () => items, contains: () => true };
  t.render();
  check("roving: one tab stop (the first), the others -1", items.map((i) => i.tabIndex).join() === "0,-1,-1");
  t.tree.props.onKeyDown({ key: "ArrowRight", target: items[0], preventDefault() {} });
  check("roving: ArrowRight moves the stop and the focus", focused === items[1] && items.map((i) => i.tabIndex).join() === "-1,0,-1");
  focused = null;
  t.tree.props.onKeyDown({ key: "ArrowRight", target: { tagName: "A" }, preventDefault() {} });
  check("roving: keys from inside an opened disclosure body move nothing", focused === null);
}

if (failures) {
  console.error(`check_automation_view: ${failures} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`check_automation_view: OK (${checks} checks: the runs keep 55%, compact row with Controls over the runs, short pane)`);
