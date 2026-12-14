// Automations v1 — wire shapes of the gateway façade (contract F, CONTRACTS rev 2)
// and the panel's error type (contract G). Transcribed, not invented: the
// canonical examples are `ui-kit/scripts/fixtures/automations/*.json`, and
// `scripts/check_automation_fixtures.mjs` validates them against the key sets
// below (unknown fields are rejected there, as the contract requires).

/** `^[1-9][0-9]*[smhd]$` — fixed UTC interval (s=1, m=60, h=3600, d=86400 s; no DST). */
export type Duration = string;
/** UTC RFC3339 timestamp. The gateway emits `2026-09-27T08:00:00.412307+00:00`; `Z` is accepted too. */
export type Timestamp = string;
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };

export type Page<T> = { items: T[]; next_cursor: string | null };

/** `schedule@1` configuration. Without `every` the automation runs once at `start_at`. */
export type ScheduleConfig = {
  start_at?: Timestamp;
  every?: Duration;
  until?: Timestamp;
  count?: number;
  anchor?: Timestamp;
};

/** A weekday of a `schedule@2` weekly rule. */
export type CalendarDay = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
/**
 * `schedule@2` calendar rules (round 16, R16.1 — the "R16.1 API — FINAL"
 * line): a wall-clock time in the automation's IANA `time_zone` (omitted on
 * the wire = the owner's account time zone on create, the binding's zone on
 * revise; the gateway fills it). DST-correct; a monthly day the month does
 * not have runs on its last day. The gateway computes every next run and
 * words the rule; clients never do either.
 */
export type CalendarScheduleConfig =
  | { kind: "daily"; at: string; time_zone?: string; count?: number; until?: Timestamp }
  | { kind: "weekly"; days: CalendarDay[]; at: string; time_zone?: string; count?: number; until?: Timestamp }
  | { kind: "monthly"; day: number | "last"; at: string; time_zone?: string; count?: number; until?: Timestamp };
/**
 * Every `schedule@2` config a client writes: Repeat (`every`, a fixed UTC
 * interval exactly as v1; `time_zone` only for display), Once (`at` = a wall
 * time `YYYY-MM-DDTHH:MM` in `time_zone`), and the calendar rules.
 */
export type ScheduleV2Config =
  | { kind: "every"; every: Duration; start_at?: Timestamp; count?: number; until?: Timestamp; time_zone?: string }
  | { kind: "once"; at: string; time_zone?: string }
  | CalendarScheduleConfig;

/**
 * `POST /api/gateway/automations/schedule-preview` (nothing stored): the
 * normalized trigger (time zone filled), the gateway's words for the rule,
 * the next run, and `first_run_sentence` — the dialog's line under "When"
 * ("Runs every day at 08:00 (Europe/Paris), first run Thu 9 Oct 08:00.").
 */
export type SchedulePreview = {
  trigger: TriggerSpec;
  time_zone: string;
  schedule_rule_text: string;
  schedule_text: string;
  next_run_at: Timestamp | null;
  next_run_local: string | null;
  first_run_sentence: string;
};

export type TriggerBinding = { binding_id: string; source_id: string; source_version: number; config: JsonObject };
/** A trigger as a client writes it (the server mints `binding_id`). */
export type TriggerSpec = { source_id: string; source_version: number; config: JsonObject };
export type TriggerEnvelope = {
  event_id: string;
  source_id: string;
  source_version: number;
  fired_at: Timestamp;
  payload: JsonObject;
  binding_id: string;
};

/**
 * `schedule@1` envelope payload (the runtime's shape; `fired_at` is on the
 * envelope itself). `coalesced` is present when missed ticks were folded
 * into this admission.
 */
export type ScheduleEventPayload = {
  tick: number;
  scheduled_at: Timestamp;
  coalesced?: { first_tick: number; last_tick: number; missed_count: number };
};
/** `manual@1` envelope payload. */
export type ManualEventPayload = { command_id: string };

/**
 * `email.received@1` typed filter (framework backlog 0992 B4): membership and
 * one literal substring only — no expressions, no regex. Every field is
 * optional; an absent field does not filter.
 */
export type EmailFilter = {
  from_in?: string[];
  from_domain_in?: string[];
  to_in?: string[];
  subject_contains?: string;
  has_attachment?: boolean;
};
/**
 * `email.received@1` configuration. `every` is the batch interval (at most
 * one occurrence per `every`, carrying the matching mail received since the
 * previous one, up to `max_batch`). Defaults: `uses_model` true → `every`
 * "1h"; false → "60s"; `every` is at least "60s". The server stamps
 * `start_at` (mail that arrived before is never processed).
 */
export type EmailReceivedConfig = {
  /** The mailbox read: "self" / "default" / absent = the primary one; otherwise a mailbox id of `GET /me/email/accounts`. */
  account?: string;
  folder?: string;
  uses_model?: boolean;
  every?: Duration;
  max_batch?: number;
  start_at?: Timestamp;
  filter?: EmailFilter;
};
/** `email.received@1` envelope payload (metadata only; bodies ride the occurrence's inputs). */
export type EmailEventPayload = { count: number; event_ids: string[]; messages: JsonObject[]; first_seq?: number; last_seq?: number; content_trust?: "untrusted" };

export type TriggerSourceKind = "time" | "manual" | "event";
export type TriggerSource = {
  id: string;
  version: number;
  label: string;
  config_schema: JsonObject;
  event_schema: JsonObject;
  capabilities: { kind: TriggerSourceKind };
};
/** A row of `GET /api/gateway/trigger-sources`. */
export type TriggerSourceEntry = TriggerSource & { available: boolean; unavailable_reason?: string };

/**
 * One of the person's trigger connections (`GET /api/gateway/triggers/connections` →
 * `connections`): a feed or a webhook they set up, named by its `label`. Never a secret.
 */
export type TriggerConnection = {
  connection_id: string;
  source_id: string;
  source_version: number;
  label: string;
  status?: string;
  /** "listening" | "idle" | "paused". */
  listening?: string;
  /** Active automations reading it. */
  used_by?: number;
  paused?: boolean;
  last_event_at?: string | null;
  last_error?: JsonObject | null;
  [key: string]: unknown;
};

/**
 * One of the person's mailboxes (`GET /api/gateway/me/email/accounts` → `items`): the primary
 * (`account_id` "default") first. `can_read` = it can be watched by "When mail arrives".
 */
export type Mailbox = {
  account_id: string;
  primary: boolean;
  address?: string;
  configured?: boolean;
  can_read?: boolean;
  can_send?: boolean;
  enabled?: boolean;
  [key: string]: unknown;
};

export type AutomationStatus = "active" | "paused" | "completed" | "failed" | "archived";
export type ContextMode = "independent" | "growing";
export type AutomationContext = { mode: ContextMode; growing?: { max_tokens?: number } };
export type Notify = { title: string; body: string };

export type AttentionItem = {
  kind: "notify" | "failure";
  automation_id: string;
  run_id: string;
  index: number;
  at: Timestamp;
  title: string;
  body?: string;
  /** `att1:<seq>` — acknowledge THIS (the last displayed item), never the summary's latest. */
  cursor: string;
};
/**
 * Waits are TYPED (decision D1); clients choose the answer payload by `kind`,
 * never from the prompt text:
 * - `ask_user` → `{response: string}` (a choice or free text)
 * - `tool_approval` → `{approved: boolean}`; `details` = the tool calls to approve
 * - `event` → `{payload: JSON}`
 */
export type WaitKind = "ask_user" | "tool_approval" | "event";
/** One tool call awaiting approval (`details` of a `tool_approval` wait). */
export type ToolCallToApprove = { name: string; arguments: JsonObject; call_id?: string };
export type WaitAnswer = { response: string } | { approved: boolean; tool_ids?: string[] } | { payload: Json };
/** A pending wait as the summary lists it (the occurrence's wait plus its `index`). */
export type AttentionWait = { run_id: string; wait_key: string; kind: WaitKind; reason: string; index: number; prompt?: string; choices?: string[]; details?: Json };
export type AutomationAttention = {
  pending_waits: number;
  unread: boolean;
  unseen_count: number;
  cursor: string;
  /** At most 20, OLDEST unseen first. */
  items: AttentionItem[];
  /** At most 20. */
  waits: AttentionWait[];
};

export type LastOccurrence = {
  run_id: string;
  index: number;
  status: string;
  attempts: number;
  fired_at: Timestamp;
  finished_at?: Timestamp;
  excerpt: string;
  /** What was sent for the newest run: the list serves its title only (AbstractGateway 0.30+). */
  notify: LastOccurrenceNotify | null;
};

/** `LastOccurrence.notify`: the title; `body` is absent on current gateways (older ones served it). */
export type LastOccurrenceNotify = { title: string; body?: string };

/** What a running run is doing now (`AutomationLive.state`). A run waiting to retry has no `live`
 * (`CurrentOccurrence.status` `"backoff"` says so). */
export type AutomationLiveState = "starting" | "thinking" | "tool" | "waiting";
/**
 * The live line of the run in progress (`GET /automations/{id}` → `summary.current_occurrence.live`,
 * folded once by the gateway from its replay view; served on the detail route only, never on the
 * list, and absent when it cannot be computed, while the occurrence is only admitted and while it
 * waits to retry). `tool` is set only while `state` is `"tool"` (its arguments bounded by the
 * gateway: at most 8 plain values, strings cut at 200 characters); `attempt` is the attempt running
 * (1-based); `steps_done` = tool calls that ended in this attempt.
 */
export type AutomationLive = {
  started_at: Timestamp;
  state: AutomationLiveState;
  tool: { name: string; arguments: JsonObject } | null;
  attempt: number;
  steps_done: number;
};

/**
 * The occurrence in flight (`admitted` → `running`; `backoff` between retry attempts). `run_id` is
 * null while it is only admitted; `live` only on the detail route, while running (see `AutomationLive`).
 */
export type CurrentOccurrence = { index: number; run_id: string | null; attempt: number; status: "admitted" | "running" | "backoff"; live?: AutomationLive };

/** `AutomationSummary.section`: where the list draws a row. */
export type AutomationSection = "active" | "failed" | "paused" | "archived";

export type AutomationSummary = {
  automation_id: string;
  title: string;
  status: AutomationStatus;
  trigger: TriggerBinding;
  context_mode: ContextMode;
  growing_max_tokens?: number;
  /** The automation's folder (= `definition.workspace_root`). Legacy rows carry it only when the wrapper recorded one. */
  workspace_root?: string;
  /**
   * Next scheduled fire time of an ACTIVE scheduled automation — also while an
   * occurrence runs. Absent for paused, archived, manual-only or exhausted ones.
   */
  next_fire_at?: Timestamp;
  /**
   * Round 16 (R16.1), served by the gateway — clients show these verbatim and
   * never compute a next run: `next_run_at` (UTC, = `next_fire_at`; absent
   * when none), `next_run_local` (the same instant as ISO with the offset of
   * `time_zone`, e.g. "2026-10-09T08:00:00+02:00"; absent when none),
   * `time_zone` (the binding's IANA zone; the owner's for v1/email/manual
   * rows), `schedule_text` (the one sentence: the rule + " · next Thu 9 Oct
   * 08:00" when a next run exists) and `schedule_rule_text` (the rule alone).
   */
  next_run_at?: Timestamp;
  next_run_local?: string;
  time_zone: string;
  schedule_text: string;
  schedule_rule_text: string;
  /** AbstractGateway 1613d05c: the trigger in words, names looked up ("When Python news has a new item"); preferred when present. */
  trigger_text?: string;
  /** Always present on automation rows (`null` when nothing is in flight); absent on legacy rows. */
  current_occurrence?: CurrentOccurrence | null;
  occurrence_count: number;
  last_occurrence?: LastOccurrence;
  attention: AutomationAttention;
  legacy: boolean;
  revision: number | null;
  updated_at: Timestamp;
  /**
   * Where the list draws it (framework ADR 0048, AbstractGateway 0.20+), ranked in this order:
   * `active` (neither failed, paused nor archived; `completed` stays here), `failed` (the
   * automation itself stopped: folded under "Failed · N"), `paused` (folded under "Paused · N") or
   * `archived`. Absent from older gateways: draw the rows as served, with no Paused section
   * (`automationGroups`).
   */
  section?: AutomationSection;
  /**
   * The automation's pinned flow is not loaded on this gateway (its runs cannot start). The Edit
   * form shows it as "(not installed)" and requires choosing another one.
   */
  flow_missing?: boolean;
  /** Why a failed automation stopped: one sentence a person can act on (like `paused_reason`). */
  failed_reason?: string;
  /** The raw error a failed automation stopped on (technical text): shown under Details only. */
  failed_detail?: string;
  /** Why a paused automation is paused, when the gateway paused it (a run could not start, or an
   * admin made its flow unavailable): one sentence a person can act on. */
  paused_reason?: string;
  /** The instant the gateway orders the list by (the automation's last change; ADR 0048). */
  last_activity_at?: Timestamp;
  capabilities: string[];
  session_kind: "automation";
};

/**
 * `GET /automations`: one page in the gateway's order (ADR 0048: active first, then failed, then
 * paused, each by `last_activity_at`) and the caller's counts, whatever the filter. The `_count`
 * fields come from AbstractGateway 0.20+ (`failed_automations_count` from the gateway that serves
 * the `failed` section); `archived_automations` is the same archived count, from every version.
 */
export type AutomationsPage = Page<AutomationSummary> & {
  failed_automations_count?: number;
  paused_automations_count?: number;
  archived_automations_count?: number;
  archived_automations?: number;
};

export type OccurrenceArtifact = { artifact_id: string; name: string; mime_type: string; url: string };
export type OccurrenceWait = { run_id: string; wait_key: string; kind: WaitKind; reason: string; prompt?: string; choices?: string[]; details?: Json };
/** Why an occurrence failed, after its last attempt (the gateway emits it on failed rows). */
export type OccurrenceFailure = { reason_code: string; message: string; attempts: number };
export type OccurrenceRow = {
  run_id: string;
  index: number;
  attempts: number;
  fired_at: Timestamp;
  finished_at?: Timestamp;
  status: string;
  /** `source_version`: the trigger source's version the run fired under, when the gateway serves it
   * (the runtime's frame line names it; without it `automationRunTask` never strips the frame). */
  trigger: { source_id: string; summary: string; source_version?: number };
  /** The run's framed input: the runtime's trigger line, then the task. */
  user_turn: string;
  /** The task as the person wrote it for THIS run, no frame (AbstractGateway serves it from the
   * runtime's `occurrence_task`; "" when the run had none, absent from an older gateway). */
  task?: string;
  answer: string;
  notify: Notify | null;
  failure?: OccurrenceFailure;
  artifacts: OccurrenceArtifact[];
  waits: OccurrenceWait[];
  ledger_url: string;
  workspace_url?: string;
};

export type CommandReceipt = { command_id: string; accepted: boolean; duplicate: boolean; seq: number };

export type AutomationCommandType =
  | "automation.pause"
  | "automation.resume"
  | "automation.run_now"
  | "automation.stop_current"
  | "automation.archive"
  | "automation.unarchive";

/** Where an automation's attention items are delivered (definition v2; default `["console"]`). */
export type NotifyChannel = "console" | "email";
export type AutomationNotify = { channels: NotifyChannel[]; recipients?: string[] };

/** Contract A `_meta.automation` (the latest committed revision). v1 definitions read with the v2 defaults. */
export type AutomationDefinition = {
  schema_version: 1 | 2;
  revision: number;
  title: string;
  controller: { bundle_ref: string; flow_id: string };
  target: { workflow_id: string; bundle_ref: string; flow_id: string; input_data: JsonObject };
  trigger: TriggerBinding;
  context: { mode: ContextMode; growing: JsonObject };
  policy: {
    serial: true;
    misfire: "coalesce";
    failure: "continue";
    retry: { max_attempts: number; backoff: { initial: Duration; factor: number; max: Duration } };
    tool_approval: ToolApprovalPolicy;
    /** Per-tool approvals (`validate_named_tool_policy`): when present the runtime applies it and does not read `tool_approval`. */
    tool_policy?: AutomationNamedToolPolicy;
    /** Recipients an occurrence may email without an approval wait: "self" and exact addresses (v2; default ["self"]). */
    email_allowed_recipients?: string[];
  };
  /** v2; absent on a v1 definition (= `{channels: ["console"]}`). */
  notify?: AutomationNotify;
  session_id: string;
  workspace_root: string;
  created_at: Timestamp;
  archived_at: Timestamp | null;
};
export type AutomationDetail = { definition: AutomationDefinition; active_revision: number; summary: AutomationSummary };

/** Create target: a concrete bundle flow, or the server-resolved default agent. */
export type AutomationTarget =
  | { bundle_ref: string; flow_id: string; input_data?: JsonObject }
  | { flow_id: "@default"; interface: string; input_data?: JsonObject };

export type RetryPolicy = { max_attempts?: number; backoff?: { initial?: Duration; factor?: number; max?: Duration } };
/**
 * Decision D1: `"auto"` (default) = tools run without asking — creating the
 * automation is the consent; `"ask"` = each tool call waits for approval.
 */
export type ToolApprovalPolicy = "auto" | "ask";
/**
 * `email_allowed_recipients` (framework backlog 0992 B5): "self" (the user's
 * registered address) and exact addresses an occurrence may email without an
 * approval wait; default `["self"]`. Everyone else waits for approval, and the
 * account's own recipient policy (My email) still applies on top.
 */
export type AutomationPolicyInput = {
  retry?: RetryPolicy;
  tool_approval?: ToolApprovalPolicy;
  email_allowed_recipients?: string[];
  /** A revise merges `policy`: `null` removes the named per-tool policy (back to `tool_approval` alone). */
  tool_policy?: AutomationNamedToolPolicy | null;
};
/** `policy.tool_policy`: the tools that run without asking and those that ask (the rest of the run's tools ask too). */
export type AutomationNamedToolPolicy = { auto_approve_tools: string[]; require_approval_tools: string[] };

/** Body of `POST /api/gateway/automations`. */
export type CreateAutomationRequest = {
  request_id: string;
  title: string;
  target: AutomationTarget;
  trigger: TriggerSpec;
  context?: AutomationContext;
  policy?: AutomationPolicyInput;
  notify?: AutomationNotify;
};
export type CreateAutomationResponse = { automation_id: string; revision: number; summary: AutomationSummary };

/** `changes` of `PATCH /api/gateway/automations/{id}`. */
export type AutomationChanges = {
  title?: string;
  target?: AutomationTarget;
  trigger?: TriggerSpec;
  context?: AutomationContext;
  policy?: AutomationPolicyInput;
  notify?: AutomationNotify;
};

/**
 * `GET /api/gateway/me/email` — the signed-in user's own email account (never
 * a secret). The kit reads only what decides whether email options can be
 * offered: `effective_enabled` = configured AND the user's switch AND the
 * administrator's switch.
 */
export type MyEmailStatus = {
  configured: boolean;
  enabled?: boolean;
  admin_enabled?: boolean;
  effective_enabled: boolean;
  address?: string;
  admin_disabled?: { cause: string; fix: string };
  [key: string]: unknown;
};

/**
 * `POST …/discuss`: a fork at the occurrence carrying the automation's whole
 * timeline 1..N. `workspace_root` = the discussion's OWN writable folder;
 * `mounted_workspace` = the automation's folder, mounted READ-ONLY.
 */
export type DiscussResponse = { session_id: string; run_id: string; session_kind: "discussion"; workspace_root: string; mounted_workspace: string };

export type ApiErrorCode =
  | "unauthorized"
  | "forbidden"
  | "automation_not_found"
  | "occurrence_not_found"
  | "revision_conflict"
  | "automation_busy"
  | "invalid_state"
  | "identity_conflict"
  | "invalid_request"
  | "invalid_definition"
  | "unsupported_feature"
  | "unknown_trigger_source";

/** Contract G. `code` = `detail.reason_code` of the error envelope. */
export type ApiError = { status: number; code: string; message: string; field?: string; command_id?: string };
