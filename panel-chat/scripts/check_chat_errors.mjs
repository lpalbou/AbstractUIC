#!/usr/bin/env node
/**
 * Hidden errors in every thread (operator 2026-12-13: "by default, we should hide the errors with a
 * toggle to show/hide them … make it part of the general logic of chat"):
 * - `chatHiddenErrors` is THE rule: an earlier error is hidden with its turn (`turnKey`); never the
 *   newest entry, a kept id (a link's target, an unread result), a message that could not be sent,
 *   a live one; `count` = the errors hidden;
 * - ONE toggle at the top of the thread, a real button (`aria-expanded`), the count in words (the
 *   host's noun), controlled (`showErrors` / `onShowErrorsChange`) or not; a thread whose earlier
 *   entries are all errors still says why it looks empty;
 * - `openAt` reveals the message it opens at; showing / hiding keeps the reading position;
 * - the jump buttons are in every thread, `autoScroll={false}` included, and every chat of the kit
 *   draws its messages through `ChatThread`.
 * No DOM: static markup over dist plus the hook harness. Run after `npm run build`.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mount, byData, find, findAll, textOf } from "./hook_harness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const pc = await import(join(here, "..", "dist", "index.js"));
const { ChatThread, WorkflowChat, AssistantPanel, AutomationChat, CHAT_ERROR_WORDS, chatHiddenErrors, chatErrorsLabel } = pc;
let failures = 0;
let checks = 0;
const check = (name, cond, detail) => {
  checks += 1;
  if (!cond) {
    failures += 1;
    console.error(`  FAIL ${name}${detail !== undefined ? ` — ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`);
  }
};
const h = React.createElement;
const user = (id, content, extra = {}) => ({ id, role: "user", content, ...extra });
const answer = (id, content, extra = {}) => ({ id, role: "assistant", content, ...extra });
const error = (id, content, extra = {}) => ({ id, role: "system", level: "error", title: "Failed", content, ...extra });
const ids = (set) => [...set].map((m) => m.id);

// --- the rule ------------------------------------------------------------------------------------
{
  const thread = [user("u1", "hi"), error("e1", "boom"), user("u2", "again"), answer("a2", "ok"), error("e2", "boom 2")];
  const r = chatHiddenErrors(thread);
  check("rule: an earlier error is hidden, alone without a turn (the person's words stay)", JSON.stringify(ids(r.hidden)) === JSON.stringify(["e1"]) && r.count === 1, ids(r.hidden));
  check("rule: the newest entry, an error, is never hidden", !ids(r.hidden).includes("e2"));
  const runs = [
    user("t1", "task", { turnKey: "r1" }), error("f1", "failed", { turnKey: "r1" }),
    user("t2", "task", { turnKey: "r2" }), answer("a2", "fine", { turnKey: "r2" }),
    user("t3", "task", { turnKey: "r3" }), error("f3", "failed", { turnKey: "r3" }),
    user("t4", "task", { turnKey: "r4" }), error("f4", "failed", { turnKey: "r4" }),
  ];
  const rr = chatHiddenErrors(runs);
  check("rule: a failed run is hidden WITH its task (its turn)", JSON.stringify(ids(rr.hidden)) === JSON.stringify(["t1", "f1", "t3", "f3"]) && rr.count === 2, ids(rr.hidden));
  check("rule: the newest run (its turn) shows whole", !ids(rr.hidden).some((id) => id === "t4" || id === "f4"));
  const kept = chatHiddenErrors(runs, ["t1"]);
  check("rule: a kept id (a link's target, an unread result) keeps its whole turn", !ids(kept.hidden).includes("f1") && !ids(kept.hidden).includes("t1") && kept.count === 1);
  const live = chatHiddenErrors([user("u", "x", { turnKey: "r" }), error("e", "bad", { turnKey: "r" }), answer("w", "", { turnKey: "r", live: { callId: "c", reasoning: "" } }), user("u2", "next"), answer("z", "later")]);
  check("rule: a live message is never hidden (its error is)", !ids(live.hidden).includes("w") && ids(live.hidden).includes("e"));
  const unsent = chatHiddenErrors([user("u0", "first"), error("e", "bad"), user("n", "not sent", { unsent: { reason: "offline" } }), user("u1", "then"), answer("z", "later")]);
  check("rule: a message that could not be sent is never hidden", !ids(unsent.hidden).includes("n") && unsent.count === 1);
  check("rule: nothing to hide → empty, count 0", chatHiddenErrors([user("a", "b"), answer("c", "d")]).count === 0 && chatHiddenErrors([]).count === 0);
  // The newest entry is the last message that is NOT an unsent one (2026-12-13 review: an unsent
  // bubble at the end hid the error just before it).
  const tail = chatHiddenErrors([user("u1", "a"), answer("a1", "b"), user("u2", "c"), error("e2", "boom"), user("n", "retry me", { unsent: { reason: "offline" } })]);
  check("rule: an unsent message at the end does not hide the newest error", tail.count === 0, ids(tail.hidden));
  // An error newer than the person's last sent message belongs to the current turn (2026-12-13:
  // an error event of a run vanished mid-run as soon as the next message of that run arrived).
  const midRun = chatHiddenErrors([user("u1", "a"), answer("a1", "b"), error("old", "earlier"), user("u2", "go"), error("now", "tool failed"), answer("a2", "still working")]);
  check("rule: an error after the last user message is never hidden (the current turn)", !ids(midRun.hidden).includes("now") && ids(midRun.hidden).includes("old"), ids(midRun.hidden));
  check("rule: unread hidden messages are counted", chatHiddenErrors([user("u1", "a"), error("e1", "x"), user("u2", "b"), answer("a2", "c")], [], ["e1"]).unread === 1 && chatErrorsLabel(28, false, { one: "failed run", many: "failed runs" }, 12) === "28 failed runs hidden, 12 new");
  check("rule: warn level is not an error", chatHiddenErrors([{ id: "w", role: "system", level: "warn", content: "x" }, answer("z", "y")]).count === 0);
  check("words: generic default, singular and plural", chatErrorsLabel(1, false) === "1 error hidden" && chatErrorsLabel(28, false) === "28 errors hidden" && chatErrorsLabel(28, true) === "28 errors shown" && CHAT_ERROR_WORDS.show === "Show" && CHAT_ERROR_WORDS.hide === "Hide");
  check("words: the host's noun", chatErrorsLabel(28, false, { one: "failed run", many: "failed runs" }) === "28 failed runs hidden");
}

// --- the thread ------------------------------------------------------------------------------------
const thread = [user("u1", "hi"), error("e1", "first boom"), user("u2", "again"), error("e2", "second boom"), user("u3", "third"), answer("a3", "fine")];
{
  const plain = renderToStaticMarkup(h(ChatThread, { messages: thread }));
  check("thread: errors hidden by default", !plain.includes("first boom") && !plain.includes("second boom"));
  check("thread: ONE toggle at the top saying how many, a real button", (plain.match(/data-action="toggle-errors"/g) || []).length === 1 && plain.includes(">2 errors hidden</span>") && plain.includes('aria-expanded="false"') && plain.indexOf("pc-chat-errors") < plain.indexOf("pc-chat-item"));
  check("thread: the line sits in its own band across the thread", /<div class="pc-chat-errors-band"><div class="pc-chat-errors"/.test(plain));
  check("thread: the count is announced (polite live region) and describes the button", /<span id="[^"]+" class="pc-chat-errors__label" aria-live="polite">/.test(plain) && /aria-describedby="[^"]+"/.test(plain));
  const shown = renderToStaticMarkup(h(ChatThread, { messages: thread, showErrors: true }));
  check("thread: showErrors shows them, the toggle says Hide", shown.includes("first boom") && shown.includes(">2 errors shown</span>") && shown.includes(">Hide</button>") && shown.includes('aria-expanded="true"'));
  check("thread: no error, no toggle (markup as before)", !renderToStaticMarkup(h(ChatThread, { messages: [user("a", "b"), answer("c", "d")] })).includes("pc-chat-errors"));
  check("thread: the line counts the unread among the hidden", renderToStaticMarkup(h(ChatThread, { messages: thread, unreadIds: ["e1", "e2"] })).includes(">2 errors hidden, 2 new</span>"));
  check("thread: the host's noun", renderToStaticMarkup(h(ChatThread, { messages: thread, errorWords: { one: "failed turn", many: "failed turns" } })).includes(">2 failed turns hidden</span>"));
  check("thread: openAt reveals the message it opens at (a link to a hidden run)", renderToStaticMarkup(h(ChatThread, { messages: thread, openAt: { key: "k", messageId: "e1" } })).includes("first boom"));
  check("thread: keepVisible reveals too", renderToStaticMarkup(h(ChatThread, { messages: thread, keepVisible: ["e2"] })).includes("second boom"));
  // A thread whose earlier entries are all hidden errors says why it looks empty.
  const onlyErrors = renderToStaticMarkup(h(ChatThread, { messages: [error("x1", "a"), error("x2", "b"), error("x3", "c"), user("u", "and now?"), answer("ok", "now fine")], empty: h("p", null, "EMPTY") }));
  check("thread: everything earlier hidden → the toggle says why, never a blank or the empty state", onlyErrors.includes(">3 errors hidden</span>") && !onlyErrors.includes("EMPTY"));
}
{
  // Uncontrolled: the toggle flips the thread's own state and tells the host; controlled: only tells.
  const said = [];
  const t = mount(ChatThread, { messages: thread, onShowErrorsChange: (v) => said.push(v) });
  byData(t.tree, "data-action", "toggle-errors").props.onClick();
  t.render();
  const cards = () => findAll(t.tree, (n) => n.type === pc.ChatMessageCard).map((n) => n.props.message.id);
  check("toggle (uncontrolled): shows them and tells the host", cards().includes("e1") && cards().includes("e2") && JSON.stringify(said) === "[true]", cards());
  byData(t.tree, "data-action", "toggle-errors").props.onClick();
  t.render();
  check("toggle (uncontrolled): hides them again", !cards().includes("e1") && JSON.stringify(said) === "[true,false]");
  const c = mount(ChatThread, { messages: thread, showErrors: false, onShowErrorsChange: (v) => said.push(v) });
  byData(c.tree, "data-action", "toggle-errors").props.onClick();
  c.render();
  check("toggle (controlled): asks the host, shows nothing until it says so", !findAll(c.tree, (n) => n.type === pc.ChatMessageCard).some((n) => n.props.message.id === "e1") && said.at(-1) === true);
  c.rerender({ showErrors: true });
  check("toggle (controlled): the host's choice applies", findAll(c.tree, (n) => n.type === pc.ChatMessageCard).some((n) => n.props.message.id === "e1"));
}

// --- the reading position ------------------------------------------------------------------------
// A stand-in scroll surface whose children follow the CURRENT tree (each element 100px, in order).
function surface(t) {
  const listeners = [];
  const els = () => [].concat(...(t.tree.props.children || []).map((c) => (Array.isArray(c) ? c : [c]))).filter((c) => c && typeof c === "object");
  const list = {
    scrollTop: 0,
    clientHeight: 300,
    get scrollHeight() {
      return els().length * 100;
    },
    getBoundingClientRect: () => ({ top: 50, bottom: 350 }),
    addEventListener: (type, fn) => type === "scroll" && listeners.push(fn),
    removeEventListener() {},
    querySelectorAll: () => [],
    get children() {
      return els().map((el, i) => ({ key: el.key, getBoundingClientRect: () => ({ top: 50 + i * 100 - list.scrollTop, bottom: 150 + i * 100 - list.scrollTop }) }));
    },
    topOf(key) {
      const i = els().findIndex((el) => el.key === key);
      return i < 0 ? null : 50 + i * 100 - list.scrollTop;
    },
    scrollBy(top) {
      list.scrollTop = top;
      for (const fn of listeners) fn({ type: "scroll" });
    },
  };
  return list;
}
{
  const long = [user("u1", "a"), error("e1", "boom"), user("u2", "b"), error("e2", "boom"), user("u3", "c"), answer("a3", "d"), user("u4", "e"), answer("a4", "f"), user("u5", "g"), answer("a5", "h")];
  const t = mount(ChatThread, { messages: long, autoScroll: false });
  const list = surface(t);
  t.tree.ref.current = list;
  t.rerender({ autoScroll: true });
  list.scrollBy(300); // the person reads the middle: "u4" sits near the top
  t.render();
  const before = list.topOf("u4");
  byData(t.tree, "data-action", "toggle-errors").props.onClick();
  t.render();
  check("position: showing the errors keeps what the person reads where it was", list.topOf("u4") === before, `${before} → ${list.topOf("u4")}`);
  byData(t.tree, "data-action", "toggle-errors").props.onClick();
  t.render();
  check("position: hiding them again too", list.topOf("u4") === before, `${before} → ${list.topOf("u4")}`);
  // At the bottom (following): the thread stays at the bottom.
  list.scrollBy(list.scrollHeight - list.clientHeight);
  t.render();
  byData(t.tree, "data-action", "toggle-errors").props.onClick();
  t.render();
  check("position: at the bottom, it stays at the bottom", list.scrollTop === list.scrollHeight, `${list.scrollTop} / ${list.scrollHeight}`);
}

// --- a page of earlier messages that are all hidden errors: the thread asks for the next one ------
{
  let asks = 0;
  const page2 = [error("p1", "x"), error("p2", "y")];
  const page1 = [user("u1", "a"), answer("a1", "b")];
  const earlier = (loading) => ({ label: "Load earlier", loading, onLoad: () => (asks += 1) });
  const t = mount(ChatThread, { messages: page1, earlier: earlier(false), autoScroll: false });
  const list = surface(t);
  t.tree.ref.current = list;
  t.rerender({ autoScroll: true });
  asks = 0; // (a thread opened at its top asks once by itself, as before)
  byData(t.tree, "data-action", "load-earlier").props.onClick();
  check("earlier: the control asks", asks === 1, asks);
  t.rerender({ earlier: earlier(true) });
  t.rerender({ messages: [...page2, ...page1], earlier: earlier(false) });
  t.render();
  check("earlier: a page that is all hidden errors → the next page is asked by itself", asks === 2, asks);
  t.rerender({ earlier: earlier(true) });
  t.rerender({ messages: [user("u0", "older"), ...page2, ...page1], earlier: earlier(false) });
  t.render();
  check("earlier: a page with something to show → no further ask", asks === 2, asks);
}

{
  // At most CHAT_EARLIER_AUTO_ASKS automatic asks in a row, then the control stays for the person.
  const mod = await import(join(here, "..", "dist", "chat_thread.js"));
  let asks = 0;
  let pages = [[user("u1", "a"), answer("a1", "b")]];
  const earlier = (loading) => ({ label: "Load earlier", loading, onLoad: () => (asks += 1) });
  const t = mount(ChatThread, { messages: pages[0], earlier: earlier(false), autoScroll: false });
  t.tree.ref.current = surface(t);
  t.rerender({ autoScroll: true });
  asks = 0;
  byData(t.tree, "data-action", "load-earlier").props.onClick();
  let all = pages[0];
  for (let p = 0; p < 6; p++) {
    all = [error(`h${p}a`, "x"), error(`h${p}b`, "y"), ...all];
    t.rerender({ earlier: earlier(true) });
    t.rerender({ messages: all, earlier: earlier(false) });
    t.render();
  }
  check(`earlier: at most ${mod.CHAT_EARLIER_AUTO_ASKS} automatic asks in a row after the person's one`, mod.CHAT_EARLIER_AUTO_ASKS === 3 && asks === 1 + 3, asks);
  byData(t.tree, "data-action", "load-earlier").props.onClick();
  check("earlier: the person's next ask starts a new run", asks === 5, asks);
}

// --- the line is the hidden unread messages' marker --------------------------------------------------
{
  let got = null;
  const html = renderToStaticMarkup(h(ChatThread, { messages: thread, unreadIds: ["e2"], renderUnreadMarker: (ids) => ((got = ids), h("i", { id: "marker" })) }));
  check("marker: drawn in the line with exactly the hidden unread ids", html.includes('id="marker"') && JSON.stringify(got) === '["e2"]');
  check("marker: none while shown (the messages draw their own)", !renderToStaticMarkup(h(ChatThread, { messages: thread, unreadIds: ["e2"], showErrors: true, renderUnreadMarker: () => h("i", { id: "marker" }) })).includes('id="marker"'));
  check("empty thread: marked (its centre kept by a symmetric gutter)", renderToStaticMarkup(h(ChatThread, { messages: [], empty: h("p", null, "Hi") })).includes("data-empty"));
}

// --- the jump buttons' step: constant work, no state change without a change ------------------------
{
  const { chatJumpStep } = await import(join(here, "..", "dist", "chat_thread.js"));
  const m = { scrollTop: 500, scrollHeight: 3000, clientHeight: 400 };
  const first = chatJumpStep({ mounted: false, visible: false, top: false, bottom: false }, m);
  check("jump step: the first scroll shows them", first.changed && first.next.visible && !first.next.top && !first.next.bottom);
  const again = chatJumpStep(first.next, { ...m, scrollTop: 900 });
  check("jump step: an unchanged state → no state change (same object)", again.changed === false && again.next === first.next);
  check("jump step: reaching the top changes it", chatJumpStep(first.next, { ...m, scrollTop: 0 }).next.top === true);
  check("jump step: hidden after the pause → shown again", chatJumpStep({ ...first.next, visible: false }, m).changed === true);
}

// --- the jump buttons, in every thread -----------------------------------------------------------
{
  const listeners = [];
  const list = { scrollTop: 0, clientHeight: 300, scrollHeight: 2000, getBoundingClientRect: () => ({ top: 50, bottom: 350 }), addEventListener: (type, fn) => type === "scroll" && listeners.push(fn), removeEventListener() {}, querySelectorAll: () => [], children: [] };
  const t = mount(ChatThread, { messages: thread, autoScroll: false });
  t.tree.ref.current = list;
  t.rerender({ empty: null }); // a render after the ref is set (the effect re-runs only on its deps)
  t.rerender({ autoScrollThresholdPx: 80 });
  list.scrollTop = 600;
  for (const fn of listeners) fn({ type: "scroll" });
  t.render();
  check("jump: autoScroll={false} still has the jump buttons", byData(t.tree, "className", "pc-chat-jump")?.props["data-visible"] === "true" && Boolean(byData(t.tree, "data-action", "jump-start")) && Boolean(byData(t.tree, "data-action", "jump-end")));
}
{
  const threadOf = (el) => {
    const m = mount(el.type, el.props);
    return find(m.tree, (n) => n.type === ChatThread);
  };
  const wc = threadOf(h(WorkflowChat, { messages: thread, draft: "", onDraftChange() {}, onSend: async () => {} }));
  check("every chat: WorkflowChat draws ChatThread (jump buttons, hidden errors)", Boolean(wc));
  check("every chat: AssistantPanel draws ChatThread", Boolean(threadOf(h(AssistantPanel, { messages: thread }))) || renderToStaticMarkup(h(AssistantPanel, { messages: thread })).includes("pc-chat-thread"));
  const auto = renderToStaticMarkup(h(AutomationChat, { summary: { automation_id: "a", title: "t", status: "active", occurrence_count: 0, attention: { items: [] } }, occurrences: [] }));
  check("every chat: AutomationChat draws the thread", auto.includes('class="pc-chat-thread'));
  const docs = await import(join(here, "..", "dist", "docs_assistant.js"));
  const src = (await import("node:fs")).readFileSync(join(here, "..", "src", "docs_assistant.tsx"), "utf8");
  check("every chat: the Docs assistant draws ChatThread", Boolean(docs) && /<ChatThread className="pc-docs-assistant__thread"/.test(src));
}

if (failures) {
  console.error(`check_chat_errors: ${failures} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`check_chat_errors: OK (${checks} checks: the rule, one toggle, controlled or not, reveal by link, reading position kept, jump buttons in every thread)`);
