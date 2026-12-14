#!/usr/bin/env node
/**
 * The helpers every host wrote (0.9.19): `useStoredShowErrors` (the earlier-errors choice per storage
 * key, hidden by default, tolerant of an unavailable storage) and `ChatSendAttempts` (one request id
 * per message, so a Retry is the same request). Run after `npm run build`.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "./hook_harness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const pc = await import(join(here, "..", "dist", "index.js"));
const { useStoredShowErrors, readStoredShowErrors, writeStoredShowErrors, ChatSendAttempts } = pc;
let failures = 0;
let checks = 0;
const check = (name, cond, detail) => {
  checks += 1;
  if (!cond) {
    failures += 1;
    console.error(`  FAIL ${name}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ""}`);
  }
};
const store = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const broken = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("full"); }, removeItem() { throw new Error("blocked"); } };

{
  const s = store();
  check("stored: hidden by default", readStoredShowErrors("k", s) === false);
  writeStoredShowErrors("k", true, s);
  check("stored: shown is kept under its key", readStoredShowErrors("k", s) === true && readStoredShowErrors("other", s) === false);
  writeStoredShowErrors("k", false, s);
  check("stored: hidden again removes it", !s.m.has("k"));
  writeStoredShowErrors("", true, s);
  check("stored: no key, nothing stored", s.m.size === 0 && readStoredShowErrors("", s) === false);
  let threw = false;
  try { writeStoredShowErrors("k", true, broken); readStoredShowErrors("k", broken); } catch { threw = true; }
  check("stored: a storage that refuses is tolerated", !threw && readStoredShowErrors("k", broken) === false);
  check("stored: no storage at all", readStoredShowErrors("k", null) === false);
}
{
  // The hook: the chat's controlled pair, per key (localStorage is absent in node: it lasts for the view).
  const t = mount(({ k }) => useStoredShowErrors(k), { k: "acct-1" });
  check("hook: hidden by default, the chat's pair", t.tree.showErrors === false && typeof t.tree.onShowErrorsChange === "function");
  t.tree.onShowErrorsChange(true);
  t.render();
  check("hook: the person's choice applies", t.tree.showErrors === true);
  t.rerender({ k: "acct-2" });
  check("hook: another key starts hidden", t.tree.showErrors === false);
}
{
  let n = 0;
  const a = new ChatSendAttempts(() => `id-${++n}`);
  const first = a.attempt("auto-1", " Hello ", 40);
  const again = a.attempt("auto-1", "Hello", 41);
  check("attempts: a Retry of the same words reuses the first id and data", again.requestId === "id-1" && again.data === 40 && again.key === first.key);
  check("attempts: other words or another scope get their own id", a.attempt("auto-1", "Bye").requestId === "id-2" && a.attempt("auto-2", "Hello").requestId === "id-3");
  a.done(first.key);
  check("attempts: done forgets it (a new attempt, a new id)", a.attempt("auto-1", "Hello").requestId === "id-4");
  a.retain((key) => key === ChatSendAttempts.keyOf("auto-2", "Hello"));
  check("attempts: retain keeps only what is still unsent", a.size === 1);
  check("attempts: default ids are random", new ChatSendAttempts().attempt("s", "x").requestId.length > 8);
}

if (failures) {
  console.error(`check_chat_helpers: ${failures} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`check_chat_helpers: OK (${checks} checks: stored show-errors, send attempts)`);
