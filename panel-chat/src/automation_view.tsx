// One automation's page, the same in every app: the kit's header card (title, state, buttons,
// parameter chips) and the host's facts above, then the runs as the shared chat (`AutomationChat`),
// whose thread is the page's ONE scroll surface (its jump buttons, its hidden failed runs, its "Not
// sent" with Retry). The runs always keep most of the height: the full header stays only while it
// leaves them at least `AUTOMATION_THREAD_SHARE` of the page (measured on the view itself, never a
// viewport breakpoint); otherwise the header is ONE row (the host's start, the title, the state and
// "Controls") and Controls opens the full card OVER the runs (Escape or "Hide controls" closes it,
// focus goes into the card and comes back). Nothing above the thread scrolls. On a short pane the
// chips are one swipeable row and the composer starts at one line. (Lifted from AbstractCode web's
// automation page, operator 2026-12: the three apps share it.)
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AutomationHeaderCard, AutomationStateLabel, Icon, type AutomationHeaderCardProps } from "@abstractframework/ui-kit";

import { AutomationChat, type AutomationChatProps } from "./automation_chat.js";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The share of the page the runs keep at least. */
export const AUTOMATION_THREAD_SHARE = 0.55;
/** Below this height (px) the pane is short: chips on one row, the composer from one line. */
export const AUTOMATION_SHORT_PANE_PX = 600;
/** The view's words (panel-chat's own strings; a host may rename them). */
export const AUTOMATION_VIEW_WORDS = { controls: "Controls", hide: "Hide controls" } as const;

/**
 * Whether the header is the compact row (pure): the full header stays only while what is not the
 * runs (`fixed`: the header, the host's facts, the composer, as measured with the full header) leaves
 * the runs at least `share` of the page's height `pageHeight`.
 */
export function automationHeaderCompact(pageHeight: number, fixed: number, share = AUTOMATION_THREAD_SHARE, wasCompact = false): boolean {
  if (!(pageHeight > 0)) return false;
  // Back to the full header only with a margin (AUTOMATION_HEADER_MARGIN): no flip at the edge.
  return (pageHeight - fixed) / pageHeight < share + (wasCompact ? AUTOMATION_HEADER_MARGIN : 0) - 1e-9;
}

/** The extra share the runs must have before a compact header comes back full (hysteresis). */
export const AUTOMATION_HEADER_MARGIN = 0.04;

const thread0 = (root: HTMLElement): Element => root.querySelector(".pc-chat-thread") ?? root;

export type AutomationViewProps = {
  /** The header card's props (`AutomationHeaderCard`). */
  header: AutomationHeaderCardProps;
  /** The runs' props (`AutomationChat`). */
  chat: AutomationChatProps;
  /** The host's start of the top row (e.g. "Back to the conversation"); always shown. */
  start?: React.ReactNode;
  /** The host's notes at the end of the top row (a status, "Stop spoken reply"); always shown. */
  notes?: React.ReactNode;
  /** The host's facts under the card (workspaces, folder): part of the full header. */
  facts?: React.ReactNode;
  words?: Partial<typeof AUTOMATION_VIEW_WORDS>;
  className?: string;
};

export function AutomationView(props: AutomationViewProps): React.ReactElement {
  const w = { ...AUTOMATION_VIEW_WORDS, ...(props.words || {}) };
  const id = props.header.summary.automation_id;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<HTMLDivElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);
  const rowRef = useRef<HTMLDivElement | null>(null);
  // The height the opened card may take: the view less its top row (never past the view).
  const [room, setRoom] = useState(0);
  const fixedFull = useRef(0);
  const headFull = useRef(0);
  const fieldRest = useRef(0);
  const [compact, setCompact] = useState(false);
  const [short, setShort] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const headId = useId();
  useEffect(() => setExpanded(false), [id]);
  // Measured on the view: its height, and what the full header leaves the thread.
  useBeforePaint(() => {
    const root = rootRef.current;
    if (!root || typeof root.querySelector !== "function") return;
    const decide = () => {
      const page = root.clientHeight;
      const thread = root.querySelector<HTMLElement>(".pc-chat-thread");
      if (!page || !thread) return;
      setShort(page < AUTOMATION_SHORT_PANE_PX);
      setRoom(Math.max(0, page - (rowRef.current?.offsetHeight ?? 0) - 20));
      // What is not the runs = the full header (kept from its last full measurement) + everything
      // below the header measured NOW (the composer, the host's footer card), so a footer that
      // appears while compact counts too.
      const top = topRef.current?.offsetHeight ?? 0;
      // The composer counts at its resting height: lines the person types never flip the header.
      const field = root.querySelector<HTMLElement>(".pc-composer__textarea");
      const fieldHeight = field?.offsetHeight ?? 0;
      if (field && (fieldRest.current === 0 || fieldHeight < fieldRest.current)) fieldRest.current = fieldHeight;
      const typed = field ? Math.max(0, fieldHeight - fieldRest.current) : 0;
      setCompact((was) => {
        const below = Math.max(0, page - top - thread.clientHeight - typed);
        if (!was) headFull.current = top;
        fixedFull.current = headFull.current + below;
        return automationHeaderCompact(page, fixedFull.current, AUTOMATION_THREAD_SHARE, was);
      });
    };
    decide();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(decide);
    watch.observe(root);
    if (headRef.current) watch.observe(headRef.current);
    // The thread shrinks when a footer or a taller composer appears below it.
    watch.observe(thread0(root));
    return () => watch.disconnect();
  }, [id]);
  useEffect(() => {
    if (!compact) setExpanded(false);
  }, [compact]);
  // Opened: focus into the card and contained there (with Controls); Escape closes Archive's inline
  // confirmation first, then the card; a click outside closes it; focus returns to Controls.
  const close = (refocus = true) => {
    setExpanded(false);
    if (refocus && typeof window !== "undefined") window.setTimeout(() => toggleRef.current?.focus(), 0);
  };
  const focusables = (): HTMLElement[] => {
    const head = headRef.current;
    const inside = head ? Array.from(head.querySelectorAll<HTMLElement>("button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex='-1'])")).filter((el) => el.offsetParent !== null || el === document.activeElement) : [];
    return [...(toggleRef.current ? [toggleRef.current] : []), ...inside];
  };
  useEffect(() => {
    if (!expanded || typeof window === "undefined") return;
    window.setTimeout(() => focusables()[1]?.focus(), 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector(".af-modal")) return;
      if (e.key === "Escape") {
        const keep = headRef.current?.querySelector<HTMLElement>('[data-action="archive-cancel"]');
        if (keep) keep.click();
        else close();
        e.preventDefault();
        return;
      }
      if (e.key === "Tab") {
        const list = focusables();
        if (list.length < 2) return;
        const at = list.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (at <= 0 ? list.length - 1 : at - 1) : at < 0 || at === list.length - 1 ? 0 : at + 1;
        e.preventDefault();
        list[next].focus({ preventScroll: true });
      }
    };
    const onDown = (e: PointerEvent) => {
      const top = topRef.current;
      if (!top || document.querySelector(".af-modal")) return;
      if (e.target instanceof Node && !top.contains(e.target)) close(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown, true);
    };
  }, [expanded]);
  const s = props.header.summary;
  return (
    <div ref={rootRef} className={["pc-automation-view", props.className].filter(Boolean).join(" ")} data-header={compact ? "compact" : "full"} data-short={short ? "true" : undefined} {...(room > 0 ? { style: { ["--pc-automation-room" as string]: `${room}px` } as React.CSSProperties } : {})}>
      <div ref={topRef} className="pc-automation-view__top" data-compact={compact ? "true" : "false"} data-expanded={compact && expanded ? "true" : "false"}>
        {props.start || props.notes || compact ? (
          <div ref={rowRef} className="pc-automation-view__row">
            {props.start ? <div className="pc-automation-view__start">{props.start}</div> : null}
            {compact ? (
              <>
                <h2 className="pc-automation-view__title" title={s.title}>{s.title}</h2>
                <AutomationStateLabel status={s.status} />
                <button ref={toggleRef} type="button" className="pc-automation-view__toggle" data-action="toggle-header" aria-expanded={expanded} aria-controls={headId} onClick={() => (expanded ? close() : setExpanded(true))}>
                  <Icon name="chevronDown" size={14} /> <span>{expanded ? w.hide : w.controls}</span>
                </button>
              </>
            ) : (
              props.notes
            )}
          </div>
        ) : null}
        <div ref={headRef} id={headId} className="pc-automation-view__head" hidden={compact && !expanded}>
          {/* Compact: the host's notes ride in the card (the row stays ONE line). */}
          {compact && props.notes ? <div className="pc-automation-view__notes">{props.notes}</div> : null}
          <AutomationHeaderCard key={id} {...props.header} {...(short ? { chipRow: "scroll" as const } : {})} />
          {props.facts}
        </div>
      </div>
      {/* Not keyed: a "Not sent" message survives a round trip through another automation (the chat
          keeps it per automation). */}
      <AutomationChat {...props.chat} {...(short && !props.chat.composerRows ? { composerRows: 1 } : {})} />
    </div>
  );
}

export default AutomationView;
