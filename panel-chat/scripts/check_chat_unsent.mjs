#!/usr/bin/env node
/**
 * A message that could not be sent keeps its place with Retry (operator 2026-12-13: "if a user
 * message couldn't be sent, we should also have a button retry (like in existing commercial chats)
 * that would resend the query"):
 * - the card: `ChatMessage.unsent` is DATA (`{reason, sending?}`); the thread's `messageProps`
 *   give Retry / Edit / Delete (`onRetryUnsent(message)`, …); Retry stays focusable while sending;
 * - the rules (internal, from the module): `unsentStep`, positional `unsentArrived`,
 *   `withUnsentMessages`, `sendFailureReason`;
 * - `WorkflowChat` from its `onSend` rejecting: the bubble, the box emptied (not when the person
 *   typed meanwhile), Retry once through the route it was written for, no duplicate, a new reason
 *   after a failed retry, Edit / Delete; not a failure: a pending send, a cancelled one, a send whose
 *   mentions stopped partway; a send refused before it is attempted (an upload) is the composer's
 *   notice; the copy never follows the person into another conversation.
 * No DOM: static markup over dist plus the hook harness. Run after `npm run build`.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mount, find, textOf } from "./hook_harness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const pc = await import(join(here, "..", "dist", "index.js"));
const rules = await import(join(here, "..", "dist", "chat_unsent.js"));
const { ChatThread, ChatMessageCard, ChatComposer, WorkflowChat, AutomationChat, CHAT_UNSENT_WORDS, mentionsStoppedError } = pc;
const { unsentStep, unsentArrived, withUnsentMessages, isStoppedSend, sendFailureReason } = rules;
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

// --- the public surface ------------------------------------------------------------------------------
check("exports: the machinery stays internal", ["unsentStep", "unsentArrived", "userTextCount", "withUnsentMessages", "isStoppedSend", "chatJumpLift"].every((k) => !(k in pc)) && CHAT_UNSENT_WORDS.retry === "Retry");

// --- the card ----------------------------------------------------------------------------------------
{
  const msg = (unsent) => ({ id: "m", role: "user", content: "Summarise the news", unsent });
  const handlers = { onRetryUnsent() {}, onEditUnsent() {}, onDiscardUnsent() {} };
  const card = (unsent, props = handlers) => renderToStaticMarkup(h(ChatMessageCard, { message: msg(unsent), ...props }));
  const failed = card({ reason: "Connect to your gateway first." });
  check("card: the person's bubble, marked Not sent with the reason (plain data on the message)", failed.includes("pc-chat-item--user") && failed.includes("pc-chat-item--unsent") && failed.includes(">Not sent</strong>") && failed.includes("Connect to your gateway first."));
  check("card: Retry, Edit, Delete from the thread's handlers", failed.includes('data-action="retry-send"') && failed.includes('data-action="edit-unsent"') && failed.includes('data-action="discard-unsent"'));
  check("card: the state is announced (status)", /class="pc-chat-unsent__state" role="status"/.test(failed));
  const sending = card({ reason: "x", sending: true });
  check("card: while retrying, Sending… and Retry stays focusable (aria-disabled, not disabled)", sending.includes(">Sending…</strong>") && /data-action="retry-send"[^>]*aria-disabled="true"[^>]*aria-busy="true"/.test(sending) && !/data-action="retry-send"[^>]*\sdisabled=""/.test(sending));
  check("card: no handler, no button (a host may offer Retry alone)", !card({ reason: "r" }, { onRetryUnsent() {} }).includes("edit-unsent") && !card({ reason: "r" }, {}).includes("retry-send"));
  check("card: the host's words", card({ reason: "r" }, { ...handlers, unsentWords: { retry: "Réessayer" } }).includes("Réessayer"));
  let got = null;
  const mounted = mount(ChatMessageCard, { message: msg({ reason: "r" }), onRetryUnsent: (m) => (got = m) });
  const line = find(mounted.tree, (n) => n.props?.unsent && n.props?.message);
  const el = line && find(mount(line.type, line.props).tree, (n) => n.props?.["data-action"] === "retry-send");
  check("card: Retry hands the message to the thread's handler", Boolean(el) && (el.props.onClick(), got?.id === "m"));
}

// --- the rules ---------------------------------------------------------------------------------------
{
  const e = { id: "u1", conversation: "s", text: "yes", chips: [], mentions: [], route: { kind: "send" }, reason: "offline", sending: false, after: "a2" };
  let list = unsentStep([], { type: "failed", entry: e });
  list = unsentStep(list, { type: "retrying", id: "u1" });
  check("step: retrying marks it sending", list[0].sending === true);
  list = unsentStep(list, { type: "failed", entry: { ...list[0], reason: "still offline" } });
  check("step: failed again: in place, the new reason", list.length === 1 && list[0].reason === "still offline" && !list[0].sending);
  check("step: sent → gone; a conversation's dropped together", unsentStep(list, { type: "sent", id: "u1" }).length === 0 && unsentStep(list, { type: "drop_conversation", conversation: "s" }).length === 0);
  const old = { id: "old", role: "user", content: "yes" };
  const a2 = { id: "a2", role: "assistant", content: "Shall I?" };
  check("arrived: an OLDER message with the same words never counts (an earlier page)", !unsentArrived([old, { id: "x", role: "assistant", content: "" }, a2], e));
  check("arrived: the same words AFTER its place count", unsentArrived([old, a2, { id: "n", role: "user", content: " yes " }], e));
  check("arrived: its place not loaded (a smaller window) → never assumed", !unsentArrived([{ id: "n", role: "user", content: "yes" }], e));
  check("arrived: sent into an empty (perhaps loading) thread → never assumed", !unsentArrived([{ id: "n", role: "user", content: "yes" }], { ...e, after: null }));
  const placed = withUnsentMessages([{ id: "a" }, { id: "b" }], [{ ...e, id: "x", after: "a" }, { ...e, id: "y", after: null }, { ...e, id: "z", after: "gone" }], (en) => ({ id: en.id }));
  check("place: after its anchor; first when the thread was empty; at the end when its anchor is not loaded", placed.map((m) => m.id).join() === "y,a,x,b,z", placed.map((m) => m.id).join());
  check("reason: an Error, a string, an object's sentence; never [object Object]", sendFailureReason(new Error("Down.")) === "Down." && sendFailureReason("Nope.") === "Nope." && sendFailureReason({ detail: "Quota reached." }) === "Quota reached." && sendFailureReason({ error: { message: "Bad gateway." } }) === "Bad gateway." && sendFailureReason({ code: 7 }) === "The message could not be sent.");
  check("stopped: AbortError only", isStoppedSend(new DOMException("x", "AbortError")) && !isStoppedSend(new Error("x")));
}

// --- WorkflowChat --------------------------------------------------------------------------------------
const threadOf = (t) => find(t.tree, (n) => n.type === ChatThread);
const thread = (t) => threadOf(t)?.props.messages || [];
const unsentOf = (t) => thread(t).filter((m) => m.unsent);
const act = (t) => threadOf(t).props.messageProps;
const banner = (t) => find(t.tree, (n) => n.props?.role === "alert");
const hello = { id: "a0", role: "assistant", content: "Hello" };
function chat(onSend, extra = {}) {
  const drafts = [];
  const t = mount(WorkflowChat, { messages: [hello], draft: "Summarise the news", onDraftChange: (d) => drafts.push(d), onSend, conversationKey: "s1", ...extra });
  return { t, drafts };
}
const submit = async (t) => {
  find(t.tree, (n) => n.type === ChatComposer).props.onSubmit();
  await t.settle();
};
{
  const sent = [];
  let fail = "Connect to your gateway first.";
  const { t, drafts } = chat(async (text, ctx) => {
    sent.push([text, ctx.mentions]);
    await new Promise((r) => setTimeout(r, 5));
    if (fail) throw new Error(fail);
  });
  await submit(t);
  await new Promise((r) => setTimeout(r, 20));
  await t.settle();
  let u = unsentOf(t);
  check("send fails: the person's message, Not sent, with the reason (data only)", u.length === 1 && u[0].role === "user" && u[0].content === "Summarise the news" && u[0].unsent.reason === "Connect to your gateway first." && typeof u[0].unsent.onRetry === "undefined", u);
  check("send fails: right after the message that was last", thread(t).map((m) => m.id).join() === `a0,${u[0].id}`);
  check("send fails: the words leave the message box", drafts.at(-1) === "");
  check("send fails: no banner (one way of saying a send failed)", !banner(t));
  // A double press on Retry sends once.
  fail = "The gateway is restarting.";
  act(t).onRetryUnsent(u[0]);
  act(t).onRetryUnsent(u[0]);
  t.render();
  check("retry: Sending… while in flight, the actions blocked", unsentOf(t)[0]?.unsent.sending === true && Boolean(act(t).unsentDisabled(unsentOf(t)[0])));
  await new Promise((r) => setTimeout(r, 20));
  await t.settle();
  u = unsentOf(t);
  check("retry: a double press sends once, the same words", sent.length === 2 && sent[1][0] === "Summarise the news", sent.length);
  check("retry fails: stays, with the new reason", u.length === 1 && u[0].unsent.reason === "The gateway is restarting." && !u[0].unsent.sending);
  fail = "";
  act(t).onRetryUnsent(u[0]);
  await new Promise((r) => setTimeout(r, 20));
  await t.settle();
  t.rerender({ messages: [hello, { id: "u-host", role: "user", content: "Summarise the news" }] });
  const same = thread(t).filter((m) => m.content === "Summarise the news");
  check("retry succeeds: a normal message, no duplicate", sent.length === 3 && unsentOf(t).length === 0 && same.length === 1 && same[0].id === "u-host");
}
{
  // The person types while the send is in flight: what they typed is never emptied.
  let reject;
  const { t, drafts } = chat(() => new Promise((_r, j) => (reject = j)));
  await submit(t);
  t.rerender({ draft: "Summarise the news, and the weather" });
  reject(new Error("offline"));
  await t.settle();
  check("draft changed while sending: not emptied; the copy is in the thread", !drafts.includes("") && unsentOf(t).length === 1);
}
{
  // Edit puts the words back (after what is typed), Delete drops it; the composer stays usable.
  const { t, drafts } = chat(async () => { throw new Error("offline"); });
  await submit(t);
  const comp = find(t.tree, (n) => n.type === ChatComposer);
  check("composer: still usable after a failure", comp.props.disabled === false && comp.props.busy === false);
  t.rerender({ draft: "" });
  act(t).onEditUnsent(unsentOf(t)[0]);
  t.render();
  check("edit: the words back in the box, the message gone", drafts.at(-1) === "Summarise the news" && unsentOf(t).length === 0);
  t.rerender({ draft: "Summarise the news" });
  await submit(t);
  t.rerender({ draft: "typed meanwhile" });
  act(t).onEditUnsent(unsentOf(t)[0]);
  t.render();
  check("edit: after what the person typed, never over it", drafts.at(-1) === "typed meanwhile\nSummarise the news");
  t.rerender({ draft: "Summarise the news" });
  await submit(t);
  act(t).onDiscardUnsent(unsentOf(t)[0]);
  t.render();
  check("delete: gone", unsentOf(t).length === 0);
}
{
  // An earlier page with an old "yes" loads: the unsent "yes" stays (positional).
  const page = [{ id: "a1", role: "assistant", content: "Shall I?" }];
  const t = mount(WorkflowChat, { messages: page, draft: "yes", onDraftChange() {}, onSend: async () => { throw new Error("offline"); }, conversationKey: "s" });
  await submit(t);
  t.rerender({ messages: [{ id: "old-u", role: "user", content: "yes" }, { id: "old-a", role: "assistant", content: "Done." }, ...page] });
  check("arrival: an earlier page holding the same words never deletes the copy", unsentOf(t).length === 1);
  t.rerender({ messages: [{ id: "a9", role: "assistant", content: "later" }] });
  check("arrival: its place out of the window → the copy stays, never assumed sent", unsentOf(t).length === 1);
  t.rerender({ messages: [...page, { id: "u-new", role: "user", content: "yes" }] });
  check("arrival: the same words after its place → the copy goes", unsentOf(t).length === 0);
}
{
  // An optimistic host shows the message and takes it back when the send fails: Not sent, the words kept.
  const base = [hello];
  const t = mount(WorkflowChat, { messages: base, draft: "Hi there", onDraftChange() {}, conversationKey: "s", onSend: async (text) => {
    t.rerender({ messages: [...base, { id: "opt", role: "user", content: text }] });
    await Promise.resolve();
    t.rerender({ messages: base });
    throw new Error("offline");
  } });
  await submit(t);
  check("optimistic host: Not sent with the words, never 'sent, but'", unsentOf(t).length === 1 && unsentOf(t)[0].content === "Hi there" && !banner(t));
}
{
  // Not failures: waiting, cancelled; the one explicit "it went" signal: unsentMentions.
  let release;
  const w = chat(() => new Promise((resolve) => (release = resolve)));
  await submit(w.t);
  check("waiting: not Not sent (the send is pending)", unsentOf(w.t).length === 0 && find(w.t.tree, (n) => n.type === ChatComposer).props.busy === true);
  release();
  await w.t.settle();
  const c = chat(async () => { throw new DOMException("Stopped before the run started.", "AbortError"); });
  await submit(c.t);
  check("cancelled (AbortError): no Not sent, no banner, the draft untouched", unsentOf(c.t).length === 0 && !banner(c.t) && c.drafts.length === 0);
  const p = chat(async () => { throw mentionsStoppedError("Castor did not get it.", [{ id: "castor", name: "Castor", kind: "entity", index: 0 }]); });
  await submit(p.t);
  check("mentions stopped partway: the message went: no copy, the notice says so", unsentOf(p.t).length === 0 && /Your message was sent, but: Castor did not get it\./.test(textOf(banner(p.t))));
  const o = chat(async () => { throw { detail: "Quota reached." }; });
  await submit(o.t);
  check("a plain object thrown: its sentence, not [object Object]", unsentOf(o.t)[0]?.unsent.reason === "Quota reached.");
}
{
  // A retry that went but whose mentions did not all go: the words and those chips back, said.
  let mode = "fail";
  const castor = { id: "castor", name: "Castor", kind: "entity" };
  const drafts = [];
  const t = mount(WorkflowChat, { messages: [hello], draft: "@Castor hi", onDraftChange: (d) => drafts.push(d), conversationKey: "s", mentionCandidates: async () => [castor],
    onSend: async () => { if (mode === "fail") throw new Error("offline"); return { unsentMentions: [{ id: "castor", name: "Castor", kind: "entity", index: 0, start: 0 }] }; } });
  find(t.tree, (n) => n.type === ChatComposer).props.onMentionsChange([{ ...castor, start: 0 }]);
  t.render();
  await submit(t);
  mode = "partial";
  t.rerender({ draft: "" });
  act(t).onRetryUnsent(unsentOf(t)[0]);
  await t.settle();
  check("retry with unsent mentions: not dropped silently (words and chip back, a notice)", unsentOf(t).length === 0 && drafts.at(-1) === "@Castor hi" && find(t.tree, (n) => n.type === ChatComposer).props.mentions.length === 1 && Boolean(banner(t)));
}
{
  // A failed steer retried after the run ended is never turned into a new message.
  let sends = 0;
  const steer = { onSteer: async () => ({ accepted: false }), modes: ["guide"] };
  const t = mount(WorkflowChat, { messages: [hello], draft: "go left", onDraftChange() {}, onSend: async () => void (sends += 1), busy: true, steer, conversationKey: "s" });
  await submit(t);
  check("steer refused: Not sent", /did not accept/.test(unsentOf(t)[0]?.unsent.reason || ""));
  t.rerender({ busy: false, steer: undefined });
  act(t).onRetryUnsent(unsentOf(t)[0]);
  await t.settle();
  check("steer retried after the run ended: not sent as a new turn; the bubble says why", sends === 0 && /has ended/.test(unsentOf(t)[0]?.unsent.reason || ""));
}
{
  // Never in another conversation: keyed …
  const { t } = chat(async () => { throw new Error("offline"); });
  await submit(t);
  const before = unsentOf(t)[0];
  t.rerender({ conversationKey: "s2", messages: [] });
  check("conversation (keyed): not shown in another", unsentOf(t).length === 0);
  act(t).onRetryUnsent(before);
  await t.settle();
  check("conversation (keyed): a stale Retry cannot send into another", unsentOf(t).length === 0);
  t.rerender({ conversationKey: "s1", messages: [hello] });
  check("conversation (keyed): back in its own, it is there", unsentOf(t).length === 1);
  check("conversation (keyed): nothing is remounted (the question panel keeps a half-typed answer)", threadOf(t).key == null);
  threadOf(t).props.onShowErrorsChange(true);
  t.render();
  check("conversation (keyed): Show applies here", threadOf(t).props.showErrors === true);
  t.rerender({ conversationKey: "s3", messages: [] });
  check("conversation (keyed): errors hidden again in another conversation", threadOf(t).props.showErrors === false);
  // … and without a key: messages replaced by another conversation's → gone for good.
  const u = mount(WorkflowChat, { messages: [hello], draft: "x", onDraftChange() {}, onSend: async () => { throw new Error("offline"); } });
  await submit(u);
  check("conversation (no key): shown in its own", unsentOf(u).length === 1);
  u.rerender({ messages: [{ id: "other", role: "assistant", content: "Another conversation" }] });
  await u.settle();
  check("conversation (no key): messages replaced → not shown", unsentOf(u).length === 0);
  u.rerender({ messages: [hello] });
  await u.settle();
  check("conversation (no key): and not brought back", unsentOf(u).length === 0);
}
{
  // The identity falls back to mentionSessionKey, then attachmentScope (hosts that pass only those).
  const f = mount(WorkflowChat, { messages: [hello], draft: "x", onDraftChange() {}, onSend: async () => { throw new Error("offline"); }, mentionSessionKey: "m1" });
  await submit(f);
  f.rerender({ mentionSessionKey: "m2", messages: [{ id: "o", role: "assistant", content: "other" }] });
  check("conversation (mentionSessionKey): not in another", unsentOf(f).length === 0);
  f.rerender({ mentionSessionKey: "m1", messages: [] });
  check("conversation (mentionSessionKey): the same conversation reloading through [] keeps it", unsentOf(f).length === 1);
  const g = mount(WorkflowChat, { messages: [], draft: "first words", onDraftChange() {}, onSend: async () => { throw new Error("offline"); } });
  await submit(g);
  g.rerender({ messages: [{ id: "greet", role: "assistant", content: "Hello!" }] });
  await g.settle();
  check("conversation (no key): an empty thread getting its first message is the same conversation", unsentOf(g).length === 1);
  const n = mount(WorkflowChat, { messages: [{ role: "assistant", content: "Conversation A" }], draft: "x", onDraftChange() {}, onSend: async () => { throw new Error("offline"); } });
  await submit(n);
  n.rerender({ messages: [{ role: "assistant", content: "Conversation B" }] });
  await n.settle();
  check("conversation (no key, no ids): messages replaced → not shown", unsentOf(n).length === 0);
}
{
  // Retry obeys the composer's gating: a new message is never sent during a busy run.
  let sends = 0;
  let fail = true;
  const t = mount(WorkflowChat, { messages: [hello], draft: "hi", onDraftChange() {}, conversationKey: "s", onSend: async () => { sends += 1; if (fail) throw new Error("offline"); } });
  await submit(t);
  fail = false;
  t.rerender({ busy: true, steer: { onSteer: async () => ({ accepted: true }) } });
  act(t).onRetryUnsent(unsentOf(t)[0]);
  await t.settle();
  check("retry gating: a send-route copy is not sent while the run is busy (even with steer)", sends === 1 && unsentOf(t).length === 1);
  const why = act(t).unsentDisabled(unsentOf(t)[0]);
  check("retry gating: the button says so (disabled, the reason in words)", typeof why === "string" && /run to finish/.test(why), why);
  const html = renderToStaticMarkup(h(ChatMessageCard, { message: unsentOf(t)[0], onRetryUnsent() {}, unsentDisabled: why }));
  check("retry gating: aria-disabled and the reason for assistive tech", /data-action="retry-send"[^>]*aria-disabled="true"[^>]*aria-describedby="([^"]+)"/.test(html) && html.includes(why));
  t.rerender({ busy: false, steer: undefined });
  check("retry gating: enabled again once the run is over", act(t).unsentDisabled(unsentOf(t)[0]) === false);
}
{
  // AutomationChat: the automation is the conversation.
  const a = mount(AutomationChat, { summary: { automation_id: "auto-9", title: "t", status: "active", occurrence_count: 0, attention: { items: [] } }, occurrences: [], onTalk: async () => {} });
  check("AutomationChat: the automation's id is the conversation key", find(a.tree, (n) => n.type === WorkflowChat)?.props.conversationKey === "auto-9");
}
{
  const { t } = chat(async () => { throw new Error("offline"); }, { attachmentItems: [{ id: "1", name: "a.png", state: "uploading" }] });
  await submit(t);
  check("upload not finished: the composer's notice, no copy", unsentOf(t).length === 0 && /Wait for 1 file/.test(textOf(banner(t))));
  const v = chat(async () => { throw new Error("offline"); }, { avatarConversation: { avatar: null } });
  await submit(v.t);
  check("avatar view: the banner, the draft kept", /Could not send this message: offline/.test(textOf(banner(v.t))) && v.drafts.length === 0);
}
{
  // A bare ChatThread host: plain data on its message, its own handler.
  let retried = null;
  const html = renderToStaticMarkup(h(ChatThread, { messages: [{ id: "n", role: "user", content: "mine", unsent: { reason: "offline" } }], messageProps: { onRetryUnsent: (m) => (retried = m) } }));
  check("bare ChatThread: Not sent with the host's Retry", html.includes(">Not sent</strong>") && html.includes('data-action="retry-send"') && retried === null);
}

if (failures) {
  console.error(`check_chat_unsent: ${failures} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`check_chat_unsent: OK (${checks} checks: data on the message, Retry once by its route, positional arrival, never in another conversation, focus-safe Retry)`);
