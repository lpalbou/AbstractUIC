// A message that could not be sent keeps its place in the thread (operator 2026-12-13: "if a user
// message couldn't be sent, we should also have a button retry (like in existing commercial chats)
// that would resend the query"). The person's bubble, marked "Not sent" with the reason in plain
// words, and Retry / Edit / Delete under it. ONE presentation for every chat: the state is DATA on
// the message (`ChatMessage.unsent`), the actions are the thread's (`messageProps.onRetryUnsent`,
// `onEditUnsent`, `onDiscardUnsent`), drawn by `ChatMessageCard`. `WorkflowChat` makes these
// messages itself from its `onSend` rejecting; a bare `ChatThread` host marks its own message.
import type { ChatMention, ChatMentionSent } from "./mentions.js";

/** The words of a message that could not be sent (panel-chat's own chat strings; a host may rename them). */
export const CHAT_UNSENT_WORDS = {
  notSent: "Not sent",
  sending: "Sending…",
  retry: "Retry",
  edit: "Edit",
  discard: "Delete",
  /** Retry's tooltip. */
  retryHint: "Send this message again",
  /** Edit's tooltip. */
  editHint: "Put this message back in the message box",
  /** Delete's tooltip. */
  discardHint: "Remove this message",
} as const;
export type ChatUnsentWords = { [K in keyof typeof CHAT_UNSENT_WORDS]: string };

/**
 * On a user message: it could not be sent. Data only: the card shows "Not sent" and `reason` (or
 * "Sending…" while `sending`); its actions come from the thread (`messageProps`). Never hidden.
 */
export type ChatUnsent = {
  /** Why, in plain words. */
  reason: string;
  /** A Retry is in flight. */
  sending?: boolean;
};

/** One message `WorkflowChat` could not send, as it keeps it (internal). */
export type UnsentSend = {
  id: string;
  /** The conversation it was written in: shown and retried only there. */
  conversation: string;
  text: string;
  /** The mention chips that were in `text` (Edit puts them back). */
  chips: ChatMention[];
  /** What the send carried (Retry sends the same). */
  mentions: ChatMentionSent[];
  /** The route it was written for: a new message (`onSend`) or guidance to the running run (`onSteer`). */
  route: { kind: "send" } | { kind: "steer"; mode: "guide" | "queue" };
  reason: string;
  sending: boolean;
  /** The id of the thread's last message when it was sent (it shows right after it); null = the thread was empty. */
  after: string | null;
};

/**
 * A message that could not be sent, as a host keeps it between mounts (`WorkflowChat`
 * `onUnsentChange` / `initialUnsent`): plain data, under the conversation identity it was written in
 * (`conversationKey`, else `mentionSessionKey`, else `attachmentScope`). Only messages of a keyed
 * conversation are reported.
 */
export type ChatUnsentCopy = {
  id: string;
  /** The conversation identity it belongs to: shown and retried only there. */
  conversation: string;
  text: string;
  mentions: ChatMentionSent[];
  route: UnsentSend["route"];
  reason: string;
  /** The id of the thread's last message when it was sent; null = the thread was empty. */
  after: string | null;
};

/** The host's copy of a kept message (null for one of an unkeyed conversation: it cannot be told apart later). */
export function unsentCopy(e: UnsentSend): ChatUnsentCopy | null {
  if (!e.conversation.startsWith("key:")) return null;
  return { id: e.id, conversation: e.conversation.slice(4), text: e.text, mentions: e.mentions.map((m) => ({ ...m })), route: e.route, reason: e.reason, after: e.after };
}

/** A kept message from the host's copy (its chips are its mentions; never sending). */
export function unsentFromCopy(c: ChatUnsentCopy): UnsentSend {
  const mentions = Array.isArray(c.mentions) ? c.mentions : [];
  return {
    id: String(c.id),
    conversation: `key:${c.conversation}`,
    text: String(c.text ?? ""),
    chips: mentions.map((m) => ({ id: m.id, name: m.name, kind: m.kind, ...(typeof m.start === "number" ? { start: m.start } : {}) })),
    mentions,
    route: c.route?.kind === "steer" ? { kind: "steer", mode: c.route.mode === "queue" ? "queue" : "guide" } : { kind: "send" },
    reason: String(c.reason ?? ""),
    sending: false,
    after: typeof c.after === "string" ? c.after : null,
  };
}

export type UnsentStep =
  | { type: "failed"; entry: UnsentSend }
  | { type: "retrying"; id: string }
  | { type: "stopped"; id: string }
  | { type: "sent"; id: string }
  | { type: "drop"; id: string }
  | { type: "drop_conversation"; conversation: string };

/**
 * The unsent messages after one step (pure): `failed` adds the entry or, for a Retry that failed
 * again, replaces it in place with the new reason; `retrying` marks it sending; `stopped` (a Retry the
 * person stopped) is back to not sent with its reason; `sent` and `drop` remove it (a Retry that went
 * leaves nothing behind); `drop_conversation` removes a conversation's. Same array when nothing changed.
 */
export function unsentStep(list: readonly UnsentSend[], step: UnsentStep): UnsentSend[] {
  if (step.type === "failed") {
    const at = list.findIndex((e) => e.id === step.entry.id);
    const entry = { ...step.entry, sending: false };
    if (at < 0) return [...list, entry];
    const next = [...list];
    next[at] = entry;
    return next;
  }
  if (step.type === "drop_conversation") {
    const next = list.filter((e) => e.conversation !== step.conversation);
    return next.length === list.length ? (list as UnsentSend[]) : next;
  }
  const at = list.findIndex((e) => e.id === step.id);
  if (at < 0) return list as UnsentSend[];
  if (step.type === "sent" || step.type === "drop") return list.filter((e) => e.id !== step.id);
  const sending = step.type === "retrying";
  if (list[at].sending === sending) return list as UnsentSend[];
  const next = [...list];
  next[at] = { ...list[at], sending };
  return next;
}

/**
 * The message is in the thread after all: a user message with the same words AFTER the message
 * that was last when it was sent. Positional: an older message with the same words never counts.
 * When there is no such anchor (the thread was empty: it may have been still loading) or it is not
 * in the thread (an earlier window, a reload), nothing can be told: false (the copy stays until a
 * Retry goes or the person deletes it).
 */
export function unsentArrived(messages: readonly { id?: string; role: string; content: string; unsent?: unknown }[], entry: Pick<UnsentSend, "text" | "after">): boolean {
  const want = String(entry.text ?? "").trim();
  // Sent into an empty (perhaps still loading) thread: nothing to tell an old message from a new one.
  if (entry.after === null) return false;
  const at = messages.findIndex((m) => m.id === entry.after);
  if (at < 0) return false;
  const from = at + 1;
  for (let i = from; i < messages.length; i++) {
    const m = messages[i];
    if (!m.unsent && String(m.role || "").toLowerCase() === "user" && String(m.content ?? "").trim() === want) return true;
  }
  return false;
}

/**
 * The thread's messages with the unsent ones in their place: each right after the message that was
 * last when it was sent (at the end when that message is not loaded; first when the thread was empty).
 */
export function withUnsentMessages<M extends { id?: string }>(messages: readonly M[], entries: readonly UnsentSend[], present: (entry: UnsentSend) => M): M[] {
  if (!entries.length) return messages as M[];
  const index = new Map<string, number>();
  messages.forEach((m, i) => {
    if (m.id) index.set(m.id, i);
  });
  const placed = new Map<number, M[]>();
  for (const e of entries) {
    const at = e.after === null ? -1 : index.has(e.after) ? (index.get(e.after) as number) : messages.length - 1;
    placed.set(at, [...(placed.get(at) || []), present(e)]);
  }
  const out: M[] = [...(placed.get(-1) || [])];
  messages.forEach((m, i) => {
    out.push(m, ...(placed.get(i) || []));
  });
  return out;
}

/** A send the person stopped (Stop, the host's Cancel): an AbortError is never a failure to report. */
export function isStoppedSend(reason: unknown): boolean {
  return Boolean(reason) && typeof reason === "object" && (reason as { name?: unknown }).name === "AbortError";
}

/** The reason in words, whatever was thrown: an Error's message, a string, an object's `message` /
 * `detail` / `error` sentence; never "[object Object]". */
export function sendFailureReason(reason: unknown): string {
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");
  if (typeof reason === "string") return text(reason) || "The message could not be sent.";
  if (reason && typeof reason === "object") {
    const o = reason as Record<string, unknown>;
    const nested = o.error && typeof o.error === "object" ? (o.error as Record<string, unknown>) : null;
    return text(o.message) || text(o.detail) || text(o.error) || text(nested?.message) || "The message could not be sent.";
  }
  return "The message could not be sent.";
}
