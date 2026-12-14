import {
  ArtifactFetchContext,
  useMessageArtifacts,
  boundedArtifactFetch,
} from "./message_artifacts.js";
import type { AfGatewayFetch } from "@abstractframework/ui-kit";
import React, { useEffect, useMemo, useRef, useState } from "react";

import { Icon, useAfTooltips } from "@abstractframework/ui-kit";

import {
  unattachedSendBlock,
  type ComposerAttachment,
} from "./attachment_uploads.js";
import { ChatComposer } from "./chat_composer.js";
import type { ChatMessage, ChatMessageCardProps } from "./chat_message_card.js";
import { ChatThread, type ChatThreadProps } from "./chat_thread.js";
import { WorkingDots } from "./working_dots.js";
import { ComposerAttachmentChips } from "./composer_attachments.js";
import { chatToMarkdown, copyText, downloadTextFile } from "./utils.js";
import {
  DragPresence,
  dragCarriesFiles,
  draggedFileCount,
  dropZoneLabel,
  droppedFiles,
  folderRefusal,
  pastedFiles,
} from "./file_drop.js";
import {
  WorkflowInteractionPanel,
  type WorkflowInteraction,
} from "./workflow_interaction.js";
import type { StreamRepliesMode } from "./llm_delta.js";
import { AvatarConversation, type AvatarConversationOptions } from "./avatar_conversation.js";
import { mentionSendPayload, mentionsAfterSend, mentionsInText, mentionsWithInserted, unsentMentionsOf, type ChatMention, type ChatMentionCandidate, type ChatMentionSent } from "./mentions.js";
import { isStoppedSend, sendFailureReason, unsentArrived, unsentCopy, unsentFromCopy, unsentStep, withUnsentMessages, type ChatUnsentCopy, type ChatUnsentWords, type UnsentSend, type UnsentStep } from "./chat_unsent.js";

/** What the host's steer door answered (`POST commands {type:"inject_guidance"}`
 * answers `{accepted, duplicate, seq}`; ui-kit `SteerSubmitResult` fits). */
export type ChatSteerResult = {
  accepted: boolean;
  seq?: number;
  duplicate?: boolean;
};
/** "guide": steer the live run (inject_guidance). "queue": hold the message for the next turn. */
export type ChatSteerMode = "guide" | "queue";
export type ChatSteer = {
  /**
   * Called instead of `onSend` while `busy`. The host posts it (ui-kit
   * `submitSteer` posts `inject_guidance` through the app-origin proxy) or
   * queues it for the next turn. The chat never fetches.
   */
  onSteer: (text: string, mode: ChatSteerMode, ctx?: { mentions: ChatMentionSent[] }) => Promise<ChatSteerResult>;
  /** Default `["guide"]`. With both, the busy composer offers a mode switch. */
  modes?: ChatSteerMode[];
  /** The run is parked on a wait: guidance delivers at its next wake (steers do not wake runs). */
  parked?: boolean;
};
export type ChatToolbar = {
  onNewSession?: () => void | Promise<unknown>;
  onClear?: () => void | Promise<unknown>;
  /** Download the transcript as Markdown (`chatToMarkdown`). */
  exportTranscript?: { filename: string; heading?: string } | false;
  /** Copy the transcript as Markdown. */
  copyTranscript?: boolean;
};

/** What a send through the chat came to: `sent`; `failed` (kept as a "Not sent" message, or in the
 * Avatar view the words in the box); `stopped` by the person (the words in the box); `held` (the chat
 * could not send now: the words in the box); `partial` (went, some mentions stopped); `moved` (stopped
 * after the person went to another conversation: no box holds the words, the host keeps them). A send
 * still pending when the chat unmounts resolves `stopped` or `failed` with no box holding the words:
 * the host keeps them. */
export type ChatSendOutcome = "sent" | "failed" | "stopped" | "held" | "partial" | "moved";
/** A host's own send through the chat (`WorkflowChatProps.sendRef`). */
export type WorkflowChatSend = (text: string, opts?: { mentions?: ChatMentionSent[] }) => Promise<ChatSendOutcome>;

export type WorkflowChatProps = {
  /** Optional second presentation; the existing controlled composer and actions stay mounted.
   * Its `sessionKey` defaults to `conversationKey`. */
  avatarConversation?: Omit<AvatarConversationOptions, "sessionKey"> & { sessionKey?: string };
  /** Fully controlled transcript. The host owns message persistence and identity. */
  messages: ChatMessage[];
  /**
   * Opens the thread with this message at the top instead of at the bottom, once per `key`
   * (`ChatThreadProps.openAt`; e.g. an automation's id and its newest run's first message).
   * Absent = the thread sticks to the bottom, as before.
   */
  openAt?: ChatThreadProps["openAt"];
  /** Earlier messages the host can load (`ChatThreadProps.earlier`): the thread's "load earlier"
   * control, and the person's scroll to the top. Absent = none. */
  earlier?: ChatThreadProps["earlier"];
  /** `false`: no composer (a read-only thread whose host offers no message to send). Default true. */
  composer?: boolean;
  /** The message box's starting height in lines (it grows as the person types). Default 2. */
  composerRows?: number;
  /**
   * The host's own send through the chat (push-to-talk, dictation that sends at once): the chat
   * puts its `send(text, {mentions?})` here. It goes through `onSend` (or the steer) like the
   * composer's Send, so a failure is the same "Not sent" message with Retry / Edit / Delete, kept
   * with its conversation; a pending send is not a failure; a stopped one, or one the chat cannot
   * make now ("held": a busy run, another send in flight), puts the words in the box. When the box
   * held the start of the message (words typed before speaking), it is emptied on failure like a
   * composer send. A host send asked while another send is in flight waits for it, then goes (or is
   * held); the same words asked again while they are being sent are that same send. Mentions are
   * dropped while `mentionsUnavailable`, as for the composer. Resolves with a `ChatSendOutcome`.
   */
  sendRef?: React.MutableRefObject<WorkflowChatSend | null>;
  /** Earlier errors shown or hidden (default hidden): `ChatThreadProps.showErrors`. */
  showErrors?: ChatThreadProps["showErrors"];
  onShowErrorsChange?: ChatThreadProps["onShowErrorsChange"];
  /** The errors toggle's words, e.g. `{ one: "failed run", many: "failed runs" }` (`CHAT_ERROR_WORDS`). */
  errorWords?: ChatThreadProps["errorWords"];
  /** Message ids never hidden with the errors (a link's target): `ChatThreadProps.keepVisible`. */
  keepVisible?: ChatThreadProps["keepVisible"];
  /** Message ids not seen yet, counted in the errors line when hidden: `ChatThreadProps.unreadIds`. */
  unreadIds?: ChatThreadProps["unreadIds"];
  /** The hidden unread messages' marker in the errors line: `ChatThreadProps.renderUnreadMarker`. */
  renderUnreadMarker?: ChatThreadProps["renderUnreadMarker"];
  /**
   * THE identity of the conversation shown (e.g. the session id; an automation's id); without it
   * `mentionSessionKey`, else `attachmentScope`, is the identity (and those two, with
   * `avatarConversation.sessionKey`, default to it). A message that could not be sent is shown and
   * retried only in the conversation it was written in. When the identity changes, the errors are
   * hidden again (unless the host controls `showErrors`); nothing is remounted (a half-typed answer
   * in the question panel stays). With none of the three, a new conversation is recognised when
   * `messages` is replaced by a non-empty list with nothing in common with the previous non-empty
   * one (by ids; without ids, by the first message): an empty thread getting its first message, or
   * a reload through an empty list, is the same conversation.
   */
  conversationKey?: string;
  /** The words of a message that could not be sent (`CHAT_UNSENT_WORDS`). */
  unsentWords?: Partial<ChatUnsentWords>;
  /**
   * The messages that could not be sent, as the host last received them from `onUnsentChange`: read
   * once, when the chat mounts, so a "Not sent" message survives a remount (a host that mounts one
   * chat per conversation). Each shows only under its own conversation identity.
   */
  initialUnsent?: readonly ChatUnsentCopy[];
  /**
   * Told, for one conversation identity at a time, its messages that could not be sent whenever they
   * change: `(list, conversation)`. One is added on a failed send, its reason changes on a failed
   * Retry, and it leaves the list when a Retry goes (even after the chat unmounted), when the person
   * deletes it, or when Edit puts it back in the box. A host keeps a list for all identities,
   * replacing that identity's part (`kept = [...kept.filter((c) => c.conversation !== conversation),
   * ...list]`), passes it back as `initialUnsent`, and lets go of what it holds for a message that left
   * it (a request id kept for a Retry). Chats of different identities can share one list. Drop the
   * list when the person signs out or another account signs in.
   */
  onUnsentChange?: (list: ChatUnsentCopy[], conversation: string) => void;
  /** Authenticated app-origin artifact reads, never model-provided URLs. */
  artifactFetch?: AfGatewayFetch;
  attachmentScope?: string;
  attachmentRun?: { runId: string; output: unknown };
  /** Fully controlled composer value. It is intentionally retained on failed sends. */
  draft: string;
  onDraftChange: (draft: string) => void;
  /**
   * Submit a chat message. A rejection is a message that could not be sent: the person's bubble
   * stays in the thread marked "Not sent" with the error's message as the reason, and Retry (this
   * same callback again, same words and mentions, once per press), Edit (the words back in the
   * message box) and Delete; the message box is emptied when it still holds those words. A send that
   * is still waiting is not a failure (keep the promise pending); a rejection with an `AbortError`
   * (a send the person cancelled) is not one either and keeps the draft. `signal` is aborted when the user presses Stop during this send
   * (or the chat unmounts): a request/response host ties its fetch to it.
   * `mentions`: the names picked with `@` (`mentionCandidates`) that are in
   * `draft` (each chip written there as "@Name"), in text order: `index` = the
   * gateway's `mention_index` (0, 1, …), `start` = where its "@Name" sits in
   * `draft`; empty without a pick (and while `mentionsUnavailable`). The chips of this send clear once it resolves and
   * stay when it fails, like the draft; chips picked while it is in flight
   * always stay. A send whose mentions stopped partway names the chips to keep
   * as `unsentMentions` on what it resolves or rejects with
   * (`mentionsStoppedError`): only those stay, for the resend.
   */
  onSend: (
    draft: string,
    ctx: { signal: AbortSignal; mentions: ChatMentionSent[] },
  ) => void | Promise<unknown>;
  /**
   * `@` mentions in the composer: the names to offer for the query typed after
   * `@` (the host decides the source, e.g. `GET /entities`). Absent: no list,
   * no chips. See `ChatComposer`.
   */
  mentionCandidates?: (query: string) => Promise<ChatMentionCandidate[]>;
  /** The sentence under a chip on the first pick of its name in this conversation. */
  mentionNotice?: (candidate: ChatMentionCandidate) => string | null | undefined;
  /** The conversation "the first pick" counts in (e.g. the session id). */
  mentionSessionKey?: string;
  /** The host's sentence when mentions cannot be used (e.g. "This gateway does not offer
   * mentions yet"): `@` shows it instead of names. See `ChatComposer`. */
  mentionsUnavailable?: string | null;
  /** A sentence about the last mentions sent (e.g. "Castor is in another conversation."). */
  mentionStatus?: string | null;
  busy?: boolean;
  /**
   * The assistant is working on a reply (the host's run state, e.g. `workflowProgress(...).tone
   * === "working"`): three rising dots (`WorkingDots`) sit at the transcript's tail, where the
   * reply will appear. Not shown while an interaction waits on the person, nor in the Avatar view.
   */
  working?: boolean;
  /** Accessible name of the working dots. Default "Working". */
  workingLabel?: string;
  /** Keep the composer active while busy, for hosts that queue/steer messages. */
  sendWhileBusy?: boolean;
  sendLabel?: string;
  /** Optional host-specific explanation while the composer is busy. */
  busyLabel?: string;
  /**
   * Cancels current host work. Only rendered while busy. Stop first aborts
   * the in-flight send's signal (the one `onSend` received), then calls this
   * with that signal; when no send is in flight here (a ledger host whose run
   * outlives `onSend`) the signal is a fresh one, aborted at the same moment.
   */
  onCancel?: (signal: AbortSignal) => void | Promise<unknown>;
  /**
   * Ledger-derived Stop state (`WorkflowSessionSnapshot.stop`). While busy the
   * Stop button reads "Stopping…" for `stopping`. Once the host is no longer
   * busy the composer is back to idle (Send, the host's trailing actions,
   * nothing else): the outcome ("Stopped", or the gateway's forced-stop text)
   * belongs to the host's run status (`workflowProgress`), never the composer.
   */
  stopState?: {
    phase: "stopping" | "stopped" | "forced";
    label: string;
  } | null;
  /** Read-only/observer mode. It disables all actions without hiding context. */
  disabled?: boolean;
  blockedNotice?: React.ReactNode;
  emptyState?: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  composerExtras?: React.ReactNode;
  /** Host controls beside Send (e.g. voice); left-side controls stay in composerExtras. */
  composerTrailingActions?: React.ReactNode;
  /** Rounded multiline by default; `legacy` opts into the former layout. */
  composerVariant?: import("./chat_composer.js").ChatComposerVariant;
  /** Optional host-owned attachment picker/action. */
  onAttach?: () => void | Promise<unknown>;
  /**
   * Receives files dropped on the chat (transcript or composer) or pasted into
   * the message field. Setting it turns on the drop zone and paste-to-attach;
   * size policy, upload and chips stay with the host. Folders are refused
   * here with a visible message and never reach the host.
   */
  onFiles?: (files: File[]) => void | Promise<unknown>;
  /** Host-rendered attachment chips, shown inside the composer above the
   * message field. Escape hatch: prefer `attachmentItems`. */
  attachments?: React.ReactNode;
  /**
   * Typed attachment chips (`useAttachmentUploads().items`). While one is
   * queued/uploading/refused/failed, Send refuses with the reason in words
   * (a visible chip is never left behind silently by a send).
   */
  attachmentItems?: ComposerAttachment[];
  /** Required with `attachmentItems`: a refused/failed chip blocks Send until it is removed. */
  onRemoveAttachment?: (id: string) => void;
  onRetryAttachment?: (id: string) => void;
  /** Steer/queue while busy: the send button becomes "Steer"/"Queue". */
  steer?: ChatSteer;
  /** Standard transcript actions in the header row; each only when injected. */
  toolbar?: ChatToolbar;
  /** A pending workflow wait rendered after the transcript. */
  interaction?: WorkflowInteraction | null;
  /** Optional host sanitizer/renderer for every transcript message. */
  renderMarkdown?: (markdown: string) => React.ReactElement;
  placeholder?: string;
  className?: string;
  messageProps?: Omit<ChatMessageCardProps, "message">;
  /**
   * The host's "Stream replies" choice. The widget does not start runs: the
   * host maps it into the start-run input with `streamRepliesRuntime(mode)`
   * — `"on"` → `_runtime.stream: true`, `"off"` → `_runtime.stream: false`,
   * `"gateway_default"` (or omitted) → `_runtime.stream` left unset so the
   * gateway's `agents.streaming_default` decides. Live replies arrive through
   * the transport's `onDelta`; messages carrying `live` render as a streaming
   * bubble whatever this value is. Exposed on the root as `data-stream-replies`.
   */
  streamReplies?: StreamRepliesMode;
};

/** The reason in words, whatever was thrown (never "[object Object]"). */
const messageFor = sendFailureReason;

/**
 * Controlled chat presentation for workflow hosts. Optional artifactFetch supplies
 * authenticated attachment reads; run execution, persistence and approvals stay
 * with the embedding host and controller.
 */
export function WorkflowChat(props: WorkflowChatProps): React.ReactElement {
  useAfTooltips();
  // ONE identity: `conversationKey`, else `mentionSessionKey`, else `attachmentScope`; the others default to it.
  const keyed = props.conversationKey ?? props.mentionSessionKey ?? props.attachmentScope;
  const attachmentScope = props.attachmentScope ?? props.conversationKey;
  const mentionSessionKey = props.mentionSessionKey ?? props.conversationKey;
  // With no key at all: a new conversation is a non-empty `messages` with nothing in common with
  // the previous non-empty one (by ids; without ids, by its first message). Never empty → non-empty.
  const epochRef = useRef<{ marks: Set<string>; epoch: number }>({ marks: new Set(), epoch: 0 });
  if (keyed === undefined) {
    const list = Array.isArray(props.messages) ? props.messages : [];
    const ids = list.map((m) => String(m.id ?? "")).filter(Boolean);
    const marks = new Set(ids.length ? ids : list.length ? [`first:${list[0].role}:${String(list[0].content ?? "")}`] : []);
    const before = epochRef.current.marks;
    if (marks.size) {
      let shared = false;
      for (const m of marks) if (before.has(m)) { shared = true; break; }
      if (!shared && before.size) epochRef.current.epoch += 1;
      epochRef.current.marks = marks;
    }
  }
  const conversation = keyed !== undefined ? `key:${keyed}` : `epoch:${epochRef.current.epoch}`;
  // The errors line's choice, per conversation (a host may control it with `showErrors`).
  const [ownShowErrors, setOwnShowErrors] = useState<{ conversation: string; show: boolean }>({ conversation, show: false });
  const showErrors = typeof props.showErrors === "boolean" ? props.showErrors : ownShowErrors.conversation === conversation && ownShowErrors.show;
  const artifactFetch = useMemo(
    () =>
      props.artifactFetch
        ? boundedArtifactFetch(props.artifactFetch)
        : undefined,
    [props.artifactFetch, attachmentScope],
  );
  const transcript = useMessageArtifacts(
    props.messages,
    artifactFetch,
    attachmentScope || "",
    props.attachmentRun,
  );
  const [sendPending, setSendPending] = useState(false);
  const [cancelPending, setCancelPending] = useState(false);
  const [attachPending, setAttachPending] = useState(false);
  const [error, setError] = useState<{
    // send: only in the Avatar view (no thread to keep the message in). blocked: nothing was sent
    // (an attachment is not attached yet; the box untouched). partial: the message went, its
    // mentions did not all go.
    action: "send" | "cancel" | "attach" | "blocked" | "toolbar" | "partial";
    message: string;
    /** "partial": Try again only when there is something left to resend (its unsent mentions). */
    retry?: boolean;
  } | null>(null);
  // Messages that could not be sent, every conversation's (each shows and retries only in its own).
  const [unsent, setUnsent] = useState<UnsentSend[]>(() => (Array.isArray(props.initialUnsent) ? props.initialUnsent.map(unsentFromCopy) : []));
  // The host is told the list whenever what it would keep changes (never for a mere "sending").
  // Per conversation identity: only an identity whose copies changed is told, with its copies alone,
  // so two chats sharing one host list never undo each other.
  const reportedRef = useRef<Map<string, string> | null>(null);
  const onUnsentChangeRef = useRef(props.onUnsentChange);
  onUnsentChangeRef.current = props.onUnsentChange;
  const reportUnsent = (list: readonly UnsentSend[]) => {
    const by = new Map<string, ChatUnsentCopy[]>();
    for (const e of list) {
      const c = unsentCopy(e);
      if (c) by.set(c.conversation, [...(by.get(c.conversation) || []), c]);
    }
    const first = reportedRef.current === null;
    const before = reportedRef.current ?? new Map<string, string>();
    const next = new Map<string, string>();
    for (const [k, v] of by) next.set(k, JSON.stringify(v));
    reportedRef.current = next;
    if (first) return;
    for (const k of new Set([...before.keys(), ...next.keys()])) {
      if (before.get(k) !== next.get(k)) onUnsentChangeRef.current?.(by.get(k) ?? [], k);
    }
  };
  useEffect(() => reportUnsent(unsent), [unsent]);
  const unsentRef = useRef(unsent);
  unsentRef.current = unsent;
  const stepUnsent = (step: UnsentStep) => setUnsent((list) => unsentStep(list, step));
  // What a settling send compares with: the latest draft, conversation and messages.
  const latest = useRef({ draft: props.draft, conversation, messages: props.messages });
  latest.current = { draft: props.draft, conversation, messages: props.messages };
  const unsentSeq = useRef(0);
  const [steerMode, setSteerMode] = useState<ChatSteerMode>(
    () => props.steer?.modes?.[0] || "guide",
  );
  const [steerStatus, setSteerStatus] = useState<{
    mode: ChatSteerMode;
    seq?: number;
    duplicate: boolean;
  } | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const [mentions, setMentions] = useState<ChatMention[]>([]);
  const mentionsOn = typeof props.mentionCandidates === "function";
  // While mentions are unavailable (an older gateway) the chips already picked are not sent.
  // The chips in `draft` (each "@Name" at its `start`), in text order: `index` 0, 1, … and `start`.
  const sentMentions = (draft: string) => (mentionsOn && !String(props.mentionsUnavailable || "").trim() ? mentionSendPayload(draft, mentions).mentions : []);
  // The chips a send held, and what they become once it settles: its own chips go, except the
  // `unsentMentions` it names (a partial stop); chips picked meanwhile stay (`mentionsAfterSend`).
  const settleMentions = (held: readonly ChatMention[], settled: unknown, failed: boolean) => {
    const keep = unsentMentionsOf(settled);
    if (failed && keep === null) return;
    setMentions((now) => mentionsAfterSend(now, held, keep ?? []));
  };
  const sendAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  const sendInFlightRef = useRef(false);
  // The send in flight, for a host send that waits behind it.
  const inFlightRef = useRef<Promise<void> | null>(null);
  const cancelInFlightRef = useRef(false);
  const attachInFlightRef = useRef(false);
  const sendSequenceRef = useRef(0);
  const cancelSequenceRef = useRef(0);
  const attachSequenceRef = useRef(0);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      sendSequenceRef.current += 1;
      cancelSequenceRef.current += 1;
      attachSequenceRef.current += 1;
      sendInFlightRef.current = false;
      cancelInFlightRef.current = false;
      attachInFlightRef.current = false;
      sendAbortRef.current?.abort();
      sendAbortRef.current = null;
    };
  }, []);
  const blocked = Boolean(props.blockedNotice);
  const disabled = Boolean(props.disabled) || blocked;
  const sending = Boolean(props.busy) || sendPending;
  const composerBusy =
    sendPending || (Boolean(props.busy) && !props.sendWhileBusy);
  const stopState = props.stopState || null;
  const stopping = stopState?.phase === "stopping";
  const steer =
    props.steer && typeof props.steer.onSteer === "function"
      ? props.steer
      : null;
  const steerModes: ChatSteerMode[] = steer
    ? steer.modes?.length
      ? steer.modes
      : ["guide"]
    : [];
  const activeSteerMode: ChatSteerMode = steerModes.includes(steerMode)
    ? steerMode
    : steerModes[0] || "guide";
  const steering = Boolean(steer) && Boolean(props.busy);
  const composerBusyNow = steering ? sendPending : composerBusy;
  const hasDraftText = Boolean(String(props.draft || "").trim());
  // One primary button: Send, or Stop while a run is active and nothing can be sent.
  const stopActive = Boolean(sending && props.onCancel) && (!hasDraftText || composerBusyNow);
  const attachmentItems = Array.isArray(props.attachmentItems)
    ? props.attachmentItems
    : [];
  // A "Queued (seq N)" note belongs to the run it was sent to: a new turn
  // (busy flips) clears it.
  useEffect(() => {
    setSteerStatus(null);
  }, [Boolean(props.busy)]);

  // ---- Drag-and-drop / paste to attach ---------------------------------
  const acceptsFiles = typeof props.onFiles === "function";
  const sectionRef = useRef<HTMLElement>(null);
  const [drag, setDrag] = useState<{
    count: number | null;
    over: boolean;
  } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const onFilesRef = useRef(props.onFiles);
  onFilesRef.current = props.onFiles;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const deliverFiles = async (files: File[], folders: string[]) => {
    const handler = onFilesRef.current;
    if (!handler) return;
    if (disabledRef.current) {
      setError({
        action: "attach",
        message: "attachments are unavailable right now.",
      });
      return;
    }
    if (folders.length)
      setError({ action: "attach", message: folderRefusal(folders) });
    else if (!files.length) {
      setError({ action: "attach", message: "the drop contained no files." });
      return;
    } else setError(null);
    if (!files.length) return;
    setAnnouncement(
      `Attaching ${files.length} ${files.length === 1 ? "file" : "files"}…`,
    );
    try {
      await handler(files);
    } catch (reason) {
      if (mountedRef.current)
        setError({ action: "attach", message: messageFor(reason) });
    }
  };
  const deliverRef = useRef(deliverFiles);
  deliverRef.current = deliverFiles;

  useEffect(() => {
    if (!acceptsFiles || typeof window === "undefined") return;
    const presence = new DragPresence();
    let watchdog = 0;
    const inside = (target: EventTarget | null) =>
      Boolean(
        sectionRef.current &&
          target instanceof Node &&
          sectionRef.current.contains(target),
      );
    const hide = () => {
      presence.reset();
      if (watchdog) window.clearInterval(watchdog);
      watchdog = 0;
      setDrag(null);
    };
    const arm = () => {
      if (watchdog) return;
      watchdog = window.setInterval(() => {
        if (!presence.active(Date.now())) hide();
      }, 250);
    };
    const onEnter = (event: DragEvent) => {
      if (!dragCarriesFiles(event.dataTransfer?.types)) return;
      presence.enter(Date.now());
      const over = inside(event.target);
      const count = draggedFileCount(event.dataTransfer);
      setDrag((previous) =>
        previous &&
        previous.over === over &&
        previous.count === (count ?? previous.count)
          ? previous
          : { count: count ?? previous?.count ?? null, over },
      );
      arm();
    };
    const onOver = (event: DragEvent) => {
      if (!dragCarriesFiles(event.dataTransfer?.types)) return;
      // Claiming the drag everywhere stops the browser from navigating away
      // to the dropped file when it lands outside the chat.
      event.preventDefault();
      presence.over(Date.now());
      const over = inside(event.target);
      if (event.dataTransfer)
        event.dataTransfer.dropEffect =
          over && !disabledRef.current ? "copy" : "none";
      setDrag((previous) =>
        previous && previous.over === over
          ? previous
          : {
              count: previous?.count ?? draggedFileCount(event.dataTransfer),
              over,
            },
      );
      arm();
    };
    const onLeave = (event: DragEvent) => {
      if (!dragCarriesFiles(event.dataTransfer?.types)) return;
      if (!presence.leave(Date.now())) hide();
    };
    const onDrop = (event: DragEvent) => {
      if (!dragCarriesFiles(event.dataTransfer?.types)) return;
      const over = inside(event.target);
      const handledElsewhere = event.defaultPrevented && !over;
      event.preventDefault();
      hide();
      if (handledElsewhere) return;
      if (!over) {
        setError({
          action: "attach",
          message: "drop files on the conversation to attach them.",
        });
        return;
      }
      const { files, folders } = droppedFiles(event.dataTransfer);
      void deliverRef.current(files, folders);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && presence.depth > 0) hide();
    };
    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragover", onOver);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("drop", onDrop);
    window.addEventListener("dragend", hide);
    window.addEventListener("blur", hide);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("dragend", hide);
      window.removeEventListener("blur", hide);
      window.removeEventListener("keydown", onKey);
      if (watchdog) window.clearInterval(watchdog);
    };
  }, [acceptsFiles]);

  const onPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!acceptsFiles || disabled) return;
    const files = pastedFiles(event.clipboardData);
    if (!files.length) return; // plain text paste proceeds untouched
    event.preventDefault();
    void deliverFiles(files, []);
  };

  const dropZone = drag ? (
    <div
      className={[
        "pc-workflow-chat__dropzone",
        drag.over ? "is-over" : "",
        disabled ? "is-disabled" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
    >
      <span className="pc-workflow-chat__dropzone-icon">
        <Icon name="paperclip" size={18} />
      </span>
      <span className="pc-workflow-chat__dropzone-text">
        <strong>
          {disabled
            ? "Attachments are unavailable right now"
            : dropZoneLabel(drag.count)}
        </strong>
        {disabled ? null : (
          <span>
            {drag.over
              ? "Release to upload to this conversation"
              : "Drop anywhere on the conversation"}
          </span>
        )}
      </span>
    </div>
  ) : null;
  const liveMessage = drag
    ? disabled
      ? "Attachments are unavailable right now"
      : dropZoneLabel(drag.count)
    : announcement;

  /**
   * One send, from the message box or a Retry of a message that could not be sent (`retry`). Steers
   * while a run is busy with `steer`, else `onSend`. A failure keeps the message in the thread
   * (`UnsentSend`), except in the Avatar view (no thread: the banner, the draft kept) and when the
   * message went after all (its mentions stopped partway, or it is already in the thread: the banner
   * says so, nothing to resend). A send the person stopped is never a failure.
   */
  const deliver = async (text: string, held: readonly ChatMention[], retry: UnsentSend | null, given?: { mentions?: ChatMentionSent[] }): Promise<ChatSendOutcome> => {
    const avatar = Boolean(props.avatarConversation);
    const asked = conversation;
    if (retry && retry.conversation !== asked) return "held";
    // A send refused before it is attempted (an attachment not attached yet): nothing went, the
    // box keeps (or, for the host's own send, gets) the words; the composer's notice says why.
    const block = attachmentItems.length ? unattachedSendBlock(attachmentItems) : null;
    if (block && !retry) {
      if (given) toBox(text);
      setError({ action: "blocked", message: block, retry: false });
      return "held";
    }
    const route: UnsentSend["route"] = retry ? retry.route : steering ? { kind: "steer", mode: activeSteerMode } : { kind: "send" };
    const sentPayload = retry ? retry.mentions : given ? given.mentions ?? [] : sentMentions(text);
    const list = Array.isArray(props.messages) ? props.messages : [];
    const entry: UnsentSend = retry ?? {
      // Unique across mounts (copies a host keeps come back with their ids).
      id: `unsent:${Date.now().toString(36)}:${++unsentSeq.current}`,
      conversation: asked,
      text,
      chips: mentionsInText(text, held),
      mentions: sentPayload,
      route,
      reason: "",
      sending: false,
      after: list.length ? String(list[list.length - 1].id ?? "") || null : null,
    };
    const here = () => latest.current.conversation === asked;
    const failed = (reason: string) => {
      if (avatar) {
        // No thread to keep it in: a host's words go in the box (still this conversation), so the
        // banner's "Try again" resends them.
        if (given && here()) toBox(text);
        return void setError({ action: "send", message: reason });
      }
      stepUnsent({ type: "failed", entry: { ...entry, reason } });
      // The words in the box that this message carried are in the thread now (only if still there:
      // the box holds the message, or its start for a host's send that added to it).
      const box = String(latest.current.draft || "").trim();
      if (!retry && latest.current.conversation === asked && box && (box === text.trim() || (given && text.trim().startsWith(box)))) {
        props.onDraftChange("");
        if (entry.chips.length) setMentions((now) => mentionsAfterSend(now, entry.chips, []));
      }
    };
    if (block) return (failed(block), "failed");
    // Guidance written for a run that has ended is not turned into a new message behind the person's back.
    if (route.kind === "steer" && !steer) return (failed("The run this message was written for has ended. Edit it to send it as a new message."), "failed");
    let outcome: ChatSendOutcome = "sent";
    const sequence = ++sendSequenceRef.current;
    const abort = new AbortController();
    if (route.kind === "send") sendAbortRef.current = abort;
    let settle: () => void = () => undefined;
    inFlightRef.current = new Promise<void>((r) => (settle = r));
    sendInFlightRef.current = true;
    setError(null);
    setSteerStatus(null);
    setSendPending(true);
    if (retry) stepUnsent({ type: "retrying", id: retry.id });
    const current = () => mountedRef.current && sendSequenceRef.current === sequence;
    try {
      let result: unknown;
      if (route.kind === "steer" && steer) {
        const answer = await steer.onSteer(text, route.mode, { mentions: sentPayload });
        // A 200 with accepted:false is a REFUSAL, not a queue: saying "Queued" over it would lie
        // (SteerComposer's rule).
        if (!answer?.accepted && !answer?.duplicate) throw new Error("The gateway did not accept this message.");
        if (current()) setSteerStatus({ mode: route.mode, ...(typeof answer.seq === "number" ? { seq: answer.seq } : {}), duplicate: Boolean(answer.duplicate) });
        // A steer whose mentions stopped partway keeps the words with its unsent chips (the resend).
        if (current() && !retry && !unsentMentionsOf(answer)?.length) props.onDraftChange("");
        result = answer;
      } else {
        result = await props.onSend(text, { signal: abort.signal, mentions: sentPayload });
      }
      if (retry) {
        stepUnsent({ type: "sent", id: retry.id });
        // Gone while it was sending: the host still hears it went (no state to update any more).
        if (!mountedRef.current) reportUnsent(unsentRef.current.filter((e) => e.id !== retry.id));
        // The message went, some of its mentions did not: their chips and the words back in the
        // box for the resend, and the notice says so (never dropped silently).
        const keep = unsentMentionsOf(result);
        if (keep?.length && current()) {
          const names = new Set(keep.map((m) => `${m.kind}:${m.id}`));
          restore(retry.text, retry.chips.filter((c) => names.has(`${c.kind}:${c.id}`)));
          setError({ action: "partial", message: "Not everyone you named got it. Their names are back in the message box.", retry: true });
        }
      } else if (current()) settleMentions(held, result, false);
    } catch (reason) {
      if (abort.signal.aborted || isStoppedSend(reason)) {
        outcome = "stopped";
        if (retry) stepUnsent({ type: "stopped", id: retry.id });
        else if (current()) settleMentions(held, reason, true);
        // A host's own send the person stopped: its words go in the box, never lost; but only in the
        // conversation it was asked in ("moved" otherwise: the host keeps the words).
        if (given && current()) {
          if (here()) toBox(text);
          else outcome = "moved";
        }
      } else if (unsentMentionsOf(reason) !== null) {
        outcome = "partial";
        // The host says the message went and only some of its mentions did not (the one explicit signal).
        if (retry) {
          stepUnsent({ type: "drop", id: retry.id });
          const keep = unsentMentionsOf(reason) ?? [];
          const names = new Set(keep.map((m) => `${m.kind}:${m.id}`));
          if (current() && keep.length) restore(retry.text, retry.chips.filter((c) => names.has(`${c.kind}:${c.id}`)));
        }
        if (current()) {
          setError({ action: "partial", message: messageFor(reason), retry: Boolean(unsentMentionsOf(reason)?.length) });
          if (!retry) settleMentions(held, reason, true);
        }
      } else {
        // Failed, whether or not the chat is still there (a send pending at unmount never reads "sent").
        outcome = "failed";
        if (mountedRef.current) failed(messageFor(reason));
      }
    } finally {
      if (sendAbortRef.current === abort) sendAbortRef.current = null;
      if (current()) {
        sendInFlightRef.current = false;
        setSendPending(false);
      }
      settle();
    }
    return outcome;
  };

  // The host's own send (push-to-talk, dictation with auto-send) through the chat: the same rules
  // as the composer's Send. When the chat cannot send now (another send in flight, a busy run
  // without steering or `sendWhileBusy`, a disabled chat) the words go in the box: "held".
  const toBox = (text: string) => {
    const box = String(latest.current.draft || "").trim();
    if (box === text.trim()) return;
    if (box && text.trim().startsWith(box)) props.onDraftChange(text);
    else restore(text, []);
  };
  // The same words asked again while they are being sent: the same send (one message, never two).
  const hostPending = useRef(new Map<string, Promise<ChatSendOutcome>>());
  const hostAttempt = async (text: string, opts?: { mentions?: ChatMentionSent[] }): Promise<ChatSendOutcome> => {
    // Behind a send already in flight (the composer's): wait for it, then decide, so the words never
    // join a box the host is about to clear.
    while (sendInFlightRef.current && inFlightRef.current) await inFlightRef.current.catch(() => undefined);
    const c = hostCtx.current;
    if (!mountedRef.current) return "stopped";
    if (c.disabled || c.cannotSend) {
      c.toBox(text);
      return "held";
    }
    // The same rule as the composer: no mentions while mentions are unavailable.
    return c.deliver(text, [], null, { mentions: c.mentionsUsable ? opts?.mentions ?? [] : [] });
  };
  const hostSend: WorkflowChatSend = (text, opts) => {
    const key = String(text || "").trim();
    if (!key) return Promise.resolve("held");
    const pending = hostPending.current.get(key);
    if (pending) return pending;
    const run = hostAttempt(text, opts).finally(() => hostPending.current.delete(key));
    hostPending.current.set(key, run);
    return run;
  };
  // What a host send reads when it runs (it may wait behind another send): the latest render's.
  const hostCtx = useRef({ disabled, cannotSend: false, mentionsUsable: false, toBox, deliver });
  hostCtx.current = { disabled, cannotSend: !steering && !props.sendWhileBusy && Boolean(props.busy), mentionsUsable: mentionsOn && !String(props.mentionsUnavailable || "").trim(), toBox, deliver };
  if (props.sendRef) props.sendRef.current = hostSend;
  const sendRefProp = props.sendRef;
  useEffect(() => () => {
    if (sendRefProp && sendRefProp.current) sendRefProp.current = null;
  }, [sendRefProp]);

  const submit = async () => {
    const draft = String(props.draft || "");
    if (disabled || sendInFlightRef.current || !draft.trim()) return;
    if (!steering && !props.sendWhileBusy && props.busy) return;
    void (await deliver(draft, mentionsOn ? mentions : [], null));
  };

  // The words (and chips) back in the message box, after what is there; focus follows.
  const composerField = () => sectionRef.current?.querySelector<HTMLTextAreaElement>(".pc-workflow-chat__composer textarea") ?? null;
  const restore = (text: string, chips: readonly ChatMention[]) => {
    const now = String(latest.current.draft || "");
    const before = now.trim() ? `${now.replace(/\s+$/, "")}\n` : "";
    const next = before + text;
    props.onDraftChange(next);
    if (mentionsOn && chips.length) setMentions((list) => mentionsWithInserted(next, list, before.length, chips));
  };
  const focusComposer = () => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => composerField()?.focus(), 0);
  };
  // A message that could not be sent: Retry (the same words and mentions, once, by its own route),
  // Edit (back in the box, focus there), Delete (focus to the message box).
  const entryOf = (m: ChatMessage) => unsentRef.current.find((e) => e.id === m.id && e.conversation === conversation);
  const retryUnsent = (m: ChatMessage) => {
    const entry = entryOf(m);
    if (!entry || entry.sending || disabled || sendInFlightRef.current) return;
    // The same gating as the composer's Send: a new message only when the chat takes one now (never
    // `onSend` during a busy run unless `sendWhileBusy`); guidance only while the run can be steered.
    if (entry.route.kind === "send" && props.busy && !props.sendWhileBusy) return;
    void deliver(entry.text, [], entry);
  };
  const editUnsent = (m: ChatMessage) => {
    const entry = entryOf(m);
    if (!entry || entry.sending) return;
    restore(entry.text, entry.chips);
    stepUnsent({ type: "drop", id: entry.id });
    focusComposer();
  };
  const discardUnsent = (m: ChatMessage) => {
    const entry = entryOf(m);
    if (!entry || entry.sending) return;
    stepUnsent({ type: "drop", id: entry.id });
    focusComposer();
  };
  const unsentActions = useRef({ retry: retryUnsent, edit: editUnsent, discard: discardUnsent });
  unsentActions.current = { retry: retryUnsent, edit: editUnsent, discard: discardUnsent };
  // The message that went after all (a user message with its words AFTER its place) leaves no copy.
  useEffect(() => {
    const list = Array.isArray(props.messages) ? props.messages : [];
    setUnsent((all) => {
      const next = all.filter((e) => e.conversation !== conversation || e.sending || !unsentArrived(list, e));
      return next.length === all.length ? all : next;
    });
  }, [props.messages, conversation]);
  // Without a key, a conversation left is a conversation gone: its copies go with it.
  const lastConversation = useRef(conversation);
  useEffect(() => {
    const before = lastConversation.current;
    lastConversation.current = conversation;
    if (before !== conversation && before.startsWith("epoch:")) stepUnsent({ type: "drop_conversation", conversation: before });
  }, [conversation]);
  // Retry is disabled exactly when its handler would refuse, with the reason in words.
  const unsentBlocked = (m: ChatMessage): string | false => {
    const entry = unsent.find((e) => e.id === m.id && e.conversation === conversation);
    // From the actual cause, in the host's words when it gives them (`blockedNotice`, `busyLabel`):
    // a conversation still being read holds, it does not refuse.
    const own = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");
    if (blocked) return own(props.blockedNotice) || "Sending is unavailable right now.";
    if (disabled) return "Sending is unavailable right now.";
    if (sendPending) return "Another message is being sent.";
    if (!entry) return false;
    if (entry.route.kind === "send" && props.busy && !props.sendWhileBusy) return own(props.busyLabel) || "Wait for the current run to finish to send this again.";
    return false;
  };
  const threadMessages = useMemo(() => {
    const here = unsent.filter((e) => e.conversation === conversation);
    return withUnsentMessages<ChatMessage>(transcript.messages, here, (e) => ({
      id: e.id,
      role: "user",
      content: e.text,
      ...(e.mentions.length ? { mentions: e.mentions } : {}),
      unsent: { reason: e.reason, ...(e.sending ? { sending: true } : {}) },
    }));
  }, [transcript.messages, unsent, conversation]);

  const cancel = async () => {
    if (disabled || cancelInFlightRef.current || !props.onCancel) return;
    const sequence = ++cancelSequenceRef.current;
    cancelInFlightRef.current = true;
    setError(null);
    setCancelPending(true);
    const inFlight = sendAbortRef.current;
    const signalOwner = inFlight || new AbortController();
    signalOwner.abort(new DOMException("Stopped by the user", "AbortError"));
    try {
      await props.onCancel(signalOwner.signal);
    } catch (reason) {
      if (mountedRef.current && cancelSequenceRef.current === sequence)
        setError({ action: "cancel", message: messageFor(reason) });
    } finally {
      if (mountedRef.current && cancelSequenceRef.current === sequence) {
        cancelInFlightRef.current = false;
        setCancelPending(false);
      }
    }
  };

  const attach = async () => {
    if (disabled || attachInFlightRef.current || !props.onAttach) return;
    const sequence = ++attachSequenceRef.current;
    attachInFlightRef.current = true;
    setError(null);
    setAttachPending(true);
    try {
      await props.onAttach();
    } catch (reason) {
      if (mountedRef.current && attachSequenceRef.current === sequence)
        setError({ action: "attach", message: messageFor(reason) });
    } finally {
      if (mountedRef.current && attachSequenceRef.current === sequence) {
        attachInFlightRef.current = false;
        setAttachPending(false);
      }
    }
  };

  const retry = () => {
    if (!error) return;
    if (error.action === "send" || error.action === "partial") void submit();
    if (error.action === "cancel") void cancel();
    if (error.action === "attach") void attach();
  };

  const toolbar = props.toolbar || null;
  const transcriptMarkdown = (heading?: string) =>
    chatToMarkdown(
      (Array.isArray(props.messages) ? props.messages : []).filter(
        (m) => !m.toolActivity && !m.live && String(m.content || "").trim(),
      ),
      heading ? { heading } : undefined,
    );
  const runToolbar = async (action: () => void | Promise<unknown>) => {
    if (disabled) return;
    setError(null);
    try {
      await action();
    } catch (reason) {
      if (mountedRef.current)
        setError({ action: "toolbar", message: messageFor(reason) });
    }
  };
  const copyTranscript = async () => {
    const ok = await copyText(transcriptMarkdown());
    if (!mountedRef.current) return;
    setCopyState(ok ? "copied" : "failed");
    if (typeof window !== "undefined")
      window.setTimeout(() => mountedRef.current && setCopyState("idle"), 1200);
  };
  const toolbarRow = toolbar ? (
    <div
      className="pc-workflow-chat__toolbar"
      role="toolbar"
      aria-label="Conversation actions"
    >
      {toolbar.onNewSession ? (
        <button
          type="button"
          className="pc-workflow-chat__icon-button"
          data-toolbar="new"
          disabled={disabled}
          onClick={() => void runToolbar(toolbar.onNewSession!)}
        >
          <Icon name="plus" size={14} />
          <span>New chat</span>
        </button>
      ) : null}
      {toolbar.onClear ? (
        <button
          type="button"
          className="pc-workflow-chat__icon-button"
          data-toolbar="clear"
          disabled={disabled}
          onClick={() => void runToolbar(toolbar.onClear!)}
        >
          <Icon name="trash" size={14} />
          <span>Clear</span>
        </button>
      ) : null}
      {toolbar.copyTranscript ? (
        <button
          type="button"
          className="pc-workflow-chat__icon-button"
          data-toolbar="copy"
          onClick={() => void copyTranscript()}
        >
          <Icon name={copyState === "copied" ? "check" : "copy"} size={14} />
          <span>
            {copyState === "copied"
              ? "Copied"
              : copyState === "failed"
                ? "Copy failed"
                : "Copy"}
          </span>
        </button>
      ) : null}
      {toolbar.exportTranscript ? (
        <button
          type="button"
          className="pc-workflow-chat__icon-button"
          data-toolbar="export"
          onClick={() => {
            const spec = toolbar.exportTranscript as {
              filename: string;
              heading?: string;
            };
            downloadTextFile({
              filename: spec.filename,
              text: transcriptMarkdown(spec.heading),
              mime: "text/markdown;charset=utf-8",
            });
          }}
        >
          <Icon name="download" size={14} />
          <span>Export</span>
        </button>
      ) : null}
    </div>
  ) : null;

  const steerLabel = props.avatarConversation ? "Send" : activeSteerMode === "queue" ? "Queue" : "Steer";
  const steerNote = steerStatus
    ? props.avatarConversation ? "Sent. Your message is available to the assistant."
    : steerStatus.mode === "queue"
      ? `Queued for the next turn${typeof steerStatus.seq === "number" ? ` (seq ${steerStatus.seq})` : ""}.`
      : `${steerStatus.duplicate ? "Already queued" : "Queued"}${typeof steerStatus.seq === "number" ? ` (seq ${steerStatus.seq})` : ""}. ${
          steer?.parked
            ? "The run is waiting: your guidance delivers at its next wake (steers do not wake runs)."
            : "Delivers at the run's next loop boundary."
        }`
    : "";

  return (
    <section
      ref={sectionRef}
      className={[
        "pc-workflow-chat",
        drag ? "pc-workflow-chat--dragging" : "",
        drag?.over ? "pc-workflow-chat--drag-over" : "",
        props.className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label="Workflow chat"
      data-stream-replies={props.streamReplies || "gateway_default"}
    >
      {props.header || toolbarRow ? (
        <header
          className={[
            "pc-workflow-chat__header",
            toolbarRow ? "pc-workflow-chat__header--toolbar" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {props.header ? (
            <div className="pc-workflow-chat__header-main">{props.header}</div>
          ) : null}
          {toolbarRow}
        </header>
      ) : null}
      <div className="pc-workflow-chat__transcript">
        <ArtifactFetchContext.Provider
          key={attachmentScope}
          value={artifactFetch}
        >
          {transcript.error && (
            <p role="status" className="pc-workflow-chat__error">
              {transcript.error}{" "}
              <button type="button" onClick={transcript.retry}>
                Retry attachment check
              </button>
            </p>
          )}
          {props.avatarConversation ? <AvatarConversation
            {...props.avatarConversation}
            sessionKey={props.avatarConversation.sessionKey ?? keyed ?? ""}
            messages={transcript.messages}
            messageProps={{ ...props.messageProps,
              ...(props.messageProps?.renderFooter ? { renderFooter: (m) => props.messageProps!.renderFooter!(props.messages.find((original) => original === m || (original.id && original.id === m.id)) || m) } : {}),
              ...(props.renderMarkdown ? { renderMarkdown: props.renderMarkdown } : {}) }}
            attended={Boolean(props.draft.trim())}
            interactionId={props.interaction ? `${props.interaction.kind}:${props.interaction.id}` : ""}
            interaction={<>
              {props.interaction ? <WorkflowInteractionPanel interaction={props.interaction} disabled={disabled} variant="conversation" onReviewTechnical={props.avatarConversation.onTechnicalView} /> : null}
              {blocked ? <div className="pc-workflow-chat__blocked" role="status">{props.blockedNotice}</div> : null}
            </>}
          /> : <ChatThread
            messages={threadMessages}
            empty={props.emptyState}
            autoScroll
            openAt={props.openAt}
            showErrors={showErrors}
            onShowErrorsChange={(next) => {
              setOwnShowErrors({ conversation, show: next });
              props.onShowErrorsChange?.(next);
            }}
            {...(props.errorWords ? { errorWords: props.errorWords } : {})}
            {...(props.keepVisible ? { keepVisible: props.keepVisible } : {})}
            {...(props.unreadIds ? { unreadIds: props.unreadIds } : {})}
            {...(props.renderUnreadMarker ? { renderUnreadMarker: props.renderUnreadMarker } : {})}
            {...(props.earlier ? { earlier: props.earlier } : {})}
            messageProps={{
              ...props.messageProps,
              onRetryUnsent: (m) => unsentActions.current.retry(m),
              onEditUnsent: (m) => unsentActions.current.edit(m),
              onDiscardUnsent: (m) => unsentActions.current.discard(m),
              unsentDisabled: unsentBlocked,
              ...(props.unsentWords ? { unsentWords: props.unsentWords } : {}),
              ...(props.messageProps?.renderFooter
                ? {
                    renderFooter: (m) =>
                      props.messageProps!.renderFooter!(
                        props.messages.find(
                          (original) =>
                            original === m ||
                            (original.id && original.id === m.id),
                        ) || m,
                      ),
                  }
                : {}),
              ...(props.renderMarkdown
                ? { renderMarkdown: props.renderMarkdown }
                : {}),
            }}
            after={
              <>
                {props.working && !props.interaction ? (
                  <div className="pc-chat-working">
                    <WorkingDots label={props.workingLabel || "Working"} />
                  </div>
                ) : null}
                {props.interaction ? (
                  <WorkflowInteractionPanel
                    interaction={props.interaction}
                    disabled={disabled}
                  />
                ) : null}
                {blocked ? (
                  <div className="pc-workflow-chat__blocked" role="status">
                    {props.blockedNotice}
                  </div>
                ) : null}
              </>
            }
            afterKey={`${props.interaction ? `${props.interaction.kind}:${props.interaction.id}` : ""}:${blocked ? "blocked" : ""}:${props.working && !props.interaction ? "working" : ""}`}
          />}
        </ArtifactFetchContext.Provider>
      </div>
      {error ? (
        <div className="pc-workflow-chat__error" role="alert">
          <span>
            {{
              send: "Could not send this message: ",
              blocked: "",
              attach: "Could not attach a file: ",
              toolbar: "Could not complete that action: ",
              cancel: "Could not stop the run: ",
              partial: "Your message was sent, but: ",
            }[error.action]}
            {error.message}
          </span>
          {error.action !== "toolbar" && error.retry !== false ? (
            <button type="button" onClick={retry} disabled={disabled}>
              Try again
            </button>
          ) : null}
        </div>
      ) : null}
      {props.composer === false ? null : <div className="pc-workflow-chat__composer">
        <ChatComposer
          variant={props.composerVariant}
          value={props.draft}
          onChange={(draft) => { if (props.avatarConversation) props.avatarConversation.onInterruptSpeech?.(); props.onDraftChange(draft); }}
          onSubmit={() => void submit()}
          {...(mentionsOn
            ? {
                mentionCandidates: props.mentionCandidates,
                mentions,
                onMentionsChange: setMentions,
                mentionNotice: props.mentionNotice,
                mentionSessionKey,
                mentionsUnavailable: props.mentionsUnavailable,
                mentionStatus: props.mentionStatus,
              }
            : {})}
          placeholder={props.placeholder || "Send a message"}
          ariaLabel="Message"
          disabled={disabled}
          busy={composerBusyNow}
          stop={props.onCancel && props.composerVariant !== "legacy" ? { active: stopActive, stopping: cancelPending || stopping, onStop: () => void cancel() } : undefined}
          sendLabel={steering ? steerLabel : props.sendLabel}
          busyLabel={
            steering
              ? props.avatarConversation ? "Sending…" : activeSteerMode === "queue"
                ? "Queueing…"
                : "Steering…"
              : props.busyLabel
          }
          rows={props.composerRows ?? 2}
          onAttach={props.onAttach ? () => void attach() : undefined}
          attachLabel="Attach file"
          attachPending={attachPending}
          leading={
            props.attachments || attachmentItems.length ? (
              <div className="pc-workflow-chat__attachments">
                {attachmentItems.length ? (
                  <ComposerAttachmentChips
                    items={attachmentItems}
                    onRemove={props.onRemoveAttachment}
                    onRetry={props.onRetryAttachment}
                    disabled={disabled}
                  />
                ) : null}
                {props.attachments}
              </div>
            ) : null
          }
          overlay={dropZone}
          onPaste={acceptsFiles ? onPaste : undefined}
          actions={
            <>
              {props.composerExtras}
              {steering && steerModes.length > 1 ? (
                <span
                  className="pc-workflow-chat__steer-modes"
                  role="group"
                  aria-label="While the run is busy"
                >
                  {steerModes.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className="pc-workflow-chat__steer-mode"
                      data-steer-mode={mode}
                      aria-pressed={activeSteerMode === mode}
                      disabled={disabled || sendPending}
                      onClick={() => setSteerMode(mode)}
                    >
                      {mode === "queue" ? "Queue next turn" : "Guide this run"}
                    </button>
                  ))}
                </span>
              ) : null}
            </>
          }
          trailingActions={props.composerTrailingActions || (props.composerVariant === "legacy" && sending && props.onCancel) ? (
            <>
              {props.composerTrailingActions}
              {props.composerVariant === "legacy" && sending && props.onCancel ? (
                <button
                  type="button"
                  className="pc-workflow-chat__stop"
                  disabled={disabled || cancelPending || stopping}
                  onClick={() => void cancel()}
                >
                  <Icon name="x" size={14} />
                  <span>
                    {cancelPending || stopping ? "Stopping…" : "Stop"}
                  </span>
                </button>
              ) : null}
            </>
          ) : undefined}
        />
        {steer ? (
          <div
            className="pc-workflow-chat__steer-status"
            role="status"
            aria-live="polite"
          >
            {steerNote}
          </div>
        ) : null}
        {acceptsFiles ? (
          <div className="pc-sr-only" role="status" aria-live="polite">
            {liveMessage}
          </div>
        ) : null}
      </div>}
      {props.footer ? (
        <footer className="pc-workflow-chat__footer">{props.footer}</footer>
      ) : null}
    </section>
  );
}

export default WorkflowChat;
