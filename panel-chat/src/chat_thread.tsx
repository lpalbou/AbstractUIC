import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@abstractframework/ui-kit";

import {
  ChatMessageCard,
  type ChatMessage,
  type ChatMessageCardProps,
} from "./chat_message_card.js";
import { ToolActivityGroup } from "./tool_activity.js";

export type ChatThreadProps = {
  messages: ChatMessage[];
  className?: string;
  empty?: React.ReactNode;
  autoScroll?: boolean;
  autoScrollThresholdPx?: number;
  /** Optional content after messages, kept inside the same scroll surface. */
  after?: React.ReactNode;
  /** A stable identity for `after`, so newly presented content can follow
   * normal auto-scroll intent without treating arbitrary React nodes as data. */
  afterKey?: string | number | null;
  messageProps?: Omit<ChatMessageCardProps, "message">;
  /**
   * Opens the thread with the message `messageId` at the TOP of the scroll surface instead of
   * sticking to the bottom (an automation opened on its newest run, or on what needs the person).
   * Decided ONCE per `key` (e.g. the automation's id): the first render that carries the message
   * places it; nothing scrolls the thread after that (new messages, content growth, a later
   * change of `messageId`) until the person scrolls to the bottom themselves, which brings back
   * the usual following. A message that never arrives leaves the thread where it is. Absent = the
   * thread sticks to the bottom, exactly as before (the markup is the same either way).
   */
  openAt?: { key: string; messageId: string } | null;
  /**
   * Earlier messages exist that the host has not loaded (an automation's older runs): a "load
   * earlier" control at the top of the thread, and the person's own scroll to the top asks for
   * them too (`onLoad`, never while `loading`). Once they are in (the first message changed), the
   * thread keeps the person's place: what they were reading stays where it was. Absent = no
   * control (the markup is the same as before).
   */
  earlier?: { label: string; loading?: boolean; loadingLabel?: string; onLoad: () => void } | null;
  /**
   * Earlier errors are shown (`true`) or hidden (`false`, the default): see `chatHiddenErrors` for
   * what is hidden and what never is. Controlled when given; the thread's own state otherwise.
   * The thread stores nothing: a host that remembers the choice keeps it and passes it back.
   */
  showErrors?: boolean;
  /** Asked with the new choice when the person presses the toggle (controlled or not). */
  onShowErrorsChange?: (show: boolean) => void;
  /** The toggle's words (`CHAT_ERROR_WORDS`), e.g. the host's noun `{ one: "failed run", many: "failed runs" }`. */
  errorWords?: Partial<ChatErrorWords>;
  /**
   * Message ids never hidden, with their turn: what needs the person (an unread result) or what a
   * link points at. `openAt.messageId` is always kept.
   */
  keepVisible?: readonly string[];
  /**
   * Message ids the person has not seen yet (an automation's unseen results). Hidden like the
   * others when they are errors; the toggle then says how many of the hidden are new ("28 failed
   * runs hidden, 12 new"). A hidden message is not drawn, so nothing in it can count as seen.
   */
  unreadIds?: readonly string[];
  /**
   * The "New" marker of the hidden unread messages: drawn inside the errors line while it counts
   * some, with exactly the ids it counts (e.g. a `VisibleContentMarker` that acknowledges them once
   * the line has been on screen). The line IS their marker: they are not drawn.
   */
  renderUnreadMarker?: (ids: readonly string[]) => React.ReactNode;
};

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The errors toggle's words (panel-chat's own chat strings; a host passes its own noun). */
export const CHAT_ERROR_WORDS = {
  one: "error",
  many: "errors",
  hidden: "{count} {noun} hidden",
  hiddenNew: "{count} {noun} hidden, {new} new",
  shown: "{count} {noun} shown",
  show: "Show",
  hide: "Hide",
} as const;
export type ChatErrorWords = { [K in keyof typeof CHAT_ERROR_WORDS]: string };

/** The toggle's sentence: "28 failed runs hidden", "28 failed runs hidden, 12 new", "28 failed runs shown". */
export function chatErrorsLabel(count: number, shown: boolean, words?: Partial<ChatErrorWords>, unread = 0): string {
  const w = { ...CHAT_ERROR_WORDS, ...(words || {}) };
  return (shown ? w.shown : unread > 0 ? w.hiddenNew : w.hidden).replace("{count}", String(count)).replace("{noun}", count === 1 ? w.one : w.many).replace("{new}", String(unread));
}

const is_error = (m: ChatMessage): boolean => String(m.level || "").trim().toLowerCase() === "error";

/**
 * THE rule of hidden errors (operator 2026-12-13: "by default, we should hide the errors with a
 * toggle to show/hide them"). While errors are hidden, an error-level message (`level: "error"`:
 * a failed run, a failed turn, an error card) is hidden together with its turn (`turnKey`: an
 * automation run's task goes with its failure), EXCEPT what answers what the person did last:
 *  - the newest entry: the turn of the thread's last message that is not an unsent one (the run
 *    that just failed, the answer to what they just sent);
 *  - an error newer than the person's last (sent) message: it belongs to the current turn;
 *  - a turn holding a message in `keep` (a deep-link target);
 *  - never a message that could not be sent (`unsent`) nor one still being written (`live`).
 * `count`: the error messages hidden; `unread`: the hidden messages whose id is in `unreadIds`. Pure.
 */
export function chatHiddenErrors(messages: readonly ChatMessage[], keep: readonly string[] = [], unreadIds: readonly string[] = []): { hidden: ReadonlySet<ChatMessage>; count: number; unread: number; unreadHidden: string[] } {
  const hidden = new Set<ChatMessage>();
  const unreadHidden: string[] = [];
  const turn = (m: ChatMessage, i: number) => (m.turnKey ? `t:${m.turnKey}` : `i:${i}`);
  let last = -1;
  let last_user = -1;
  messages.forEach((m, i) => {
    if (m.unsent) return;
    last = i;
    if (String(m.role || "").toLowerCase() === "user") last_user = i;
  });
  if (last < 0) return { hidden, count: 0, unread: 0, unreadHidden };
  const kept = new Set<string>([turn(messages[last], last)]);
  const wanted = new Set(keep.filter(Boolean));
  messages.forEach((m, i) => {
    if ((m.id && wanted.has(m.id)) || (i > last_user && is_error(m))) kept.add(turn(m, i));
  });
  const failed = new Set<string>();
  messages.forEach((m, i) => {
    if (is_error(m) && !m.unsent && !kept.has(turn(m, i))) failed.add(turn(m, i));
  });
  const unseen = new Set(unreadIds);
  let count = 0;
  let unread = 0;
  messages.forEach((m, i) => {
    if (!failed.has(turn(m, i)) || m.unsent || m.live) return;
    hidden.add(m);
    if (is_error(m)) count += 1;
    if (m.id && unseen.has(m.id)) {
      unread += 1;
      unreadHidden.push(m.id);
    }
  });
  return { hidden, count, unread, unreadHidden };
}

/** How many pages of earlier messages that are all hidden errors the thread asks for by itself, in a row. */
export const CHAT_EARLIER_AUTO_ASKS = 3;

/** The jump buttons' words (panel-chat's own chat strings; operator 2026-11-28). */
export const CHAT_JUMP_WORDS = { start: "Go to the beginning", end: "Go to the latest" } as const;
/** How long the jump buttons stay after the person stops scrolling. */
export const CHAT_JUMP_HIDE_MS = 1400;

/** The jump buttons' flags. */
export type ChatJumpFlags = { mounted: boolean; visible: boolean; top: boolean; bottom: boolean };
/**
 * The jump buttons after one scroll event of the person (pure, constant work): shown, and whether
 * the thread is at its top / bottom. `changed` is false when nothing the buttons show changed: the
 * thread then sets no state.
 */
export function chatJumpStep(prev: ChatJumpFlags, m: { scrollTop: number; scrollHeight: number; clientHeight: number }): { next: ChatJumpFlags; changed: boolean } {
  const top = m.scrollTop <= 4;
  const bottom = m.scrollHeight - m.scrollTop - m.clientHeight <= 4;
  if (prev.mounted && prev.visible && prev.top === top && prev.bottom === bottom) return { next: prev, changed: false };
  return { next: { mounted: true, visible: true, top, bottom }, changed: true };
}

function is_near_bottom(el: HTMLElement, thresholdPx: number): boolean {
  const thr = Math.max(0, Math.trunc(thresholdPx));
  const remaining = el.scrollHeight - el.scrollTop - el.clientHeight;
  return remaining <= thr;
}

export function ChatThread(props: ChatThreadProps): React.ReactElement {
  const threshold =
    typeof props.autoScrollThresholdPx === "number" &&
    Number.isFinite(props.autoScrollThresholdPx)
      ? props.autoScrollThresholdPx
      : 120;
  const auto = props.autoScroll !== false;
  const list_ref = useRef<HTMLDivElement | null>(null);
  const bottom_ref = useRef<HTMLDivElement | null>(null);
  const open_at = props.openAt ?? null;
  const [stick, set_stick] = useState(() => !open_at);
  // The opening placed (its key), and the offset the thread set itself (its scroll event is not
  // the person's).
  const placed_ref = useRef<string | null>(null);
  const own_scroll_ref = useRef<number | null>(null);
  // Following the bottom is held from the placement until the person scrolls to the bottom (a
  // ref: the effects of the placement's own commit still see the old `stick`).
  const hold_ref = useRef(false);
  // "Load earlier": the latest control (the scroll listener reads it), and the place to keep while
  // the earlier messages arrive (the first message then, and the distance to the bottom).
  const earlier = props.earlier ?? null;
  const earlier_ref = useRef(earlier);
  earlier_ref.current = earlier;
  const keep_ref = useRef<{ first: string; visible_first: string; from_bottom: number } | null>(null);
  // The first SHOWN message (a page of earlier messages that are all hidden errors shows nothing:
  // the thread then asks for the next page itself, instead of leaving the person at a dead end).
  const visible_first_ref = useRef("");
  const reask_ref = useRef(false);
  // Automatic asks in a row (pages that brought nothing to show): at most CHAT_EARLIER_AUTO_ASKS,
  // then the "load earlier" control stays for the person.
  const auto_asks_ref = useRef(0);
  // The last ask by the person's scroll: scroll events come faster than `loading` arrives, and a
  // failed load must not be asked again on every event at the top.
  const last_ask_ref = useRef(0);
  const request_earlier = (by_scroll = false, auto = false) => {
    const e = earlier_ref.current;
    const list = list_ref.current;
    if (!e || e.loading || !list) return;
    // The person's own ask starts a new run of automatic asks.
    if (!auto) auto_asks_ref.current = 0;
    const now = Date.now();
    if (by_scroll && now - last_ask_ref.current < 1500) return;
    last_ask_ref.current = now;
    const first = Array.isArray(props.messages) && props.messages.length ? String(props.messages[0].id ?? "") : "";
    keep_ref.current = { first, visible_first: visible_first_ref.current, from_bottom: list.scrollHeight - list.scrollTop };
    e.onLoad();
  };
  const request_earlier_ref = useRef(request_earlier);
  request_earlier_ref.current = request_earlier;
  // The jump buttons (beginning / latest): drawn once the person first scrolls, shown while they
  // scroll and a moment after, kept while pointed at or focused.
  // Constant work per scroll event: two comparisons, a timer, and a state change only when the
  // visibility or the at-top / at-bottom flags change.
  const [jump, set_jump] = useState<ChatJumpFlags>({ mounted: false, visible: false, top: false, bottom: false });
  const jump_ref = useRef(jump);
  jump_ref.current = jump;
  const jump_timer_ref = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jump_held_ref = useRef(false);
  const hide_jump_later = () => {
    if (jump_timer_ref.current) clearTimeout(jump_timer_ref.current);
    jump_timer_ref.current = setTimeout(() => {
      if (!jump_held_ref.current) set_jump((j) => (j.visible ? { ...j, visible: false } : j));
    }, CHAT_JUMP_HIDE_MS);
  };
  const show_jump = (el: HTMLElement) => {
    const step = chatJumpStep(jump_ref.current, el);
    if (step.changed) {
      jump_ref.current = step.next;
      set_jump(step.next);
    }
    hide_jump_later();
  };
  const show_jump_ref = useRef(show_jump);
  show_jump_ref.current = show_jump;
  useEffect(() => () => {
    if (jump_timer_ref.current) clearTimeout(jump_timer_ref.current);
  }, []);

  const all = useMemo(
    () => (Array.isArray(props.messages) ? props.messages : []),
    [props.messages],
  );
  // Hidden errors (`chatHiddenErrors`): controlled by `showErrors` when given.
  const [own_show, set_own_show] = useState(false);
  const show_errors = typeof props.showErrors === "boolean" ? props.showErrors : own_show;
  const keep_key = [open_at?.messageId ?? "", ...(props.keepVisible ?? [])].join("\u0000");
  const unread_key = (props.unreadIds ?? []).join("\u0000");
  const errors = useMemo(() => chatHiddenErrors(all, keep_key.split("\u0000"), unread_key ? unread_key.split("\u0000") : []), [all, keep_key, unread_key]);
  const msgs = useMemo(() => (show_errors || !errors.count ? all : all.filter((m) => !errors.hidden.has(m))), [all, errors, show_errors]);
  visible_first_ref.current = msgs.length ? String(msgs[0].id ?? "") : "";
  const bar_ref = useRef<HTMLDivElement | null>(null);
  const has_bar = errors.count > 0;
  // The elements before the first group: the errors toggle, then the "load earlier" control.
  const lead = (has_bar ? 1 : 0) + (earlier ? 1 : 0);
  const bar_height = () => bar_ref.current?.getBoundingClientRect?.().height ?? 0;
  const groups = useMemo(() => {
    // A session-policy decision is a note on the tool group it covers, not an
    // item of its own: it joins the FIRST group of its run (wherever it
    // arrived), and stays a standalone line only when the run has no group.
    const toolRuns = new Set<string>();
    for (const message of msgs) if (message.toolActivity && message.runId) toolRuns.add(message.runId);
    const attachable = (message: ChatMessage) =>
      message.kind === "tool_policy_decision" && !message.toolActivity && Boolean(message.runId) && toolRuns.has(message.runId!);
    const out: ChatMessage[][] = [];
    for (const message of msgs) {
      if (attachable(message)) continue;
      const last = out[out.length - 1];
      if (
        message.toolActivity &&
        last?.[0]?.toolActivity &&
        last[0].runId === message.runId
      )
        last.push(message);
      else out.push([message]);
    }
    const notes = new Map<ChatMessage[], string[]>();
    for (const message of msgs) {
      if (!attachable(message)) continue;
      const home = out.find((group) => group[0].toolActivity && group[0].runId === message.runId);
      if (!home) continue;
      const list = notes.get(home) || [];
      const text = String(message.content || "").trim();
      if (text && !list.includes(text)) list.push(text);
      notes.set(home, list);
    }
    return out.map((group) => ({ group, notes: notes.get(group) || [] }));
  }, [msgs]);

  // The person's scroll: the jump buttons and "load earlier" in every thread; following the bottom
  // only with `autoScroll`.
  useEffect(() => {
    const el = list_ref.current;
    if (!el) return;
    // `event`: a real scroll (the listener); the first call below only reads where the thread is.
    const on_scroll = (event?: Event) => {
      if (own_scroll_ref.current !== null && el.scrollTop === own_scroll_ref.current) {
        own_scroll_ref.current = null;
        return;
      }
      own_scroll_ref.current = null;
      if (event) show_jump_ref.current(el);
      // The person scrolled to the top: the earlier messages, as the control would.
      if (el.scrollTop <= 24 && earlier_ref.current) request_earlier_ref.current(true);
      if (!auto) return;
      const near = is_near_bottom(el, threshold);
      if (near) hold_ref.current = false;
      set_stick(near);
    };
    el.addEventListener("scroll", on_scroll, { passive: true });
    // An opening at a message waits for the person's own scroll before following the bottom.
    if (!open_at && auto) on_scroll();
    return () => el.removeEventListener("scroll", on_scroll);
  }, [auto, threshold]);

  // The opening at a message (`openAt`), once per key: its group's element (each group renders one
  // element, in order, before `after`) goes to the top of this scroll surface.
  const open_key = open_at?.key ?? null;
  const open_id = open_at?.messageId ?? null;
  useBeforePaint(() => {
    if (open_key === null || open_id === null || placed_ref.current === open_key) return;
    const list = list_ref.current;
    if (!list) return;
    const idx = groups.findIndex(({ group }) => group.some((m) => m.id === open_id));
    // The errors toggle and the "load earlier" control, when shown, come first (`lead`).
    const target = idx >= 0 ? (list.children[idx + lead] as HTMLElement | undefined) : undefined;
    if (!target) return;
    placed_ref.current = open_key;
    hold_ref.current = true;
    set_stick(false);
    // Below the errors toggle, which stays at the top of the surface.
    list.scrollTop += target.getBoundingClientRect().top - list.getBoundingClientRect().top - bar_height();
    own_scroll_ref.current = list.scrollTop;
    // A thread too short to scroll can never be scrolled to its bottom by the person: it follows
    // what arrives below, as before.
    if (list.scrollHeight <= list.clientHeight + 1) {
      hold_ref.current = false;
      set_stick(true);
    }
  }, [open_key, open_id, groups]);

  // The earlier messages are in (the first message changed): the place the person was reading is
  // kept, by its distance to the bottom (what was below did not move).
  const first_id = all.length ? String(all[0].id ?? "") : "";
  useBeforePaint(() => {
    const keep = keep_ref.current;
    const list = list_ref.current;
    if (!keep || !list) return;
    if (first_id === keep.first) {
      if (!earlier) keep_ref.current = null;
      return;
    }
    keep_ref.current = null;
    list.scrollTop = Math.max(0, list.scrollHeight - keep.from_bottom);
    own_scroll_ref.current = list.scrollTop;
    // The page asked for brought nothing to show (all hidden errors): the next page, as soon as it can.
    if (visible_first_ref.current !== keep.visible_first) auto_asks_ref.current = 0;
    else if (auto_asks_ref.current < CHAT_EARLIER_AUTO_ASKS) reask_ref.current = true;
  }, [first_id, earlier]);
  const earlier_loading = Boolean(earlier?.loading);
  useEffect(() => {
    if (!reask_ref.current || !earlier || earlier_loading) return;
    reask_ref.current = false;
    auto_asks_ref.current += 1;
    request_earlier(false, true);
  }, [first_id, earlier_loading, Boolean(earlier)]);

  // Re-stick on CONTENT growth, not just message count: a streaming answer
  // mutates a message's content and grows below the fold. ANY message's
  // growth moves the bottom (tool/status cards update in place too), so the
  // signature sums every content length.
  const content_signature = useMemo(() => {
    let total = 0;
    for (const m of msgs) {
      total += String(m.content ?? "").length;
      for (const file of m.artifactRefs || [])
        total += file.id.length + (file.name?.length || 0) + 1;
      total += (m.artifactIds?.length || 0) + (m.attachments?.length || 0) + (m.notices?.length || 0);
      // Generated media arriving (a src filled in) moves the bottom too.
      if (Array.isArray(m.media))
        for (const item of m.media) total += String(item?.src ?? "").length + 1;
    }
    return `${msgs.length}:${total}:${String(props.afterKey ?? "")}:${show_errors ? 1 : 0}`;
  }, [msgs, props.afterKey, show_errors]);

  useEffect(() => {
    if (!auto) return;
    if (!stick || hold_ref.current) return;
    // Own only this scroll surface. scrollIntoView also scrolls enclosing
    // hidden-overflow app shells, moving headers offscreen after tool growth.
    const list = list_ref.current;
    if (list) {
      list.scrollTop = list.scrollHeight;
      // The thread's own following: not the person's scroll (no jump buttons for it).
      own_scroll_ref.current = list.scrollTop;
    }
  }, [auto, stick, content_signature]);

  // An inline image/video/audio grows AFTER its message rendered (decode,
  // metadata): follow it when the reader is at the bottom. Load events do not
  // bubble, so the thread listens in the capture phase.
  useEffect(() => {
    if (!auto) return;
    const list = list_ref.current;
    if (!list) return;
    const follow = () => {
      if (stick && !hold_ref.current) {
        list.scrollTop = list.scrollHeight;
        own_scroll_ref.current = list.scrollTop;
      }
    };
    list.addEventListener("load", follow, true);
    list.addEventListener("loadedmetadata", follow, true);
    return () => {
      list.removeEventListener("load", follow, true);
      list.removeEventListener("loadedmetadata", follow, true);
    };
  }, [auto, stick]);

  const jump_to = (where: "start" | "end") => {
    const list = list_ref.current;
    if (!list) return;
    const reduce = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = where === "start" ? 0 : list.scrollHeight;
    if (typeof list.scrollTo === "function") list.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    else list.scrollTop = top;
  };
  const hold_jump = () => {
    jump_held_ref.current = true;
    if (jump_timer_ref.current) clearTimeout(jump_timer_ref.current);
    set_jump((j) => (j.visible ? j : { ...j, visible: true }));
  };
  const release_jump = () => {
    jump_held_ref.current = false;
    hide_jump_later();
  };

  // Showing or hiding errors keeps the reading position: at the end of the thread, the end stays
  // in place (what was last stays last on screen); elsewhere the first group showing under the
  // toggle (or the next one still shown) stays where it was.
  const group_key = (group: ChatMessage[], idx: number) => String(group[0].id || "") || String(group[0].ts || "") + ":" + String(group[0].role || "") + ":" + idx;
  const anchor_ref = useRef<{ keys: string[]; offset: number } | { from_bottom: number } | null>(null);
  const toggle_errors = () => {
    const list = list_ref.current;
    anchor_ref.current = null;
    if (list && typeof list.getBoundingClientRect === "function") {
      if (list.scrollHeight > list.clientHeight + 1 && is_near_bottom(list, 4)) anchor_ref.current = { from_bottom: list.scrollHeight - list.scrollTop };
      else {
        const top = list.getBoundingClientRect().top;
        const under = top + bar_height();
        for (let i = 0; i < groups.length; i++) {
          const el = list.children[lead + i] as HTMLElement | undefined;
          const r = el?.getBoundingClientRect?.();
          if (!r || r.bottom <= under) continue;
          anchor_ref.current = { keys: groups.slice(i).map(({ group }, j) => group_key(group, i + j)), offset: r.top - top };
          break;
        }
      }
    }
    const next = !show_errors;
    if (typeof props.showErrors !== "boolean") set_own_show(next);
    props.onShowErrorsChange?.(next);
  };
  useBeforePaint(() => {
    const anchor = anchor_ref.current;
    anchor_ref.current = null;
    const list = list_ref.current;
    if (!anchor || !list) return;
    if ("from_bottom" in anchor) {
      list.scrollTop = Math.max(0, list.scrollHeight - anchor.from_bottom);
    } else {
      const at = new Map(groups.map(({ group }, idx) => [group_key(group, idx), idx] as const));
      const key = anchor.keys.find((k) => at.has(k));
      const el = key === undefined ? undefined : (list.children[lead + (at.get(key) as number)] as HTMLElement | undefined);
      if (!el) return;
      list.scrollTop += el.getBoundingClientRect().top - list.getBoundingClientRect().top - anchor.offset;
    }
    own_scroll_ref.current = list.scrollTop;
  }, [show_errors]);
  const error_words = { ...CHAT_ERROR_WORDS, ...(props.errorWords || {}) };
  const bar_label_id = useId();

  return (
    <div
      ref={list_ref}
      className={["pc-chat-thread", props.className].filter(Boolean).join(" ")}
      {...(!all.length ? { "data-empty": "" } : {})}
    >
      {!all.length ? props.empty || null : null}
      {has_bar ? (
        // One slim line at the top of the thread, sticky: reachable without scrolling the history
        // (the errors are spread over all of it), it also says why a thread looks emptier than it is.
        // Its own opaque band across the thread (the thread's background), the pill centred in it:
        // while stuck at the top nothing reads through or beside it.
        <div ref={bar_ref} className="pc-chat-errors-band">
        <div className="pc-chat-errors" data-errors={show_errors ? "shown" : "hidden"}>
          <span id={bar_label_id} className="pc-chat-errors__label" aria-live="polite">
            {chatErrorsLabel(errors.count, show_errors, error_words, errors.unread)}
            {/* Under the label only: it covers no control (the Show button keeps every pixel). */}
            {!show_errors && errors.unreadHidden.length && props.renderUnreadMarker ? <span className="pc-chat-errors__marker">{props.renderUnreadMarker(errors.unreadHidden)}</span> : null}
          </span>
          <button type="button" className="pc-chat-errors__button" data-action="toggle-errors" aria-expanded={show_errors} aria-describedby={bar_label_id} onClick={toggle_errors}>
            {show_errors ? error_words.hide : error_words.show}
          </button>
        </div>
        </div>
      ) : null}
      {earlier ? (
        <div className="pc-chat-earlier">
          <button type="button" className="pc-chat-earlier__button" data-action="load-earlier" disabled={Boolean(earlier.loading)} aria-busy={earlier.loading ? true : undefined} onClick={() => request_earlier()}>
            {earlier.loading ? earlier.loadingLabel || earlier.label : earlier.label}
          </button>
        </div>
      ) : null}
      {groups.map(({ group, notes }, idx) => {
        const m = group[0];
        const key = group_key(group, idx);
        return m.toolActivity ? (
          <ToolActivityGroup
            key={key}
            tools={group.map((message) => message.toolActivity!)}
            notes={notes}
            statistics={group[group.length - 1].statistics}
            showCopy={props.messageProps?.showCopy}
          />
        ) : (
          <ChatMessageCard
            key={key}
            message={m}
            {...(props.messageProps || {})}
          />
        );
      })}
      {props.after}
      <div ref={bottom_ref} />
      {jump.mounted ? (
        <div className="pc-chat-jump" data-visible={jump.visible ? "true" : "false"}>
          <div className="pc-chat-jump__stack" onPointerEnter={hold_jump} onPointerLeave={release_jump} onFocus={hold_jump} onBlur={release_jump}>
            <button type="button" className="pc-chat-jump__button" data-action="jump-start" aria-label={CHAT_JUMP_WORDS.start} title={CHAT_JUMP_WORDS.start} hidden={jump.top} onClick={() => jump_to("start")}>
              <Icon name="chevronDown" size={16} className="pc-chat-jump__up" />
            </button>
            <button type="button" className="pc-chat-jump__button" data-action="jump-end" aria-label={CHAT_JUMP_WORDS.end} title={CHAT_JUMP_WORDS.end} hidden={jump.bottom} onClick={() => jump_to("end")}>
              <Icon name="chevronDown" size={16} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default ChatThread;
