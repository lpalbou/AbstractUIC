// A small row of actions as ONE tab stop (WAI-ARIA toolbar, roving tabindex): Tab reaches the row
// once, the arrow keys (and Home / End) move between its actions, the last one used keeps the stop.
// The kit's pattern for one-stop groups (AfSegmented does the same for a radio group). Used for an
// automation run's footer actions so a long thread stays reasonable to travel by keyboard.
import React, { useEffect, useLayoutEffect, useRef } from "react";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The action to focus after `key` (pure): next / previous (wrapping), first, last; null otherwise. */
export function rovingIndex(count: number, current: number, key: string): number | null {
  if (count <= 0) return null;
  const at = current >= 0 && current < count ? current : 0;
  if (key === "ArrowRight" || key === "ArrowDown") return (at + 1) % count;
  if (key === "ArrowLeft" || key === "ArrowUp") return (at - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

const ACTIONS = "button:not([disabled]), a[href], summary, input:not([disabled]), [tabindex]";

export function RovingToolbar(props: React.HTMLAttributes<HTMLDivElement> & { label: string }): React.ReactElement {
  const { label, children, onKeyDown, onFocus, ...rest } = props;
  const ref = useRef<HTMLDivElement | null>(null);
  const active = useRef(0);
  // The row's own actions: not those inside an opened disclosure's body (they keep their own stop).
  const items = (): HTMLElement[] => {
    const root = ref.current;
    if (!root || typeof root.querySelectorAll !== "function") return [];
    return Array.from(root.querySelectorAll<HTMLElement>(ACTIONS)).filter((el) => {
      const d = el.closest("details");
      return !d || !root.contains(d) || el.tagName === "SUMMARY";
    });
  };
  const apply = () => {
    const list = items();
    if (active.current >= list.length) active.current = 0;
    list.forEach((el, i) => {
      el.tabIndex = i === active.current ? 0 : -1;
    });
  };
  useBeforePaint(apply);
  return (
    <div
      {...rest}
      ref={ref}
      role="toolbar"
      aria-label={label}
      data-roving=""
      onFocus={(event) => {
        const i = items().indexOf(event.target as HTMLElement);
        if (i >= 0 && i !== active.current) {
          active.current = i;
          apply();
        }
        onFocus?.(event);
      }}
      onKeyDown={(event) => {
        const list = items();
        const at = list.indexOf(event.target as HTMLElement);
        // Only between the row's own actions: keys inside an opened disclosure's body stay there.
        const next = at < 0 ? null : rovingIndex(list.length, at, event.key);
        if (next !== null && list.length > 1) {
          event.preventDefault();
          active.current = next;
          apply();
          list[next].focus();
        }
        onKeyDown?.(event);
      }}
    >
      {children}
    </div>
  );
}
