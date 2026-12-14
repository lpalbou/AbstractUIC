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

// --- the host's own send through the chat (sendRef: push-to-talk, dictation with auto-send) ----------
{
  const sendRef = { current: null };
  const drafts = [];
  let mode = "fail";
  let release;
  const sent = [];
  const t = mount(WorkflowChat, { messages: [hello], draft: "", onDraftChange: (d) => drafts.push(d), conversationKey: "s", sendRef, mentionCandidates: async () => [],
    onSend: (text, ctx) => { sent.push([text, ctx.mentions]); if (mode === "fail") return Promise.reject(new Error("offline")); if (mode === "stop") return Promise.reject(new DOMException("Stopped", "AbortError")); if (mode === "pending") return new Promise((r) => (release = r)); return Promise.resolve(); } });
  check("sendRef: the chat puts its send there", typeof sendRef.current === "function");
  let outcome = await sendRef.current("What did I say?");
  t.render();
  check("sendRef: a failure is the same Not-sent message (through onSend)", outcome === "failed" && sent[0][0] === "What did I say?" && unsentOf(t)[0]?.content === "What did I say?", outcome);
  act(t).onRetryUnsent(unsentOf(t)[0]);
  await t.settle();
  check("sendRef: its Retry goes through onSend again", sent.length === 2 && sent[1][0] === "What did I say?");
  act(t).onDiscardUnsent(unsentOf(t)[0]);
  t.render();
  // Words typed before speaking: the box held the start of the message; on failure it is emptied (no copy twice).
  t.rerender({ draft: "Typed first" });
  outcome = await sendRef.current("Typed first\nthen spoken");
  t.render();
  check("sendRef: the box that held the message's start is emptied on failure", outcome === "failed" && drafts.at(-1) === "" && unsentOf(t).length === 1);
  act(t).onDiscardUnsent(unsentOf(t)[0]);
  t.rerender({ draft: "" });
  mode = "stop";
  outcome = await sendRef.current("Stop me");
  t.render();
  check("sendRef: stopped (AbortError) → the words in the box, no Not-sent message", outcome === "stopped" && drafts.at(-1) === "Stop me" && unsentOf(t).length === 0, [outcome, drafts.at(-1)]);
  t.rerender({ draft: "" });
  mode = "pending";
  const pending = sendRef.current("Wait for me");
  await t.settle();
  check("sendRef: a pending send is not a failure", unsentOf(t).length === 0 && find(t.tree, (n) => n.type === ChatComposer).props.busy === true);
  release();
  check("sendRef: then sent", (await pending) === "sent" && unsentOf(t).length === 0);
  const before = sent.length;
  t.rerender({ busy: true });
  outcome = await sendRef.current("While busy");
  check("sendRef: the chat cannot send now (busy) → held: the words in the box, onSend not called", outcome === "held" && sent.length === before && drafts.at(-1) === "While busy");
  t.rerender({ busy: false, draft: "" });
  mode = "ok";
  outcome = await sendRef.current("With a name", { mentions: [{ id: "castor", name: "Castor", kind: "entity", index: 0, start: 0 }] });
  check("sendRef: the mentions given ride the send", outcome === "sent" && sent.at(-1)[1].length === 1);
  t.unmount();
  check("sendRef: cleared when the chat goes", sendRef.current === null);
}
{
  // The Retry reason comes from the actual cause, in the host's words.
  const t = mount(WorkflowChat, { messages: [hello], draft: "hi", onDraftChange() {}, conversationKey: "s", onSend: async () => { throw new Error("offline"); } });
  await submit(t);
  t.rerender({ busy: true, busyLabel: "Reading this conversation…" });
  check("reason: a host that is reading says so (held, not refused)", act(t).unsentDisabled(unsentOf(t)[0]) === "Reading this conversation…");
  t.rerender({ busy: false, busyLabel: undefined, blockedNotice: "Sign in again to send." });
  check("reason: a blocked chat says the host's notice", act(t).unsentDisabled(unsentOf(t)[0]) === "Sign in again to send.");
}

// --- sendRef: words never lost or misplaced (0.9.18 review) ------------------------------------------
{
  const call = (ref, ...args) => (typeof ref.current === "function" ? ref.current(...args) : Promise.resolve("no sendRef"));
  // Avatar view: no thread; a failed host send puts its words in the box ("Try again" resends them).
  {
    const ref = { current: null };
    const drafts = [];
    const t = mount(WorkflowChat, { messages: [hello], draft: "", onDraftChange: (d) => drafts.push(d), conversationKey: "s", sendRef: ref, avatarConversation: { avatar: null }, onSend: async () => { throw new Error("offline"); } });
    const out = await call(ref, "Spoken in the avatar view");
    t.render();
    check("avatar: a failed host send puts the words in the box", out === "failed" && drafts.at(-1) === "Spoken in the avatar view", [out, drafts]);
  }
  // Pending at unmount, then failing: "failed", never "sent".
  {
    const ref = { current: null };
    let reject;
    const t = mount(WorkflowChat, { messages: [hello], draft: "", onDraftChange() {}, conversationKey: "s", sendRef: ref, onSend: () => new Promise((_r, j) => (reject = j)) });
    const p = call(ref, "Pending at unmount");
    await t.settle();
    t.unmount();
    reject(new Error("offline"));
    const out = await p;
    check("unmount: a pending send never resolves sent (stopped: the chat aborts it, or failed)", out === "stopped" || out === "failed", out);
  }
  // A steer pending at unmount that fails (no abort on that route): failed; a send captured before
  // unmount and called after: stopped, never sent.
  {
    const ref = { current: null };
    let reject;
    const t = mount(WorkflowChat, { messages: [hello], draft: "", onDraftChange() {}, conversationKey: "s", sendRef: ref, busy: true, steer: { onSteer: () => new Promise((_r, j) => (reject = j)) }, onSend: async () => {} });
    const send = ref.current;
    const p = call(ref, "Guide it");
    await t.settle();
    t.unmount();
    reject(new Error("offline"));
    check("unmount: a pending steer that fails resolves failed", (await p) === "failed");
    check("unmount: a send function called after unmount resolves stopped", (await send("late")) === "stopped");
  }
  // Stopped after the person went to another conversation: "moved", the other box untouched.
  {
    const ref = { current: null };
    const drafts = [];
    let reject;
    const t = mount(WorkflowChat, { messages: [hello], draft: "", onDraftChange: (d) => drafts.push(d), conversationKey: "s1", sendRef: ref, onSend: () => new Promise((_r, j) => (reject = j)) });
    const p = call(ref, "Asked in s1");
    await t.settle();
    t.rerender({ conversationKey: "s2", messages: [] });
    reject(new DOMException("Stopped", "AbortError"));
    check("moved: stopped in another conversation → moved, nothing written in its box", (await p) === "moved" && !drafts.includes("Asked in s1"));
  }
  // A host send while the composer's send is in flight waits for it; never joins the box.
  {
    const ref = { current: null };
    const drafts = [];
    const sent = [];
    let releaseFirst;
    const t = mount(WorkflowChat, { messages: [hello], draft: "typed message", onDraftChange: (d) => drafts.push(d), conversationKey: "s", sendRef: ref,
      onSend: (text) => { sent.push(text); return sent.length === 1 ? new Promise((r) => (releaseFirst = r)) : Promise.resolve(); } });
    await submit(t);
    const p = call(ref, "spoken words");
    await t.settle();
    check("in flight: the host send waits (one onSend so far, nothing appended to the box)", sent.length === 1 && !drafts.some((d) => String(d).includes("spoken words")));
    t.rerender({ draft: "" });
    releaseFirst();
    check("in flight: then it goes", (await p) === "sent" && sent.at(-1) === "spoken words", sent);
  }
  // The same words twice at once: one send.
  {
    const ref = { current: null };
    const sent = [];
    let release;
    mount(WorkflowChat, { messages: [hello], draft: "", onDraftChange() {}, conversationKey: "s", sendRef: ref, onSend: (text) => { sent.push(text); return new Promise((r) => (release = r)); } });
    const a = call(ref, "twice");
    const b = call(ref, "twice");
    await Promise.resolve();
    release?.();
    check("duplicate: the same words asked twice while sending are one send", (await a) === "sent" && (await b) === "sent" && sent.length === 1, sent);
  }
  // Mentions while mentions are unavailable: dropped, as for the composer.
  {
    const ref = { current: null };
    const got = [];
    mount(WorkflowChat, { messages: [hello], draft: "", onDraftChange() {}, conversationKey: "s", sendRef: ref, mentionCandidates: async () => [], mentionsUnavailable: "Not on this gateway.", onSend: async (_t, ctx) => void got.push(ctx.mentions) });
    await call(ref, "@Castor hi", { mentions: [{ id: "castor", name: "Castor", kind: "entity", index: 0, start: 0 }] });
    check("mentions unavailable: a host send carries none", got.length === 1 && got[0].length === 0);
  }
  // An attachment not attached yet: the host send is held (words in the box), never bypasses the block.
  {
    const ref = { current: null };
    const drafts = [];
    let sends = 0;
    mount(WorkflowChat, { messages: [hello], draft: "", onDraftChange: (d) => drafts.push(d), conversationKey: "s", sendRef: ref, attachmentItems: [{ id: "1", name: "a.png", state: "uploading" }], onSend: async () => void (sends += 1) });
    const out = await call(ref, "With the picture");
    check("attachment block: a host send is held, the words in the box, nothing sent", out === "held" && sends === 0 && drafts.at(-1) === "With the picture", [out, sends]);
  }
}

// --- the host keeps the unsent list (initialUnsent / onUnsentChange, 0.9.19) --------------------------
{
  const told = [];
  let fail = "offline";
  const props = { messages: [hello], draft: "Keep me", onDraftChange() {}, conversationKey: "s1", onUnsentChange: (l, conv) => told.push(Object.assign(l, { conv })), onSend: async () => { if (fail) throw new Error(fail); } };
  const t = mount(WorkflowChat, props);
  check("unsent list: nothing told on mount", told.length === 0);
  await submit(t);
  check("unsent list: a failed send is told, as plain data under its identity", told.length === 1 && told[0].conv === "s1" && told[0].length === 1 && told[0][0].conversation === "s1" && told[0][0].text === "Keep me" && told[0][0].reason === "offline" && !("sending" in told[0][0]), told);
  fail = "still offline";
  act(t).onRetryUnsent(unsentOf(t)[0]);
  await t.settle();
  check("unsent list: a Retry in flight is not told; a failed Retry tells the new reason", told.length === 2 && told[1][0].reason === "still offline", told.map((l) => l.map((c) => c.reason)));
  const kept = told.at(-1);
  t.unmount();
  // Remounted (a host that mounts one chat per conversation): the copy is back, in its own conversation only.
  const told2 = [];
  const u = mount(WorkflowChat, { ...props, initialUnsent: kept, onUnsentChange: (l) => told2.push(l) });
  check("initialUnsent: back after a remount, in its conversation", unsentOf(u).length === 1 && unsentOf(u)[0].content === "Keep me" && told2.length === 0);
  u.rerender({ conversationKey: "s2", messages: [] });
  check("initialUnsent: never under another identity", unsentOf(u).length === 0);
  u.rerender({ conversationKey: "s1", messages: [hello] });
  act(u).onDiscardUnsent(unsentOf(u)[0]);
  u.render();
  check("unsent list: Delete tells the host (the list without it)", told2.length === 1 && told2[0].length === 0);
  const v = mount(WorkflowChat, { messages: [hello], draft: "No key", onDraftChange() {}, onUnsentChange: (l) => told2.push(l), onSend: async () => { throw new Error("offline"); } });
  await submit(v);
  check("unsent list: a conversation without identity is not told (it could not be told apart later)", told2.length === 1 && unsentOf(v).length === 1);
}

{
  // Per identity: two chats sharing one host list never undo each other.
  const host = [];
  const merge = (list, conv) => { const rest = host.filter((c) => c.conversation !== conv); host.length = 0; host.push(...rest, ...list); };
  const a = mount(WorkflowChat, { messages: [hello], draft: "From A", onDraftChange() {}, conversationKey: "A", onUnsentChange: merge, onSend: async () => { throw new Error("offline"); } });
  const b = mount(WorkflowChat, { messages: [hello], draft: "From B", onDraftChange() {}, conversationKey: "B", onUnsentChange: merge, onSend: async () => { throw new Error("offline"); } });
  await submit(a);
  await submit(b);
  check("shared list: each chat tells only its own identity (both kept)", host.length === 2 && host.some((c) => c.conversation === "A") && host.some((c) => c.conversation === "B"), host);
  act(b).onDiscardUnsent(unsentOf(b)[0]);
  b.render();
  check("shared list: B's delete leaves A's copy", host.length === 1 && host[0].conversation === "A");
}
{
  // A Retry that goes after the chat unmounted is still told.
  const told = [];
  let release;
  let mode = "fail";
  const t = mount(WorkflowChat, { messages: [hello], draft: "Retry later", onDraftChange() {}, conversationKey: "s", onUnsentChange: (l, conv) => told.push([conv, l.length]), onSend: () => (mode === "fail" ? Promise.reject(new Error("offline")) : new Promise((r) => (release = r))) });
  await submit(t);
  mode = "pending";
  act(t).onRetryUnsent(unsentOf(t)[0]);
  await t.settle();
  t.unmount();
  release();
  await new Promise((r) => setTimeout(r, 5));
  check("unmount: a Retry that goes afterwards is told (the list without it)", JSON.stringify(told.at(-1)) === JSON.stringify(["s", 0]), told);
}
{
  // AutomationChat forwards both (the apps' talk goes through it).
  const kept = [{ id: "unsent:x:1", conversation: "auto-7", text: "Talk", mentions: [], route: { kind: "send" }, reason: "offline", after: null }];
  const onUnsentChange = () => {};
  const a = mount(AutomationChat, { summary: { automation_id: "auto-7", title: "t", status: "active", occurrence_count: 0, attention: { items: [] } }, occurrences: [], onTalk: async () => {}, initialUnsent: kept, onUnsentChange });
  const wc = find(a.tree, (n) => n.type === WorkflowChat);
  check("AutomationChat: initialUnsent and onUnsentChange reach the chat", wc?.props.initialUnsent === kept && wc?.props.onUnsentChange === onUnsentChange);
}

if (failures) {
  console.error(`check_chat_unsent: ${failures} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`check_chat_unsent: OK (${checks} checks: data on the message, Retry once by its route, positional arrival, never in another conversation, focus-safe Retry)`);
