// Two small helpers every host of the chat wrote for itself (AbstractCode web, Observer, Assistant
// web): the stored "show earlier errors" choice, and the request id a Retry reuses.
import { useCallback, useMemo, useState } from "react";
import { randomId } from "@abstractframework/ui-kit";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** The stored choice for `key` (false: hidden, the default; also when storage is unavailable). */
export function readStoredShowErrors(key: string | null | undefined, storage: StorageLike | null = defaultStorage()): boolean {
  if (!key) return false;
  try {
    return storage?.getItem(key) === "1";
  } catch {
    return false;
  }
}

/** Remembers the choice under `key` (nothing for an empty key; a storage that refuses is ignored). */
export function writeStoredShowErrors(key: string | null | undefined, show: boolean, storage: StorageLike | null = defaultStorage()): void {
  if (!key) return;
  try {
    if (show) storage?.setItem(key, "1");
    else storage?.removeItem(key);
  } catch {
    // blocked or full storage: the choice lives for this page view only
  }
}

/**
 * The earlier-errors choice remembered per `storageKey` in this browser (e.g. one key per account):
 * hidden by default, the person's choice kept; with no key, or no storage, it lasts for the page view.
 * Returns the chat's controlled pair, to spread on `ChatThread`, `WorkflowChat`, `AutomationChat` or
 * `AutomationView`'s `chat`: `{...useStoredShowErrors(key)}`.
 */
export function useStoredShowErrors(storageKey: string | null | undefined): { showErrors: boolean; onShowErrorsChange: (show: boolean) => void } {
  const key = storageKey || "";
  const saved = useMemo(() => readStoredShowErrors(key), [key]);
  const [chosen, setChosen] = useState<{ key: string; show: boolean } | null>(null);
  const onShowErrorsChange = useCallback(
    (show: boolean) => {
      setChosen({ key, show });
      writeStoredShowErrors(key, show);
    },
    [key],
  );
  return { showErrors: chosen?.key === key ? chosen.show : saved, onShowErrorsChange };
}

/**
 * One request id per message, so a Retry of the same words is the SAME request (the gateway's
 * idempotency key): `attempt(scope, text, data)` returns the first attempt's id and `data` (e.g. the
 * run the words were written for) until `done(key)` forgets it, once the message went or was dropped
 * (a message that left `WorkflowChat`'s `onUnsentChange` list). `scope`: where the words go (an
 * automation; an automation and one of its runs).
 */
export class ChatSendAttempts<T = undefined> {
  private readonly held = new Map<string, { requestId: string; data: T }>();
  constructor(private readonly mint: () => string = randomId) {}
  static keyOf(scope: string, text: string): string {
    return JSON.stringify([String(scope), String(text ?? "").trim()]);
  }
  attempt(scope: string, text: string, ...data: T extends undefined ? [] : [data: T]): { key: string; requestId: string; data: T } {
    const key = ChatSendAttempts.keyOf(scope, text);
    let first = this.held.get(key);
    if (!first) {
      first = { requestId: this.mint(), data: data[0] as T };
      this.held.set(key, first);
    }
    return { key, requestId: first.requestId, data: first.data };
  }
  done(key: string): void {
    this.held.delete(key);
  }
  /** Forgets every attempt whose key `keep` does not accept (e.g. not in the unsent list any more). */
  retain(keep: (key: string) => boolean): void {
    for (const key of [...this.held.keys()]) if (!keep(key)) this.held.delete(key);
  }
  get size(): number {
    return this.held.size;
  }
}
