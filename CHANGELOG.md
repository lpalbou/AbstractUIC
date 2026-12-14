# Changelog

All notable changes to AbstractUIC are documented in this file.

This project is a **multi-package repository**. Since 0.1.10 each package is versioned
independently: a package is bumped only when it changes. A release heading names the
repository tag (the private root `package.json` version) and lists the package versions it
ships.

## Unreleased

## 0.10.29 - 2026-12-14

Packages: `@abstractframework/panel-chat` 0.9.19 (from 0.9.18; needs `@abstractframework/ui-kit` `^0.9.33`) and
`@abstractframework/ui-kit` 0.9.34 (from 0.9.33). Other packages retain their versions.

Host notes: a host that mounts one chat per conversation passes back what `onUnsentChange` gave it as
`initialUnsent` (AbstractCode web drops its DOM catch of the bubble's Delete; Observer and Assistant web let go of
a talk attempt once its message leaves the list); the three apps can replace their own show-errors storage and
talk-attempt bookkeeping with `useStoredShowErrors` and `ChatSendAttempts`.

### Added

- **The host is told about messages that could not be sent**: `WorkflowChat` and `AutomationChat`
  `onUnsentChange(list, conversation)` get one conversation identity's messages (plain data, `ChatUnsentCopy`: id,
  identity, words, mentions, route, reason, place) whenever they change, so chats of different identities can share
  one host list (a Retry that goes after the chat unmounted is still told; drop the list at sign-out): a failed send adds one, a failed Retry changes its reason, and it leaves the list when a Retry goes, the
  person deletes it, or Edit puts it back in the box. `initialUnsent` (read once, at mount) brings them back after a
  remount, each under its own identity only (`conversationKey`, else `mentionSessionKey`, else `attachmentScope`;
  a conversation with no identity is not reported).
- **Shared helpers**: `useStoredShowErrors(storageKey)` returns the chat's `{ showErrors, onShowErrorsChange }`
  remembered per key in this browser (hidden by default; no key or no storage: for the page view), with
  `readStoredShowErrors` / `writeStoredShowErrors`; `ChatSendAttempts` keeps one request id per message (and the
  first attempt's data, e.g. the run) so a Retry is the same request (`attempt`, `done`, `retain`, `keyOf`).

### Changed

- **Short panes**: a one-line composer (`rows={1}`, what `AutomationView` asks for under 600 px) is one row, the
  send button beside the text (the text keeps 12ch; wide actions wrap), so the runs keep at least half of an 844×390
  pane (66% with the kit's header row and composer). `AutomationView` measures what is below the header now (the
  composer at rest, the host's `footer` card), so a footer that appears later counts, lines typed never flip the
  header, and a compact header comes back full only with a 4% margin (`AUTOMATION_HEADER_MARGIN`).
- The narrow jump band uses the thread's background (`--pc-thread-bg`).
- Touch: the host's run actions in a footer (`renderRunActions`) are 44 px targets under a coarse pointer, like
  Context.
- ui-kit: `LastOccurrence.notify` is `LastOccurrenceNotify` (`{ title, body? }`: the list serves the title only);
  the `list.json` fixture follows.

## 0.10.28 - 2026-12-13

Packages: `@abstractframework/panel-chat` 0.9.18 (from 0.9.17) and `@abstractframework/ui-kit` 0.9.33 (from 0.9.32).
Other packages retain their versions.
panel-chat 0.9.18 needs ui-kit `^0.9.33` (peer dependency): `AutomationView` relies on the one-row chips; upgrade them together.

Host notes:
- AbstractCode web `automation_page.test.tsx` (~105) matches the task footer's tag by regex: it now carries
  `role="toolbar" aria-label=… data-roving` when the run has actions (Context or `renderRunActions`).
- Assistant web overrides `.aa-chat .pc-chat-item { max-width: 96% }`: it keeps a sideways scroll with a long
  message until it removes that rule or adds `var(--pc-item-room, 100%)` to its `min()`.
- Bubbles are up to 19 px narrower than in 0.9.17 (38 px in a host without a border-box reset): they are now
  border-box and leave the jump buttons' gutter.

What each host removes: its own automation page layout (AbstractCode web's `automationHeaderCompact` and
`code-auto-top` / `code-auto-compact` rules; Observer's and Assistant web's short-pane chip rows and page
sizing) in favour of `AutomationView`; its own "Not sent" note or banner for push-to-talk / dictation in favour of
`sendRef`.

### Added

- **`AutomationView`: one automation's page, the same in every app.** The header card (and the host's facts)
  above, the runs below as the page's one scroll surface, keeping at least 55% of the height at any size: the full
  header stays only while it leaves them that much (`automationHeaderCompact`, measured on the view, no viewport
  breakpoint); otherwise the header is one row (the host's `start`, the title, the state and **Controls**) and
  Controls opens the full card over the runs (`aria-expanded`; focus goes into the card, stays there, and comes
  back; Escape closes Archive's confirmation first, then the card; a click outside or "Hide controls" closes it;
  the card is bounded by the view). In compact mode the row is one line: the title and a long `start` give way and
  the host's `notes` move into the card. The chat is not remounted per automation (a "Not sent" talk message
  survives a round trip). Nothing above the thread scrolls. On a short pane (under 600 px) the chips are one
  swipeable row and the composer starts at one line (`AutomationChat` / `WorkflowChat` `composerRows`). Slots:
  `start`, `notes`, `facts`. (Lifted from AbstractCode web's page.)

- **A host's own send through the chat**: `WorkflowChat` `sendRef` receives `send(text, {mentions?})`, for
  push-to-talk and dictation that sends at once. It goes through `onSend` (or the steer) like the composer's Send,
  so a failure is the same "Not sent" message with Retry / Edit / Delete, kept with its conversation and never
  duplicated; a pending send is not a failure; a stopped one, or one the chat cannot make now (a busy run, another
  send in flight), puts the words in the message box. It resolves with what happened (`ChatSendOutcome`: `sent`,
  `failed`, `stopped`, `held`, `partial`, `moved`). Words are never lost or misplaced: in the Avatar view a failed
  send puts them in the box; a send stopped after the person went to another conversation resolves `moved` and
  writes nothing there; a host send asked while another send is in flight waits for it instead of joining the box;
  the same words asked twice at once are one send; mentions are dropped while `mentionsUnavailable` (as for the
  composer); a send pending when the chat unmounts resolves `stopped` or `failed` (never `sent`) and no box holds
  its words: the host keeps them. Hosts can drop their own "Not sent" note for that path.
- **An automation's attempts and run id are back**: a failed run retried reads "Failed after 3 attempts"; a
  completed one "Run #40 · on schedule · completed after 2 attempts" in its task footer. The run line's tooltip is
  the run id, and the Context dialog shows it as text to copy ("Run id").

### Changed

- **The hidden-errors line has its own band**: an opaque strip across the thread (`--pc-thread-bg`, default the
  page background) with the pill centred in it, so no message text shows through or beside it while it is stuck at
  the top.
- **A long message never makes the conversation scroll sideways**: bubbles are border-box and capped by the room
  the thread leaves after the jump buttons' gutter (`--pc-item-room`).
- **Header chips on touch**: wrapped rows keep 8 px between their 44 px touch rows; `AutomationHeaderCard`
  `chipRow="scroll"` puts them on one swipeable row (what `AutomationView` asks for on a short pane).
- **One tab stop per run footer**: an automation run's footer actions (Context and the host's
  `renderRunActions`) and its answer's extras are each one toolbar (a line with no action stays a plain line; keys
  inside an opened disclosure stay there); a run in progress on a later attempt says "attempt 2": Tab reaches it once, the arrow keys (Home / End)
  move inside (`RovingToolbar`, the kit's one-stop pattern).
- **Retry's reason says the actual cause**: a disabled Retry gives the host's own words (`busyLabel` while busy,
  `blockedNotice` when blocked), so a conversation still being read says so instead of "wait for the run".

## 0.10.27 - 2026-12-13

Packages: `@abstractframework/panel-chat` 0.9.17 (from 0.9.16) and `@abstractframework/ui-kit` 0.9.32 (from 0.9.31).
Other packages retain their versions.

What hosts get and must do:
- Hosts on `WorkflowChat`, `AutomationChat`, `AssistantPanel`, the Docs assistant (AbstractAssistant web,
  AbstractObserver's automation and discussion chats, the gateway console's Sandbox chat): the three behaviours
  below by taking the new kit. The conversation identity is `conversationKey`, else `mentionSessionKey`, else
  `attachmentScope` (AbstractCode web and Assistant web pass the latter two today); with none, the kit recognises
  a new conversation when `messages` is replaced by a non-empty list with nothing in common.
- Hosts with a bare `ChatThread` and their own send (Observer's "ask about this run", Continuum): the jump
  buttons and hidden errors; for Retry, set `unsent: {reason}` on the person's message and pass
  `messageProps.onRetryUnsent` (and `onDiscardUnsent` / `onEditUnsent`) instead of adding an error message.
- Hosts with their own list get nothing: AbstractCode web's automation page (ui-kit `AutomationPanel`, now
  deprecated: move to `AutomationHeaderCard` + `AutomationChat`, with `renderRunActions` for the page's per-run
  buttons) and AbstractEntity's list.
- Apps that vendor panel-chat (`src/vendor/abstractchat`) re-export after the build
  (`node panel-chat/scripts/export_conversation.mjs --out <dir>`); the gateway console rebuilds its islands
  (`cd ui-kit && node scripts/build_islands.mjs`, then `python -m abstractgateway.console_islands_sync` in
  AbstractGateway; its pinned chat class set gains `pc-chat-errors*`, `pc-chat-unsent*`, `pc-chat-item--unsent`).
- Host tests that will need updating: AbstractCode web `e2e/readiness_gate.spec.ts` (~241, 380, 503, 512, 690) and
  `readiness_app.test.tsx` (~228) look for the send banner `.pc-workflow-chat__error` (a failed send is now a
  "Not sent" message in the thread; an upload not finished keeps the banner); AbstractObserver
  `automations.test.tsx` (~436) expects an earlier failed run's card (hidden by default now).
- Host `messageProps` callbacks (`renderFooter`, `variant`, `onSpeakToggle`) also receive the kit-made unsent
  messages: they have `message.unsent` set and ids starting with "unsent:".

### Added

- **Earlier errors are hidden, with one toggle** (operator 2026-12-13: "by default, we should hide the errors
  with a toggle to show/hide them"). In every thread an error-level message (`level: "error"`: a failed run, a
  failed turn, an error card) is hidden with its turn (`ChatMessage.turnKey`; an automation run's task goes with
  its failure). Never hidden: the newest entry (the last message that is not an unsent one), an error newer than
  the person's last sent message (the current turn), a message in `keepVisible` or the `openAt` target (a link
  reveals it), a message that could not be sent, a reply still being written. The rule is one pure function,
  `chatHiddenErrors()`. One slim line at the top of the thread, sticky, says "28 failed runs hidden · Show" /
  "28 failed runs shown · Hide", and with `unreadIds` how many of the hidden are new ("28 failed runs hidden,
  12 new"): a real button (`aria-expanded`), the count in a polite live region. A hidden message is not drawn:
  the line is its "New" marker (`renderUnreadMarker(ids)`); in `AutomationChat`, once the line has been on screen
  the hidden unseen runs it counts are acknowledged in order (one `onSeen` call for the highest cursor), so newer
  results can be acknowledged without pressing Show; runs loaded later are new again. For the person: hidden
  failed runs they had not seen count as seen once the line that counts them has been on their screen; the line
  keeps saying "N new" until they leave the automation. Retry is disabled, with the reason in words
  (`unsentDisabled` may be a reason or a function of the message), when its handler would refuse. A hidden run's input files
  are read when it is shown. Showing or hiding
  keeps what the person reads in place (at the end, the end stays); a page of earlier messages that are all
  hidden errors makes the thread ask for the next page itself, at most 3 times in a row (`CHAT_EARLIER_AUTO_ASKS`). `ChatThread` / `WorkflowChat` take `showErrors`
  / `onShowErrorsChange` (default hidden; the kit stores nothing), `errorWords` (`CHAT_ERROR_WORDS`;
  `AutomationChat` says "failed runs", `AUTOMATION_CHAT_ERROR_WORDS`), `keepVisible` and `unreadIds`.
- **A message that could not be sent keeps its place, with Retry** (operator 2026-12-13: "a button retry (like
  in existing commercial chats) that would resend the query"). `ChatMessage.unsent = {reason, sending?}` (data)
  makes the person's bubble "Not sent · the reason"; Retry, Edit and Delete come from the thread
  (`messageProps.onRetryUnsent(message)`, `onEditUnsent`, `onDiscardUnsent`, `unsentDisabled`, `unsentWords`,
  `CHAT_UNSENT_WORDS`). `WorkflowChat` does it itself when `onSend` or `steer.onSteer` rejects: the bubble shows
  where the message was written, the message box is emptied (not when the person typed meanwhile), Retry sends
  the same words and mentions once by the route the message was written for (guidance to a run that has ended
  is not turned into a new message: the bubble says so), Edit puts them back in the box and focuses it, Delete
  drops it and focuses the box, Retry keeps the focus while it sends. A copy is dropped when a user message with
  its words arrives after its place (never an older one; never when its place is not loaded or the thread was
  empty). Retry obeys the composer's gating. A send still
  pending, a send the person cancelled (`AbortError`) and a rejection carrying `unsentMentions` (the message
  went: "Your message was sent, but: …") are not "Not sent"; a thrown object's sentence is used, never
  "[object Object]". This replaces the banner "Could not send this message … Try again" (still used by the
  Avatar view, which has no thread).
- **One conversation identity**: `WorkflowChat` `conversationKey`, else `mentionSessionKey`, else
  `attachmentScope`; `mentionSessionKey`, `attachmentScope` and `avatarConversation.sessionKey` default to
  `conversationKey`. A change hides the errors again and remounts nothing. `AutomationChat` passes the automation id.
- `AutomationChat` `renderRunActions(row)`: the host's own buttons on a run (Discuss this run, its files, its
  ledger), in the run's task footer after Context.

### Changed

- **Jump buttons at a fixed spot**: a thread 480 px and wider keeps a gutter on the buttons' side (40 px, 48 px
  on touch screens; both sides in an empty thread; full-width cards now stretch instead of `width: 100%` so they
  respect it) and the two buttons sit in it at the bottom right, one above the other, covering neither text nor a message's actions at any
  scroll position; a narrower thread (a phone, a 320 px drawer) shows them side by side in a band at its bottom
  edge. They follow the person's scroll of every thread, `autoScroll={false}` included (and the scroll to the
  top now asks for `earlier` messages there too). A scroll event does constant work (no measuring; state
  changes only when the buttons show, hide or reach an end).
- `AutomationPanel` (ui-kit) is deprecated: it has its own list, without the thread's behaviours. Mount
  `AutomationHeaderCard` + `AutomationChat`. It keeps working in this release.

### Removed

- `chatJumpLift` and the `--pc-jump-lift` variable (the buttons no longer move to avoid a message's actions).

## 0.10.26 - 2026-11-27

Packages: `@abstractframework/ui-kit` 0.9.31 (from 0.9.30) and `@abstractframework/panel-chat` 0.9.16 (from 0.9.15;
still needs `@abstractframework/ui-kit` `^0.9.28`). Other packages retain their versions. Apps that edit automations
with the kit panel (AbstractObserver) offer the model once they pass `modelPickerOptions`; apps that list automations
switch to the kit's groups and fold; apps that vendor panel-chat (`src/vendor/abstractchat`) re-sync from the 0.9.16
build.

### Added

- **A stopped automation has a button that restarts it** (operator 2026-11-28: "a user MUST have a
  way to reactivate it"). The header's notice now carries the button that fixes it
  (`automationNotice()`, `AutomationNoticeLine`, `useAutomationNoticeAction()`): a failed
  automation shows its two lines (the explanation, then the Gateway's reason) and a filled **Restart** (sends `automation.resume`; busy while
  sent; the Gateway's refusal in the notice; "Back on. Next run: …" on success); a paused one with
  a served reason shows **Edit** (at the Flow section, when `flow_missing`) or **Turn back on**; an
  archived one **Unarchive** when listed. `AutomationCard` takes `onRestart` / `restartBusy` and
  shows **Restart** on a stopped automation's row (`CompactActivityCard` takes an `action`). The
  raw error (`AutomationSummary.failed_detail`) shows only under Details, "Technical details".
  New words: `failed.restart`, `failed.restart_hint`, `failed.restarted`, `failed.back_on`, `failed.turn_on`,
  `failed.edit_flow_hint`, `failed.technical`.
- **An automation reads as a chat** (operator 2026-11-27: "the trigger is the equivalent of the user
  message; the response is the AI response"). panel-chat's new **`AutomationChat`** renders an
  automation's runs through the shared `WorkflowChat` thread, as it is: per run a user message (the
  run's task, stamped when it fired) and an assistant message (the answer, stamped when it finished,
  with the card's speaker, copy, Markdown and file chips). A run in progress is the card's working
  state with the live line in its footer; a failed run the card's error level; a run waiting on you
  the thread's question / approval panel. An unseen result says "New" in its answer's footer and the
  thread opens there (else at the newest run's task). Small footers only: "Run #33 · on schedule" and
  Context under the task; where the result went (the host's line) and the message that was sent
  (when it differs from the answer) under the answer. A composer ("Talk about its latest run") when
  the host passes `onTalk`. `automationChatMessages()`, `automationWaitInteraction()` are its rules.
- **The header as one detached card**: ui-kit's **`AutomationHeaderCard`**: row 1 the title and the
  state badge, row 2 the buttons, row 3 the parameters as chips (Task, Flow, Schedule, Next run,
  Memory, Model, Tools, Results, Workspaces, Files). A chip opens the Edit dialog **at its section**
  (`AutomationReviseForm` `openSection`, `automationEditSections()`); a host that edits on its own
  page learns which one: `onEditOpenChange(true, section)` (the Edit button, Cancel and a save still
  ask with `open` alone). On a narrow pane the chips are one row that scrolls sideways inside the
  card, its right edge faded (the kit's rail fade) so it reads as a row that scrolls. On a touch
  screen every button and chip of the card is a 44 px target; the chips keep their compact pill.
- **The run's own task, never the frame line**: `automationRunTask(row)` reads the gateway's new
  `OccurrenceRow.task`; without it, the runtime's frame line is removed only when it equals, character
  for character, the one rebuilt from the row (`automationTriggerFrame`, which needs
  `trigger.source_version`). `automationOpening()`, `unseenRuns()`; `VisibleContentMarker` is exported.
- **Jump buttons in every chat** (operator 2026-11-28): `ChatThread` shows two small round buttons at
  its right edge, "Go to the beginning" and "Go to the latest" (`CHAT_JUMP_WORDS`, panel-chat's own
  strings), while the person scrolls and a moment after (`CHAT_JUMP_HIDE_MS`); the first is hidden
  at the very top, the second at the very bottom; a click jumps (smoothly unless reduced motion is
  set); they stay while pointed at or focused, are 44 px on touch screens, and lift above a
  message's own actions (copy, speaker) instead of covering them (`chatJumpLift`). On a phone (under
  480 px) they never sit over message text: they are side by side in a 44 px band at the thread's
  bottom edge, just above the composer, a smaller circle inside a 44 px hit area, with the chat's
  surface behind them while they show. The thread's own
  following never shows them. With earlier messages not loaded, "beginning" is the earliest loaded
  one and the thread's "load earlier" then applies.
- **`ChatThread` / `WorkflowChat` `earlier`**: the thread's own "load earlier" control at its top;
  the person's scroll to the top asks too, and their place is kept when the messages arrive.
  `WorkflowChat` `composer={false}` draws no composer (a thread with nothing to send).

- **The Edit form can change the model an automation runs on.** `AutomationPanel` and `AutomationReviseForm` take an
  optional `modelPickerOptions` (`AutomationModelPickerOptions`: `fetchProviders`, `fetchModels`,
  `fetchModelCapabilities`, `fetchGatewayDefault`, `reasoningLadder`, `defaultModeLabel`, `defaultHint`; a
  `createGatewayModelTransport(request)` provides the fetchers). With it and a `definition`, a **Model** field right after Task
  holds the compact `ProviderModelPicker` (provider, model, and reasoning and MTP under **Reasoning & speed**); Save
  sends the choice as `changes.target`, together with a task, tool or workflow change in the same save. With no model
  chosen the field and the Details card read "Workflow / Gateway default" (the workflow's own model when it declares
  one, else the Gateway's default); `defaultModeLabel` lets a host say "Gateway default". When the Gateway's model list
  for the saved provider is not empty and does not contain the saved model, the field warns "The gateway does not list
  this model. Runs may fail until you choose another one." and the model reads "(not listed)". The model is saved only
  after a change the person made in the field. Without `modelPickerOptions` the form is unchanged. Escape in an open dropdown of the form closes the dropdown, not the
  form.
- **The Details card names the model**: "ollama / qwen3 · reasoning high · MTP depth 3", or the default.
- **One mapping of where an automation's model is stored**: `automationModelFrom(input)` and
  `withAutomationModel(input, value)` (`AutomationModelValue`), the keys AbstractCode's automation settings write
  (`provider`/`model` and `_runtime.provider`/`_runtime.model`, `_runtime.thinking`, `_runtime.speculation`; an unset
  value removes its key). `ReviseForm.model` carries the form's choice.
- **`ProviderModelPicker` `savedUnavailableText`** (optional): one warning line, and "(not listed)" instead of
  "(saved)" on the stored model, when its provider's model list loaded, is not empty and does not contain it.
  `onChange` gets a second argument `{automatic: true}` when the picker clears an option the model rules out.
  `savedUnavailableSuffix` names that label's suffix (the automation form passes the words file's "(not listed)";
  absent = "(saved)"). `ProviderModelSelect` takes `savedSuffix` (what follows a stored value, default "(saved)").
  Existing pickers are unchanged.
- **Shared automation words**: `ui-kit/src/automations/automation_edit_words.json`, exported typed as
  `AUTOMATION_EDIT_WORDS` (`AutomationEditWords`): the Edit form's words, the Failed group's and the live line's.
  Clients that cannot import the kit vendor it byte for byte. The Model field's sentences ("Workflow / Gateway
  default", "The gateway does not list this model. …", "(not listed)", the half-pair error) now come from it.
- **Shared model cases**: `ui-kit/scripts/fixtures/automations/automation_model_cases.json` (19 read and 152 write
  cases of `automationModelFrom` / `withAutomationModel`), run by the new `check_automation_model_cases.mjs`; every
  port passes them. The six contract fixtures and `CHECKSUMS.sha256` are unchanged.
- **Failed and Paused folds in a list of automations.** `automationGroups(rows, page?)` → `{active, failed, paused}`
  (each `{rows, count}`, in the served order): a row is in Failed when `section === "failed"` or `status ===
  "failed"`, in Paused when `section === "paused"`; Failed and Paused count the served `failed_automations_count` /
  `paused_automations_count`, else their rows, and 0 without rows. `AutomationGroupFold` draws one fold ("Failed ·
  2", absent at zero, controlled by the host); `readAutomationGroupOpen()` / `writeAutomationGroupOpen()` remember
  each app's choice per group (Failed open by default, Paused folded). Types: `section` gains `"failed"`
  (`AutomationSection`), the list page gains `failed_automations_count`.
- **An automation opens on its latest run.** The panel decides ONCE per automation (`OpeningOnce`), on the first
  render that shows its runs: what needs the person as before (a wait to answer, else the oldest unseen result,
  outlined), otherwise the START of the newest run at the top of the scroll area (`openingTarget()`,
  `newestRunRow()`). A refresh, new rows or a wait that arrives later no longer scroll (the opening effect used to
  re-run on every refresh until it found a target). Each run row carries `data-run-id`. A short newest run that is last
  cannot reach the top: the list is then at its end with that run whole (no spacer). **Load earlier runs** keeps what
  the person looks at in place by anchor: the first run row showing, by its `data-run-id`, gets back the top it had in
  the scroll area (`scrollParentOf()`, `visibleRunAnchor()`, `anchoredScrollTop()`); adding the height that was added
  moved it when the button changed or margins collapsed (18 px at 1440 wide, 6 px at 400, in Observer). A run in
  progress reads "Running" once: the status text beside the badge is no longer repeated ("Running running"), and a
  `backoff` one is said by the live line's "Waiting to retry (attempt N)".
- **The live line of a run in progress**, under its "Running" badge: `2:14 · Search the web for AI news` and `7 steps
  so far`, from the Gateway's `summary.current_occurrence.live` (`AutomationLive`, detail route only;
  `current_occurrence.run_id` is now `string | null`); "Waiting to retry (attempt 2)" in backoff and "Starting…" while
  admitted. `automationLiveWords(current)` (the words file and `describeToolCall`; a `live` it cannot word is null: the row reads "Running"),
  `liveElapsed()` (`m:ss`, `h:mm:ss`, clamped at zero) and `AutomationLiveLine` (ticks each second, its two rows
  reserved) are exported for other hosts. No `live` = the row as before. `automationRefreshMs(summary, hostMs,
  visible)` tells a host to re-read the open automation every 3 s while a run is in progress and the page is visible.
- **A failed automation can be edited and turned back on** when the Gateway lists it: `automationControls()` accepts
  status `failed` for Edit, Resume and Archive as `capabilities` list them, and the Active switch is off and enabled
  and sends `automation.resume`. The header says "This automation hit a problem and has not restarted by itself. You
  can restart it now." (with its Restart button) and, on its own line, the served `failed_reason` verbatim
  (`automationFailedNote()`). A paused automation shows the
  served `paused_reason` the same way, only while paused (`automationPausedNote()`; the automation card has no
  reason line and shows neither). Types: `failed_reason`, `paused_reason`, `flow_missing`. A failed automation whose capabilities list none of these (an older Gateway) is unchanged.
- **panel-chat 0.9.16: `WorkflowChat` / `ChatThread` `openAt={{key, messageId}}`** opens a thread at that message,
  at the top, instead of at the bottom (the Assistant web's automation page, on its newest run's Task message): once
  per `key`, and the thread does not follow the bottom again until the person scrolls there. Absent, every chat is
  unchanged, and the markup is the same either way (`check_chat_open_at.mjs`). `ChatThreadProps` is exported.
- **`AfSegmented`**: one choice of 2 to 4 options, drawn as an inset track whose chosen option is tinted with the
  accent and carries a check mark (`role="radiogroup"`, one tab stop, arrows / Home / End choose and move focus;
  fewer than 2 or more than 4 options throws). `afSegmentedMove()` and `afSegmentedTabStop()` are its keyboard rule.
- **Buttons that look like buttons** (`theme.css`): `af-btn` with `--primary` (filled with the theme's accent, the
  most vivid thing on a form), `--secondary` (raised), `--quiet` and `--danger`, each with an icon, hover, pressed
  and a visible focus ring, 44 px on a touch screen. From the existing tokens; no new colour, no new token.
- **`ProviderModelPicker` `errorWords`** (optional): the sentences shown when the providers, the models or the
  Gateway's default cannot be read, each with `{reason}`. Absent = the "#FALLBACK … discovery failed" lines as before.
- **The automation words file** gains `edit.first_run_after_save`, `edit.task_required`, `edit.title_required`,
  `edit.model_errors.{providers, models, default}` and `groups.remember_failed`. Clients that vendor it re-copy it.
- **Tools reader for hosts**: `automationToolChoice()`, `automationToolModes(catalog, definition, all?)` (listed tools
  as listed, unmentioned = Ask, not among the automation's tools = Off), `namedToolPolicyOf()`,
  `namedToolPolicyFromModes()`, `toolsOnOf()`, `perToolRevise()`; type `AutomationNamedToolPolicy`
  (`definition.policy.tool_policy`; `AutomationPolicyInput.tool_policy` takes `null` to remove it).
- **A run's trigger and answer ARE the shared chat message** (`AutomationPanel` `turnChrome="card"`, set by
  panel-chat's `AutomationPanelWithMarkdown`, which hosts now mount): the time is inside each card (the reader's zone
  and locale), the answer has the speaker when the host passes its voice props (`messageProps`), copy and Markdown
  are the card's, the run's files are the card's chips (the trigger's from the run's inputs, the answer's from the
  run's `artifacts`; storage offloads hidden), and a run in progress is the card's working state with the live line
  in its footer. The frame keeps the run line ("Run #21 · run by hand", the automation's time as its tooltip, the
  Context button on it), the status badge, wait forms, the unseen marker, Run details and "Discuss this run".
  `AutomationTurn` gains `chrome`, `ts`, `live`, `artifacts`; the wrapper gains `answerFooter(turn)` and
  `readRunContext`; panel-chat exports `AutomationTurnCard`, `automationTurnMessage()`, `runInputFiles()` and
  `internalArtifactMetadata()`, which now also hides `run_store_offload`, `ledger_effect_offload` and
  `ledger_result_offload`. While the cards' files and pictures load, the opening holds its place
  (`OPENING_HOLD_MS`). Without `turnChrome` the panel renders exactly as before.
- **The run Context view is panel-chat's** (`RunContextDialog`, `RunContextBody`, `runContextView()`, moved from
  AbstractObserver): the earlier runs carried in are chat cards labelled by their run ("The task · Run #3", from the
  message's own `metadata.run_id`), the history window's "older messages were left out" marker is shown, the raw
  inputs are the chat's `JsonViewer`.
- **`AfFoldToggle`**: the kit's one fold header (chevron, `aria-expanded`, `aria-controls`), wrapped by
  `AutomationGroupFold` and by hosts' list disclosures. `AfChipButton` takes `action` (`data-action`).
- New words in `automation_edit_words.json`: `run.working`, `header.*` (the header's chips, Files, Workspaces,
  Details, the archived line) and `context.left_out`, `context.run_label`.

### Changed

- **A failed run that has an answer shows the answer, nothing more**: `AutomationChat` no longer
  appends the row's `failure.message` under it (for these runs the gateway's generic "The run
  finished without success and gave no reason.", which contradicted the answer). The failure sentence
  is the message only when the run has no answer text; both are at the card's error level.
- **Touch targets in an automation's view**: the run footer's Context, "The message that was sent"
  and the host's links are 44 px rows on a touch screen, and `.af-auto__btn` reaches 44 px there
  again (its `af-btn` alias rule, later in `theme.css`, held it at 36 px). Context (41 px) and the
  header's icon-only action buttons in a narrow pane (Edit, Details, Archive…: 36 px) are 44 px wide
  as well. In a narrow pane the header's controls stay on ONE row, each at least 44 px on a touch screen: the Active
  switch shows its state alone (its label stays its accessible name; the status pill says it in
  words), the row's gap is 4 px, the buttons keep their size (a wrapped one no longer stretches
  across the card), and Run now / Stop take the room left, showing their icon alone when the room is
  too small for their words (their name stays as aria-label; the tooltip is their hint).
- **A side read that fails shows nothing on an automation's message** (operator 2026-11-28: a run the
  gateway no longer has is not an error a person can act on): `AutomationChat` shows no file chips
  for a run whose inputs cannot be read, and its messages carry no `runId`, so the shared chat's own
  attachment check (which says "Message attachments could not be checked" for ordinary
  conversations, unchanged) never runs on them.
- **`AutomationHeader`** has three rows (title + state; the buttons on their own row; the parameter
  chips) instead of buttons beside the title and a task paragraph. The task is the Task chip; the runs
  and attention chips are gone (not parameters). `AutomationPanel` keeps working unchanged otherwise:
  it stays for hosts on a frozen snapshot (AbstractCode web); new hosts mount `AutomationHeaderCard` +
  `AutomationChat`.

- **The automation Edit form is redone** (`AutomationReviseForm`, now in `AutomationEditForm.tsx`; same name, same
  props, plus new optional ones). Sections as cards, in this order: What it does (Title, Task, Flow) · Model ·
  Schedule · Memory · Tools · Results, each an icon, a title and at most one hint. Fields are inset, choices are a
  switch, an `AfSegmented` or a select (no bare radio lists or checkboxes), actions are `af-btn` buttons; the action
  bar sticks to the bottom of the form (the apply note, then Cancel and **Save changes**, which fill the width on a
  phone). Save is disabled until something changed; Cancel, Escape or × with changes ask "Discard your changes?" —
  **Keep editing** / **Discard changes**. From the panel's Edit button the form opens in the kit's modal (about
  820 px, blurred backdrop, a full-screen sheet on a phone; a backdrop click does not close it) and a refused save
  is said inside it; `presentation="inline"` (the default) keeps it where a host puts it, as AbstractCode's Workflow
  panel does (`heading={null}`, no `onCancel`, `submitLabel="Save"`). Hosts can hold Title and Task themselves
  (`title` / `onTitleChange`, `task` / `onTaskChange`) and say they have a change of their own (`hostChanged`).
- **Schedule in Edit**: the kind is a select (Repeat · Daily · Weekly · Monthly; never Once), so an interval
  automation can become "every day at 08:00" and back. A change of kind writes `schedule@2` with the new rule and the
  kept `time_zone`, `count` and `until`, never `start_at` or `anchor` (`reviseChanges`); the line under it is the
  Gateway's preview of what the save writes ("First run: one interval after you save." for Repeat). The kind control
  and the Every fields are extracted (`AfScheduleKind`, `AfEveryFields`) and shared with `AfScheduleDialog`, which
  renders exactly as before. Labels no longer say "(UTC)".
- **Tools in Edit**: one choice — Run without asking · Ask before each · Choose per tool (with the host's
  `toolCatalog`: the kit's `ToolModeEditor`). The first two write only `policy.tool_approval` and remove a named
  `policy.tool_policy`; Choose per tool writes the named policy, `tool_approval` "ask" when any tool asks, and the
  tool lists when a tool was turned off or on; untouched writes nothing. The Edit form no longer reads
  `availableTools` (the "Select · N of M" list; the prop is gone from the form, and the panel's is no longer read);
  `AutomationPanel` passes its new `toolCatalog` prop down.
- **Memory in Edit** is the switch "Builds on earlier runs" with "Reads up to (tokens of its earlier runs)".
- **A flow that is not installed** (`summary.flow_missing`, whatever the status) reads "(not installed)" in the Flow
  field, the section says "This flow is no longer installed. Choose another one to save.", and Save stays disabled
  until another flow is chosen (`AutomationWorkflowPicker` `currentSuffix`).
- `reviseChanges` says "Title is required." / "Task is required." from the words file (same sentences), and so
  the interval and check-interval errors (`edit.interval_invalid`, `edit.check_interval_min`).
- **Review fixes (gate 3).** The live line never throws: a `live` the kit cannot word (an unknown state, a tool
  state without its call, an unreadable `started_at`) reads "Running" as without one. "Waiting to retry (attempt
  N)" and the header's "Now" show the served attempt (the runtime already stores the one about to run; it read one
  too high). A disabled Save stays a filled accent button, dimmed. Focus rings in the form are `--info`. Escape in
  the tools search box clears it (`ToolModeEditor`) and never reaches the form; after **Keep editing** focus
  returns to Cancel. The "not installed" note goes once another flow is chosen, and says only "This flow is no
  longer installed." without a flow picker. A mail check without a stored interval starts on the email default
  and sends what is set. "Choose per tool" on an automation without a tool list (it runs its flow's own tools,
  which no host can read) starts from the Gateway's defaults and says "Choosing per tool replaces the flow's own
  tools with this selection."; the editor is driven as the automation's layer over the Gateway's modes, so its
  "Default" chips are true. The Details card reads "Choose per tool" for a named policy. Plain words: the memory
  budget's hint, the picker's labels (`ProviderModelPicker` `optionsLabel`), "runs only when someone presses Run
  now" for a manual automation. The three-way tools choice stays one connected row on a phone.
- **Words file**: added `edit.flow_not_installed_short`, `edit.no_schedule_manual`, `edit.tools_replace_flow`,
  `edit.interval_invalid`, `edit.check_interval_min`, `edit.fields.memory_budget_hint`; removed
  `failed.reason_prefix` (unused: the Gateway serves a whole sentence).
- **A run reads as its trigger, then its response, once** (operator 2026-11-27: the Observer showed a run's answer
  twice). A run's `notify` whose text (its body, else its title) is the answer's, both trimmed and compared exactly,
  is no longer drawn above the answer: it is a delivery fact (the "Notified" badge stays). A notify that differs, or
  one on a run with no answer, shows AFTER the answer, labelled "The message that was sent" (`notifyShown(row)`;
  words `run.notify_sent`).
- **A run's context, one way to look.** `AutomationPanel` takes an optional `onOpenContext({runId, index})`: each
  run's trigger turn then shows ONE **Context** button (a quiet `af-btn` with an icon, called with the run's own id)
  and no "What the agent received". Hosts that do not pass it are unchanged. Words `context.*` (the button and the
  host's view of what a run was given: `button`, `button_hint`, `title`, `loading`, `failed`, `builds_on`,
  `builds_on_no_numbers`, `starts_fresh`, `count_differs`, `instructions`, `system`, `context_task`, `earlier`,
  `from_task`, `from_answer`, `trigger`, `details`, `model`, `tools`, `no_tools`, `raw`).
- **A run in progress is said once**: with its live line shown, the "Running…" placeholder under it is gone.
- **The failed note no longer tells the person that restarting is their job** (operator 2026-11-28: "only a user
  decides when an automation is started, paused, stopped or archived"; the Gateway now restarts a stopped automation
  by itself right after the tick that failed and when it starts; this notice shows when that did not work):
  `failed.explain` reads "This automation hit a problem and has not restarted by itself. You can restart it now.",
  and a stopped automation shows it, with its **Restart** button, then the Gateway's `failed_reason` (now a plain
  fact: "It stopped on 7 Nov while starting run #38.") on its own line (`AutomationNotice.reason`). The explanation
  and the button go together: `automationFailedNote()` gives it only when `automationControls().resume.enabled`, and
  `AutomationNoticeLine` (which now returns null when it has nothing to say) drops it when the host passes no
  `onAction`. Without the button the served reason alone.
- **A title has no length limit** (the runtime accepts any). The Edit form, `reviseChanges` and the create dialog
  (`AfScheduleDialog`, `buildCreateRequest`) no longer cap it at 120 characters: an automation whose stored title is
  longer opened as "changed" with Save enabled and could not be saved ("Title is at most 120 characters."). The
  default title (the task's first line) is still cut at 120. Word `edit.title_too_long` removed.
- **"Load earlier runs" stays put while the rows above settle**: after the restore, the anchor row is re-applied
  from a `ResizeObserver` on the run list until the person scrolls (wheel, touch, a key, a press on the scroll area)
  or `EARLIER_HOLD_MS` (1 s) has passed (the view drifted by the late height of the rows just added).
- `AutomationGroupFold`'s toggle has its own type size (`--font-size-sm`): "Failed · 1" no longer takes the host's
  font size. On a phone, the three-way tools choice keeps each check mark beside its label on one line (the label a
  step smaller, wrapping under itself).

- **One header, no folds** (`AutomationHeader`): line 1 the title, the state and the buttons — the Active switch, ONE
  Run now / Stop button (Stop while a run is in progress; Run now filled as the primary), Edit, Details, Archive,
  each with an icon and a tooltip, no "⋯" menu (on a narrow pane Edit, Details and Archive show their icon only);
  line 2 the task in at most two lines; line 3 one row of chips (`AfChip`, one height, an icon each, the whole fact
  in the tooltip): flow, when, next run (relative; the date in the tooltip), runs, memory, model (when chosen),
  attention (warning, when non-zero), Files, and the host's chip (`headerChip`). The reason line shows only what a
  person can act on (failed, paused with a reason, archived); why a button is disabled is its tooltip and its
  `aria-describedby`, no longer a visible line ("Nothing is running" is gone with the separate Stop button). The
  "Details" fold is a button opening the kit's modal (`AutomationDetailsDialog` around `AutomationDefinitionBlock`,
  now a plain list: the flow with its version, the exact trigger configuration, tools, results and recipients,
  retries, folder, the workspaces rule, revision). No longer shown: "Attention: nothing new", "Runs: 21", the
  Context sentence, "Now", the paused hint line.
- **One button vocabulary**: `af-auto__btn` (+ `--primary`, `--danger`, `--quiet`) is an alias of `af-btn` (plain =
  `--secondary`): every button of the panel, its header, a run row and the Edit form looks the same.
- **The create dialog's schedule kind is the Edit form's select** (`AfScheduleKind`, six kinds: never a radio row);
  the control has no radio presentation any more.

### Removed

- `readReviseForm()` (the old form's reader of uncontrolled fields; the form is controlled now).
- `AfScheduleKind` `presentation="radios"`.

## 0.10.25 - 2026-11-25

Packages: `@abstractframework/ui-kit` 0.9.30 (from 0.9.29). Other packages retain their versions. AbstractCode web picks
it up when it re-syncs its session-card snapshot (`npm run sync:sessions`).

### Added

- **A conversation card can be renamed in place.** `SessionCard` takes an optional `onRename(title)`. With it, a
  Rename action (before archive, shown like it on hover and keyboard focus, a visible 44 px target on touch) and a
  plain F2 on the row swap the title for a one-line input outside the open button: prefilled with the title cut to
  120 characters and selected, `maxLength` 120, `dir="auto"`, labelled "Rename conversation", described by the row's
  counts. Enter calls `onRename` with the trimmed text, at most 120 characters (never for an unchanged name; `""`
  asks the host to clear it; not while an input method composes; a held Enter repeats nothing), Escape and blur
  cancel. While the returned promise is pending the input is read-only and keeps focus; a refusal keeps the typed
  text in the open input for the host's error and a retry. Focus returns to the row (or the input after a refusal)
  only when it is still in the editor, never from where the person went meanwhile. Two more optional props:
  `onRenameEditingChange(editing)` (the editor opened, or closed after any pending save) and `renameErrorId` (the
  host's error element describes the input, `aria-invalid`). Nothing inside the editor opens, archives or reaches a
  list's key handler. Without `onRename` the card's markup is unchanged (checked against the published 0.9.29 build's
  markup, rendered in UTC); the browser check `ui-kit/scripts/check_session_card_rename_browser.mjs` drives every
  case.

## 0.10.24 - 2026-11-24

Packages: `@abstractframework/ui-kit` 0.9.29 (from 0.9.28). Other packages retain their versions. Apps that list
automations with the kit client (AbstractCode web, AbstractObserver) pick it up when they are rebuilt on it.

### Fixed

- **A signed-out app says "sign in", not "an unexpected answer".** `createAutomationsClient()` / `parseApiError()`
  read a 401 without the automation error envelope as `unauthorized` (the panel's "Sign in to the gateway to manage
  automations."), with the refusal's own sentence as the message. Those 401s come from in front of the Gateway's
  automation routes: the app server's proxy without a session (`{"detail": "Gateway sign-in required"}`) and the
  Gateway's `/apps/<id>/` mount once the app's session ended (`{"reason": "app_sign_in_required", ...}`; a password
  change ends every other session of the account). They used to read "The gateway gave an unexpected answer. The
  gateway answered HTTP 401 without an automation error envelope." in AbstractCode's Automations list. Any other
  status without the envelope is still `invalid_response`.

## 0.10.23 - 2026-11-18

Packages: `@abstractframework/panel-chat` 0.9.15 (from 0.9.14; still needs `@abstractframework/ui-kit` `^0.9.28`).
Other packages retain their versions. Apps that vendor panel-chat (`src/vendor/abstractchat`) re-sync from the 0.9.15
build.

### Changed

- **A picture attached to a message shows as itself.** An attachment whose metadata `content_type` is a raster image
  (`image/*`, not SVG) shows as a thumbnail of at most 320 x 240 instead of the paperclip chip; clicking it, or
  pressing Enter on it, opens the same preview. Its bytes load only when the message is near the viewport, through
  the host's `artifactFetch` like every attachment read. Other files keep the chip, and so does a picture whose
  thumbnail cannot be loaded. New export: `artifactIsPicture(meta)`.
- **The preview shows a picture at its real size.** The attachment preview shows a picture one image pixel per CSS
  pixel: the dialog takes the picture's size up to the window, and a larger picture scrolls inside it instead of
  being scaled down.

## 0.10.22 - 2026-11-14

Packages: `@abstractframework/panel-chat` 0.9.14 (from 0.9.13; still needs `@abstractframework/ui-kit` `^0.9.28`).
Other packages retain their versions. Apps that vendor panel-chat (`src/vendor/abstractchat`) re-sync from the 0.9.14
build.

### Added

- **A resolved question shows under the reply.** When an entity's reply resolves one of its questions, AbstractRuntime
  serves the turn notice `{kind: "question_resolved", record_id: <the question's graph id>, title: <its title>}`.
  Its badge reads "question resolved: <title>" on one line (a long title is cut with an ellipsis and shows whole on
  hover); a click opens it through the card's `onNoticeOpen`, by its `record_id`, like every badge. A private one
  (`title: ""`, `visibility: "private"`) reads "a question resolved (private)". `ChatNoticeKind` and
  `CHAT_NOTICE_KINDS` gain `"question_resolved"`; `ChatNoticeView.fullTitle`;
  `CHAT_NOTICE_WORDS.privateQuestionResolved` / `privateQuestionNote`.

### Fixed

- **A reply that is starting no longer shows an empty bubble.** A live reply with no words and no media yet shows
  the three working dots in its body, named by what it waits for (`live.label`, e.g. "answering"; default
  "Working"). The conversation entry the apps vendor exports `WorkingDots`.
- **Long conversations with mentions stay light.** A message's mention chips are made once per text, not again on
  every re-render (each streamed frame re-renders the thread).

## 0.10.21 - 2026-11-10

Packages: `@abstractframework/panel-chat` 0.9.13 (from 0.9.12; still needs `@abstractframework/ui-kit` `^0.9.28`).
Other packages retain their versions. Apps that vendor panel-chat (`src/vendor/abstractchat`) re-sync from the 0.9.13
build.

### Added

- **A name you mention shows in the conversation the way it did while you typed** (operator 2026-11-10). A sent
  message that names an entity or an agent with `@` shows each name as the same chip as in the composer: the
  entity's orb (or the agent's mark) and the name, in your own message and in a reply that names someone. Hosts set
  `ChatMessage.mentions` to what the send carried (`{id, name, kind, index, start}`, `avatar` optional); each chip
  is placed by its `start` in the text, never by looking for "@". A mention without a valid `start` keeps its plain
  words and is logged once as `#SEAM` in the console. Copying the message, reading it aloud and exporting it keep
  the plain "@Name" words. New exports: `ChatMentionChip`, `mentionChipFace`, `messageMentionsPlaced`, type
  `ChatMessageMention`.
- **Rest on a name to see its card.** With the new card prop `renderMentionCard(mention)` (through `messageProps`
  on `ChatThread` / `WorkflowChat`), resting the pointer on a name chip for 0.15 s, or tabbing to it, opens the
  app's card for that name (for example the kit's `EntityCard`) in a small popover below the chip that stays
  inside the screen, a phone's included. It closes when the pointer leaves the chip and the card, when the focus
  leaves, or on Escape. A name the app has no card for shows nothing. New exports: `MENTION_CARD_REST_MS`,
  `mentionCardPlacement`; the conversation entry the apps vendor also exports `ChatMentionChip`,
  `MENTION_CARD_REST_MS` and type `ChatMessageMention`.

### Changed

- **No more "… will read this conversation's history" suggestion.** The operator removed the composer's note rows
  ("The agent stays out of this message.", "Castor will read this conversation's history."). The kit never wrote
  them: apps pass them through `mentionNotice` and `mentionStatus`, which stay for other sentences. The docs no
  longer suggest the history line.

## 0.10.20 - 2026-11-10

Packages: `@abstractframework/ui-kit` 0.9.28 (from 0.9.27) and `@abstractframework/panel-chat` 0.9.12 (from 0.9.11;
its `@abstractframework/ui-kit` range is now `^0.9.28`). Other packages retain their versions. Apps that vendor
panel-chat (`src/vendor/abstractchat`) re-sync from the 0.9.12 build.

### Added

- **ui-kit `EntityCard`: Watch, Retry and Resume on the card** (operator, second test round
  2026-11-10: "watch" must be a clear button, it is how a person starts the discussion with an
  entity; a failure never leaves him hanging; a stopped entity offers Resume on the card). New props
  fed by the host from what AbstractGateway serves: `life` (`GET /entities/{name}/life_state`:
  `{phase, stopped, sentence, blocked: {code, sentence, action}}`), `loop` (`GET /entities/{name}/loop`:
  `{stopped_by, note, updated_at}`), and the callbacks `onWatch`, `onRetry`, `onResume`; `pending`
  (the act in flight: "Retrying…", "Resuming…", "Opening…", every act waits) and `notice`
  (`{text, refused?}`: the last act's answer, the gateway's refusal as an alert). "Watch" is a primary
  button in the head band, beside the head (never inside its link), while the entity is not stopped.
  A served `blocked` draws a warning box under the head: `blocked.sentence`, then for `loop_crashed`
  the reason (the loop's served note, else "Stopped after repeated failures (Aug 1); memory
  intact." when the loop stopped itself) and "Retry" when `blocked.action == "retry"`. Stopped draws a
  quiet box: the served sentence and "Resume". Given a `life`, its box replaces the tile's warning.
  Pure helpers `entityCardActs`, `entityCardActName`, `entityFailuresWords`, `ENTITY_CARD_ACT_WORDS`;
  types `EntityCardLife`, `EntityCardLoop`, `EntityCardAct`, `EntityCardActsView`,
  `EntityCardNotice`. Kit tokens only; 44 px touch targets on coarse pointers. Checks:
  `scripts/check_entity_card.mjs` (the view, the markup of each state, in flight, answers, each
  button's callback; 15 mutants red) and `npm run test:entity-card:browser` (the acts page
  `examples/entity_cards.html?acts` at 1440 and 400 px: Watch inside the head band, Retry beside
  the reason, Resume, clicks, in flight, refused). Docs: `docs/entity-card.md`.
- **ui-kit `EntityCard`: review round 2b fixes** (2026-11-10). An idle entity (`now.phase: "idle"`,
  served by the tile for an awake entity with nothing of its own running) reads "Awake" on the head
  and in its accessible name (it was a lone dot); `EntityTilePhase` gains `"idle"`. An act in flight
  waits with `aria-disabled` and no click handler instead of `disabled`, so keyboard focus stays on
  the pressed Retry or Resume. The kit's own words on the box carry no pronoun ("Stopped after
  repeated failures (Nov 10); memory intact.", tooltips "Open the page: watch and talk.", "Start own
  time again.", "Resume: back awake and open to visits. Own time waits for your grant."): the served
  sentence is the only one with one. Checks: `check_entity_card.mjs` (idle words and head, no pronoun,
  aria-disabled never disabled, a waiting act has no handler; 9 mutants red),
  `check_entity_card_browser.mjs` (focus stays on Retry in flight and once answered).

### Changed

- **panel-chat: an `@` mention is a chip INSIDE the sentence** (operator, second test round 2026-11-10:
  the chips above the text were "terrible visually and not the inline in text I was requesting"). A pick
  now puts the chip where the typed `@cas` was ("Hi @Castor how are you doing ?"): its name on an accent
  pill with the entity's orb (or the agent's mark) over the `@`, no ×. The field stays a `<textarea>`
  (native typing, IME, undo, paste as plain text, Enter / Shift+Enter, mobile keyboards, auto-grow and
  max height unchanged): while chips are in the text its glyphs are transparent and a pointer-transparent
  mirror over it, laid out with the field's own text styles, draws the same words with each chip in
  place. Backspace just after a chip (Delete just before) removes it whole; typing over a selection
  that cuts into one removes it; deleting a letter inside one turns it to plain text; the caret steps
  over a chip and a selection takes it whole; undo and redo bring the chip back with its words; a copy
  holding chips pastes back as chips (`MENTION_CLIPBOARD_TYPE` beside the plain text), while plain
  text, "@castor" included, is never read as a mention. The field's description names each chip
  ("mention: Castor"). The host's notices (first use, `mentionStatus`, `mentionsUnavailable`) stay
  above the field. **Serialization:** `text` is the message as shown, each chip written as `@` + its name;
  `mentions` are the chips in text order, `{id, name, kind, index, start}`, `index` 0, 1, … (the
  gateway's `mention_index`, unchanged) and `start` the UTF-16 offset of its "@Name" in `text`
  (new). `ChatMention` carries `start` (where the chip sits in the composer's text); a chip whose
  "@Name" is not at its `start` is neither drawn nor sent, so a draft the host clears and restores
  (a failed send) gets its chips back. `WorkflowChat` sends the chips in the draft. New pure helpers:
  `mentionsInText`, `mentionsAfterEdit`, `mentionEditSpan`, `mentionsWithInserted`, `mentionPickEdit`,
  `mentionAtCaret`, `mentionSelection`, `mentionClipboard`, `mentionsFromClipboard`, `mentionText`,
  `mentionEnd`. The removable chips above the field (`.pc-mention-chips`, `AfChip` with Remove) are
  gone; the notices sit in `.pc-mention-notices`. Checks: `check_mentions.mjs` (215: the pure rules,
  the composer in the hook harness) and the optional `check_inline_mentions_browser.mjs` (Chromium and
  WebKit, desktop and 400 px: pick, typing around, two chips, a chip at the end, removal, undo/redo,
  caret, copy/paste, IME, the send, a restored draft, and the mirror's words compared pixel for pixel
  with the field's, wrapped and scrolled).

## 0.10.19 - 2026-11-10

Packages: `@abstractframework/panel-chat` 0.9.11 (from 0.9.10; its `@abstractframework/ui-kit` range stays
`^0.9.27`). `@abstractframework/ui-kit` stays 0.9.27; other packages retain their versions. Apps that vendor
panel-chat (`src/vendor/abstractchat`) re-sync from the 0.9.11 build.

### Added

- **panel-chat: what a reply kept, as badges under its words** (AbstractRuntime 09cbad7, turn notices). The runtime
  serves an entity's reply without its bracket markers ("[kept in diary - …]", "[learned: "…"]") and, beside it,
  `notices: [{kind: "diary"|"question"|"lesson"|"interest"|"realization", record_id, title, text?, visibility?,
  staged?}]`. `ChatMessage.notices` takes them and `ChatMessageCard` shows one badge per notice under the reply text
  (`ChatNoticeBadges`): the kind's icon and word, then the title; "private diary entry" for a private one (no words);
  an untitled one shows the first words of its text (never cut in the string); a staged one (formed at the visit's
  close, `record_id` null) reads "forming…". A click goes to the host (`onNoticeOpen(notice, message)`, e.g. the
  record's detail by `record_id`; return `false` when nothing opened); without it the badge opens a small panel with
  the title and the words, whole, brought into view inside the thread (never by scrolling the page). Keyboard
  reachable, wraps at phone width, kit tokens. Hint and caption cards show no badges. `projectReplayView` carries a view answer message's `notices` (`ReplayViewMessage.notices`), and
  `WorkflowSessionController` a session turn row's and a ledger ANSWER_USER payload's, so apps that render the
  replay view through the kit show the badges with no host change. Pure helpers `chatNoticesOf` (only objects with a
  `kind`: a list of plain strings, the operator's log, is not notices) and `chatNoticeView`; `CHAT_NOTICE_WORDS`;
  types `ChatNotice`, `ChatNoticeKind`, `ChatNoticeView`, `ChatNoticeBadgesProps` (package and the vendored
  `conversation` entry); `CHAT_NOTICE_KINDS` (package entry only). The kit reads no marker out of text. A notice
  served twice shows one badge, the first (the same `record_id`; without one, the same kind and title, or the same
  words when untitled); a notice that names nothing (no record, no title, no words, neither private nor forming)
  shows no badge, and a reply whose notices are all empty shows no row. A badge's accessible name is words only:
  "(forming)" without the ellipsis glyph (`CHAT_NOTICE_WORDS.stagedSpoken`; the badge still reads "forming…"), his
  line breaks read as spaces. Check: `scripts/check_notices.mjs` (in `npm test`, 92 checks; 28 mutants red).
  `transcript.css` regenerated (the badges are in the transcript slice).

## 0.10.18 - 2026-11-09

Packages: `@abstractframework/ui-kit` 0.9.27 (from 0.9.26) and `@abstractframework/panel-chat` 0.9.10 (from 0.9.9;
its `@abstractframework/ui-kit` range is now `^0.9.27`). Other packages retain their versions. Apps that vendor
panel-chat (`src/vendor/abstractchat`) re-sync from the 0.9.10 build.

### Added

- **ui-kit: `IterationLimitField`, one shared "Iteration limit" control for every app** (operator 2026-11-08). A number
  input (min 1) whose empty state names what applies: "Gateway default (12)" when the gateway stores
  `agents.max_iterations`, "Workflow default" when it does not, "Gateway default" on a gateway that does not say. A
  value that is not a whole number of 1 or more gets a plain sentence (`aria-invalid`); past the gateway's
  `warn_above` (200) a warning line, never a refusal; "Use default" clears it; with the last start's `limits` receipt
  (`applied`) it says which limit that run got ("Last run: 12 iterations (gateway default)."). An app passes its own
  field class (`className`) for the same look as its other fields. Helpers: `iterationLimitDefaultFrom(discovery)`
  reads `capabilities.agent_limits.max_iterations`, `iterationLimitFromInput(value)` is what to send as
  `input_data._limits.max_iterations`, `iterationLimitProblem`, `iterationLimitDefaultLabel`,
  `iterationLimitAppliedText`; types `IterationLimitValue`, `IterationLimitDefault`, `IterationLimitApplied`. Check:
  `scripts/check_iteration_limit_field.mjs` (in `npm test`). With gateways that serve the framework default (50,
  AbstractRuntime `DEFAULT_MAX_ITERATIONS`) the empty state reads "Gateway default (50)" and a start without a value
  reads "Last run: 50 iterations (default)."; the kit carries no copy of the number.
- **`@` mentions in the composer ("@entity from any chat window").** `ChatComposer` and `WorkflowChat` take
  `mentionCandidates(query)`: typing `@` opens a list of the names the host returns (keyboard: arrows,
  Enter/Tab to pick, Escape to close; pointer too; full width on a phone). A pick becomes a removable chip bound to
  that name, never editable text; an `@` that was not picked stays plain text (the kit never reads `@` out of the
  text). `ChatComposer.onSend` and `WorkflowChat.onSend(draft, ctx)` carry the picks as
  `mentions: [{id, name, kind, index}]` in pick order (`index` = the gateway's `mention_index`); the chips clear
  when the send succeeds and stay when it fails. `mentionNotice(candidate)` gives the sentence shown the first
  time a name is picked in a conversation (`mentionSessionKey`), e.g. "Castor will read this conversation's
  history"; `mentionStatus` shows the host's sentence about the last send ("Castor is in another
  conversation."); `mentionsUnavailable` shows the host's sentence instead of names on a gateway without the
  mentions route. Without `mentionCandidates` the composer is exactly as before. Steers carry the mentions too
  (`onSteer(text, mode, {mentions})`). Pure helpers exported: `mentionTriggerAt`, `applyMentionPick`,
  `addMention`, `removeMention`, `mentionSendPayload`, `usableCandidates`.
- **The left bubble says who answered.** `ChatMessage.author` takes the gateway's turn author
  (`{kind: "entity"|"agent"|"person", name, entity_id, identity_ref, avatar: {style, color}}`, nulls kept): an
  assistant message shows the author's mark (an entity's orb drawn by the kit's `ActivityAvatar` in its colour, or
  its initial disc without a design; the agent's mark), its name and a small "entity"/"agent" tag. With no author
  (an older gateway) the card is byte-for-byte today's (pinned by a fixture captured before the change); user
  bubbles ignore it. The replay projection passes `author` through from the view's messages. New exports:
  `ChatAuthor`, `chatAuthorOf`, `chatAuthorView`, `ChatAuthorMark` (also in the vendored `conversation` entry).
- Checks: `scripts/check_mentions.mjs` (in `npm test`, 119 checks, 18 mutants red) and the optional
  `scripts/check_mentions_browser.mjs` (desktop and 400 px, dark and light; `--shots <dir>`).

### Fixed

- **Mentions, client review 2026-11-09.** A send whose mentions stopped partway (an entity could not answer)
  keeps ONLY the chips not answered: the host names them as `unsentMentions` on what `onSend`/`onSteer` resolves or
  rejects with (`mentionsStoppedError(sentence, unsent)`); a failure naming none still keeps every chip, and a steer
  that resolves naming them keeps the words too (the host's status line says why). A chip
  picked while a send is in flight is no longer wiped when that send ends (only the send's own chips go). Enter
  while the `@` list still reads "Looking for names…" waits instead of sending the typed `@…` as text. A name
  already picked is not offered again ("Already mentioned."). While `mentionsUnavailable` is set, chips picked
  earlier are not sent. At phone width the `@` list spans the composer. New pure helpers for hosts:
  `mentionResend(pending, text, mentions)` (a resend of the same words asks only those chips, first index kept,
  never a new turn), `uniqueMentions`, `unsentMentionsOf`, `mentionsStoppedError`; also in the `conversation` entry
  (`mentionsAfterSend`, the composer's own chip rule, is in the package entry only).
  Checks: `check_mentions.mjs` 157 checks (11 new mutants red), the browser check asserts the 400 px list width.

## 0.10.17 - 2026-11-08 (local build, not published)

Packages: `@abstractframework/panel-chat` 0.9.9 (from 0.9.8). Other packages retain their versions (ui-kit 0.9.25).

### Changed

- **The run status never shows this client's connection.** It says what the gateway's view last said ("Approval
  needed", "Working", …) and keeps it unchanged while the page cannot reach the gateway; it no longer reads
  "Reconnecting" or "Disconnected".
- **Trouble reaching the gateway is a notice of its own, with Retry now and Stop retrying.** The controller's
  snapshot carries `unreachable` (`reason`, `retrying`, `since`) instead of putting the fault in `error`;
  `retryNow()` reconnects at once (reading the view again first) and `stopRetrying()` pauses the automatic attempts
  until Retry now. It still never gives up on its own, backs off to 30 seconds, and waits while the tab is hidden.

## 0.10.16 - 2026-11-08 (local build, not published)

Packages: `@abstractframework/panel-chat` 0.9.8 (from 0.9.7). Other packages retain their versions (ui-kit 0.9.25).

### Fixed

- **A conversation reconnects after its server comes back, and shows what happened while it was away.** The live
  streams of a running conversation gave up after five quick reconnects (about three seconds) and read
  "Disconnected": a restart of the app server or the gateway under an open page left it stale, and an approval
  raised afterwards was never shown. They now keep trying while the run is live, backing off to one attempt every
  30 seconds (a hidden tab waits until it is shown), with the state "reconnecting" and the fault meanwhile. Every
  reconnection reads the conversation's whole view again first, so a question or an approval raised during the gap
  appears as soon as the server is back, and the conversation reads as connected again from that read (a quiet live
  stream can take seconds to answer).

## 0.10.15 - 2026-11-08 (local build, not published)

Packages: `@abstractframework/panel-chat` 0.9.7 (from 0.9.6). Other packages retain their versions (ui-kit 0.9.25).

### Fixed

- **An event wait reads "Waiting for an event" again, with its manual event form.** Since the conversation renders
  from the replay view (panel-chat 0.6.0, 2026-10-28), an event wait with no prompt or choices (the runtime classes
  it a machine `signal`: the view serves no interaction for it) read "Working" and the host's "Waiting for an event"
  card with "Event data (JSON)" / "Send event" was unreachable. The projection now presents an open `signal` wait on
  a canonical `evt:` key as that wait (`replaySignalWait`): the run status says "Waiting for an event" and
  `presentInteraction` offers the form, routing the event from the key and the run (no command is invented). The
  runtime's classification is unchanged.
- **A tools-only turn shows its statistics again.** The turn's chips ("1 tool · 1 file changed", tokens, time) rode
  only on the run's final message; a workflow that ends after its tools has none, so they were gone. They now sit
  under the turn's tool group when that group is the turn's last item (`ToolActivityGroup` `statistics`, the shared
  `ChatStatsRow`).

## 0.10.14 - 2026-11-08 (local build, not published)

Packages: `@abstractframework/ui-kit` 0.9.25 (from 0.9.24). Other packages retain their published versions.

### Added

- **`EntityCard attention="marker"`**: the card's one trouble ("Its own time stopped after repeated failures
  (Aug 1)") as a small warning ring on the "now" line instead of the boxed note — its sentence whole in the ring's
  tooltip and in the head's accessible name. A strip of compact cards keeps one height (Observer's Board,
  operator 2026-11-08: "remove that warning, so that all cards have the same (smaller) height"). The default stays
  `"note"`; the full card is unchanged.

## 0.10.13 - 2026-11-08 (local build, not published)

Packages: `@abstractframework/panel-chat` 0.9.6 (from 0.9.5, rebuilt on the kit), `@abstractframework/ui-kit` 0.9.24 (from 0.9.23). Other packages retain their published versions.

### Fixed

- **Read aloud off also releases a paused reply's player.** A reply the person paused is dropped (Play speaks it
  again) and its player closes; before, it stayed open until resumed or stopped.

### Corrected (0.10.12 overclaimed)

- "Read aloud off really releases" held for a loading or an idle reply, not for a paused one (fixed above). A reply
  already speaking still finishes before its player closes.

## 0.10.12 - 2026-11-08 (local build, not published)

Packages: `@abstractframework/panel-chat` 0.9.5 (from 0.9.4), `@abstractframework/ui-kit` 0.9.23 (from 0.9.22). Other packages retain their published versions.

### Fixed

- **"Stopping…" at once.** `workflowProgress` says "Stopping…" as soon as this client asks to stop, until the ledger
  proves the stop ("Stopped"); a Stop on a slow gateway no longer looks ignored.
- **No stale tooltip after a state change.** A kit tooltip hides when its anchor's sentence changes while it is shown
  (the composer's Stop became Send after a stop and kept a "Stop" tooltip under a resting pointer).
- **Read aloud off really releases.** A reply whose speech is still loading is not spoken any more and the kept player
  is closed; a reply already speaking finishes, then its player is closed. The Docs assistant's opt-out from keeping a
  player is pinned by `docsVoiceOptions` and a test.
- **Read aloud on a touch screen.** The keep-alive also listens to `touchend` and `click` (on iOS a tap activates the
  page at its end, not on `pointerdown`); one tap opens one player.
- **The speaker Test's failure in Safari** offers Re-open audio, never "pick another output" (no speaker choice there).

### Known limits

- Headphones connected while the model is thinking: Safari cannot start the reply by itself; after 1.5 s it says
  "Audio playback is paused by the browser. Press Play to try again." (unchanged).
- The macOS output switched less than 30 s after the last click or key press: the next reply may be silent with no
  message; Play (after 30 s of silence) or Re-open audio moves it (unchanged).
- A saved speaker that is no longer connected: replies fall back to the system default output without saying so
  (`setSinkId` failures are not reported yet).
- Other apps (Assistant web, Entity, the console islands) still show "Stopped" in their composer until they are
  rebuilt on panel-chat 0.9.3 or later.
- The separate output unit for a rebuilt player relies on WebKit's current behaviour (one output unit per sample rate
  and channel count), not on a web standard.
- The Output device sentence names macOS on iPhone and iPad Safari, and Chrome or Firefox on iOS get the Safari
  sentence (user-agent based).
- A context that takes more than 1 s to close is left closing while the new player starts.
- "Request cancelled." is still shown inside the person's own message after a stop.

## 0.10.11 - 2026-11-08 (local build, not published)

Packages: `@abstractframework/panel-chat` 0.9.4 (from 0.9.3), `@abstractframework/ui-kit` 0.9.22 (from 0.9.21). Other packages retain their published versions.

### Fixed

- **A new reply player starts inside the click that asked for it.** A Play click, **Re-open audio** and, with Read
  aloud on, a click or key press, open the new audio context and ask it to start before anything is awaited (Safari
  counts a click only while it is being handled), then close the old one in the background. The new context uses
  another sample rate than the one it replaces, so WebKit gives it its own output unit while the old one closes.
- **At most one reply player per page stays open, and only for Read aloud.** A player not kept for Read aloud is
  closed once its reply ends (Play opens a new one); the first hook with Read aloud on keeps the page's one player
  (the Docs assistant keeps none); turning Read aloud off releases it.
- **The speaker Test never claims a chime it did not finish.** Starting the output is bounded at 3 s and the chime's
  last note at 2.5 s; either bound reached says "The chime did not finish on this output; pick another output or
  raise the volume." In Safari the success note no longer suggests another output.

### Known limits

- If the devices change while the model is still thinking (headphones connect after Send), Safari cannot start the
  reply without a click: after 1.5 s it says "Audio playback is paused by the browser. Press Play to try again."
- Safari reports no event when the output is switched in macOS Sound settings. A reply less than 30 s after your last
  click or key press plays on the player opened before the switch and may be silent with no message; Play (after
  30 s of silence) or **Re-open audio** moves it to the current output.

## 0.10.10 - 2026-11-07 (local build, not published)

Packages: `@abstractframework/panel-chat` 0.9.3 (from 0.9.2), `@abstractframework/ui-kit` 0.9.21 (from 0.9.20). Other packages retain their published versions.

### Fixed

- **After a stop the composer is idle again** (operator 2026-11-07: "it should not show stopped"). Once a stopped run is
  over the composer shows the microphone and Send, nothing else: the "Stopped" chip in the Stop button's place is gone.
  The outcome belongs to the run status: `workflowProgress` says "Stopped", and for a forced stop its detail is the
  gateway's own text, as recorded.
- **Spoken replies and the speaker Test follow output changes** (operator 2026-11-07, Safari on Bluetooth headphones:
  Read aloud on but nothing read, Play and Test silent until the macOS output was switched away and back). WebKit mixes
  every AudioContext of a page into one output unit, kept while any context lives; `useGatewayVoice` kept its context for
  the life of the page. The reply player is now dropped on `devicechange` (at once when idle, after the reply when busy),
  re-opened by a Play click when it is held back, stale or quiet for 30 s, and by the new **Re-open audio**. With Read
  aloud on (`gatewayVoiceOptions` sets `unlock_on_gesture`), clicks and key presses open the player so a reply arriving
  later can play in Safari; a resume the browser refuses is said after 1.5 s. The speaker Test waits for its last note
  (plus the output's latency) instead of 520 ms, and never says "Chime played" when nothing could play.
- **The Output device control is always usable** (operator: "we should always be able to change that"). It offers
  "Follow the system output (default)", the speakers where the browser can switch them (Chromium; their names after one
  microphone permission), and "Re-open audio". In Safari it says it follows the output chosen in macOS Sound settings.

## 0.10.9 - 2026-11-07

Packages: `@abstractframework/panel-chat` 0.9.2 (from 0.9.1), `@abstractframework/ui-kit` 0.9.20 (from 0.9.19). Other packages retain their published versions.

### Changed

- **The session-policy sentence sits right under the tool group it covers** (operator 2026-11-07: "the italic text must be
  much closer to the tool execution panel, just below in fact"). "Allowed by this chat's policy (set by ...)" was its own
  transcript item, one item gap below the "Tools" panel. It is now a small muted italic note attached to the group, at
  the group's width, with the same sentence. A decision that arrives before its group, or that covers several groups,
  attaches to the first group of its run; a decision with no group in the transcript still shows as its own line.
  The decision message now carries its `runId`. The per-row provenance is unchanged.
- **The composer keeps two buttons at all times** (operator 2026-11-07: "the send button must mutate with a nice animation
  in a stop button icon"). The microphone and one round primary button. Idle it is Send (arrow). While a run is active
  and nothing can be sent it becomes Stop: the arrow turns and fades into a square in about 170 ms (static under reduced
  motion), with a faint red tint on the square. While stopping, the same button spins and is `aria-busy`; the separate
  "Stop" / "Stopping…" text button is gone. With text typed during a run it is Send (Steer / Queue) again, and
  "Guide this run / Queue next turn" is unchanged. The Docs assistant uses the same button. `ChatComposer` takes a
  `stop` prop for this; the `legacy` variant keeps its old Stop button.
- **Session cards no longer shout** (operator 2026-11-07: "the highlight border is much too visible ... this is a
  professional UI"). ui-kit `SessionCard` and the automation card drew a 2 px accent frame for the selected card and a
  full-strength amber or teal border for "Needs you" and new results. The border is now a hairline tinted from the
  theme tokens, the selected card is a soft accent background with a thin accent line, and the state is carried by
  the existing marker and words ("Needs you", the working spinner, the unread count).

## 0.10.8 - 2026-11-07

Packages: `@abstractframework/panel-chat` 0.9.1 (from 0.9.0). Other packages retain their published versions.

### Changed

- **The shared message is the compact one, for every app** (operator 2026-11-07: "we should have a default styling
  with our abstractuic/ so normally things should appear in the same way, unless overridden"). The web Assistant's
  look became the panel-chat default: a light card (16/18 padding, 20 px corners, the 7 px corner cut), a small
  speaker name, the time in the interface font (never monospace), no avatar tile, 16 px between messages, and the
  Markdown body without outer margins. Your message is a tinted bubble without a frame, at most 85% wide. An app
  that wants another look overrides these classes; Code no longer does.

### Added

- **`WorkingDots`, and `WorkflowChat` `working` / `workingLabel`.** Three dots rise in turn (the desktop
  Assistant's thinking dots) at the transcript's tail while the assistant works on a reply; the host passes its run
  state. They are not shown while an interaction waits on the person, and they stand still under reduced motion.

## 0.10.7 - 2026-11-07

Packages: `@abstractframework/panel-chat` 0.9.0 (from 0.8.2). Other packages retain their published versions.

### Changed

- **The tool permission card offers exactly three choices: Deny, Allow and Allow All** (`@abstractframework/panel-chat`
  `presentInteraction`, `WorkflowInteractionPanel`; operator 2026-11-07: "Normally we said we have Deny, Allow, Allow
  All (all tools). Do not over complexify that." / "Deny, Allow (this tool), Allow All (ALL tools). but the scope is
  ONLY FOR THIS SESSION. it doesn't change the default set by users in the app settings"). Deny refuses the request.
  Allow allows the requested tool for the rest of this session; Allow All allows every tool for the rest of this
  session. Both are stored in the gateway's session tool policy before the request is answered, and nothing the card
  does changes the app's default tool settings. The card keeps its title, the calls in words and **Review full tool
  arguments (JSON)**; "Allow once", "Allow for this chat", "Allow all <toolset> tools for this chat", "Allow all
  enabled tools", "Always deny … in this chat" (More), "Allow for this run", the scope paragraphs and "What the broader
  choices allow" are gone. The Avatar view's request offers the same three. On a gateway that cannot keep a session
  choice, Allow covers the shown request only, one line says so, and Allow All is not offered.
- **Breaking (props):** `presentInteraction` takes `sessionPolicy: true` (was `{ toolsetOf, ask, maxRiskRank }`; an
  object still works at run time but no longer type-checks), and drops `onPermissionsAll`, `approveAllScope`,
  `onAllowForSession`, `approveAllDisabledReason` and `remember`. `WorkflowToolApprovalInteraction` adds
  `approveTitle` / `approveAllTitle` and drops `onApproveForSession`, `approveForSessionLabel`,
  `approveForSessionDescription`, `broadScopeSummary`, `approveAllDescription`, `approveKinds`, `denyOptions`,
  `policySummary`, `notCovered`, `disabledReason` and `remember` (with the `WorkflowInteractionRemember` type).
  `WORKFLOW_INTERACTION_LABELS` is Deny / Allow / Allow All plus the tooltips and the two one-line notes. The
  controller adds `approveToolsForSession(target, tools)`; its kind and deny methods stay for hosts that expose them
  elsewhere.

## 0.10.6 - 2026-11-07

Packages: `@abstractframework/ui-kit` 0.9.19 (from 0.9.18). Other packages retain their published versions.

### Fixed

- **An OpenAI-compatible endpoint can be tested and saved without an API key** (`@abstractframework/ui-kit`
  `CloudProviderCards`; operator 2026-11-07: "if there aren't any API token, I should still be able to click Test", "and
  to save that endpoint"). The generic "OpenAI-compatible endpoint" card asked for a key first, so a server that takes
  none (LM Studio, vLLM or llama.cpp on another machine) could be neither tested nor saved. Its key field now reads
  "API key (optional)" with "Only if the endpoint asks for one."; Test and Save send no key, and a server that needs one
  answers with its own error. The preset cards keep their required key. Use it with AbstractGateway 0.21.0 or later:
  older gateways can fall back to a key configured on the gateway (AbstractCore's `openai_compatible` key or
  `OPENAI_API_KEY`) and send it to the address typed here.

## 0.10.5 - 2026-11-07

Packages: `@abstractframework/ui-kit` 0.9.18 (from 0.9.17). Other packages retain their published versions.

### Changed

- **Changing the model resets reasoning and MTP to the gateway default** (`@abstractframework/ui-kit`
  `ProviderModelPicker`, `SpeculationSelect`; operator 2026-11-07: "MTP should only ever be selected for MTP-capable
  models. When changing a model from the dropdown, always go back to default for reasoning and MTP, in every app").
  A saved "MTP depth 2, required" was sent with a model that has no MTP and the gateway refused every run. Any
  provider or model change, and choosing Gateway default, now resets both. MTP depths, and Off, are offered only when
  the gateway's capability card for the selected model says MTP is supported; otherwise the control is disabled and
  shows the gateway's reason. A saved level or depth the selected model's card rules out is cleared back to the
  gateway default as soon as the card arrives, not just hidden; unknown facts and an explicit Off are kept. Saved flows,
  automations and entity minds that the gateway runs later are covered by AbstractGateway 0.21.0, which drops an MTP
  request the model cannot honour; each app picks the rule up when it moves to this kit.
- **New `resolveSendableModelOptions`** (`model_options.ts`): the one check an app runs before sending. It asks the
  gateway's capability card only when a reasoning level or MTP depth is set, and sends no MTP when the card cannot be
  read, so an app never sends a depth the model cannot honour. An explicit Off is always kept, so a gateway default
  with MTP on can never run against the user's choice. `clearUnusableModelOptions` is the matching clean-up.

- **`EntityCard` reads as a person's card, not a code panel** (`@abstractframework/ui-kit`; operator 2026-11-07:
  "it looks very system, coder; better separation between header and body"). The proportional UI font everywhere;
  the head (portrait, name, now line with a dot in the phase's colour) on a faint wash of the entity's colour,
  separated from the body by a hairline; sentence-case section labels at reading size; interests as a soft list;
  the facts and the actions as quiet footers; the phase radio spans the card. Same information, same words.
- **`AfPhaseRadio` uses the UI font** instead of monospace (its pills read as code tags), at the small text size.

## 0.10.4 - 2026-11-07

Packages: `@abstractframework/ui-kit` 0.9.17 (from 0.9.16). Other packages retain their published versions.
Needs AbstractGateway 0.21.0 for the tile read; on older gateways hosts fall back to their card reads.

### Added

- **`EntityCard`: an entity at a glance, one card for every app** (`@abstractframework/ui-kit`). It draws
  AbstractGateway's new tile read (`GET /entities/{name}/tile`, gateway backlog 1012) in plain words: its look and
  name; what it is doing now and for how long ("Asleep · for 3 months", "In a visit · busy now · for 12 minutes",
  "Resting · just now"); a
  warning when its own time stopped after repeated failures; what it is into lately, what is on its mind and its latest
  lesson, in its own words; its last moment ("A visit ended · 1 hour ago"); its age, its model and the counts a person reads
  ("33 lessons learned · 29 open problems"). Full (grid) and compact (strip) densities, host actions at the bottom;
  loading holds the final size, stale says how old the details are, unavailable says so in one line. The words live once in
  `entity_card_words.ts`. Checked in Chromium at 1440 and 400 px. AbstractObserver's Board and AbstractEntity's home
  grid adopt it next.

## 0.10.3 - 2026-11-07

Packages: `@abstractframework/ui-kit` 0.9.16 (from 0.9.15). Other packages retain their published
versions (panel-chat stays 0.8.2; its `^0.9.15` range accepts 0.9.16). Who is affected: every app that
shows an animated avatar or an entity's identity settings (AbstractCode's and AbstractEntity's Avatar views, AbstractAssistant's voice
stage once it re-syncs its vendored avatar copy).

### Fixed

- **The avatar no longer stutters while it rests.** A `balanced` or `high` avatar (the default is
  `balanced`) now draws Ready and Waiting at its full rate, 24 or 30 frames per second. Before, Ready
  ("Completed" in the Avatar view) drew 6 frames per second and Waiting 10. The pictures are
  unchanged. `economy`, meant for grids of small previews, keeps its slower idle rate. Measured on
  the Avatar view's 320 px avatar: 6 to 24 frames per second; one animated avatar uses about a fifth
  of one CPU core while it is shown, as a speaking avatar already did.
- **A small avatar is drawn at its small size.** When a stylesheet shows the canvas smaller than its
  `size` (the 48 px avatar beside a question or approval in the Avatar view), the frame is drawn for
  that side instead of the full-size one: 96 px instead of 384 px on a Retina screen, about 16 times
  fewer pixels per frame for the same picture. The shown side is rounded up to 16 px steps and a
  resize is followed once it has been steady for 150 ms, so dragging the window rebuilds the avatar
  once rather than on every frame.

### Added

- `IdentityPanel`: an entity's look and voice on one page, with one Save (framework ADR 0052,
  `GET/PUT /entities/{name}/identity`). From top to bottom: the avatar as it will be drawn, with its
  design and colour; the voice engine, then a voice the gateway offers for it (choosing a voice plays
  a sample when the app can synthesize one); "Create a new voice" from a description or a recording
  when none fits; the history of earlier looks and voices; then the status line and Save. A refusal
  shows the gateway's sentence as it is, with a Download button when the gateway offers one. A record
  without a voice shows the gateway's reason. Someone who may not change the identity sees it in
  words, with the reason. Apps inject the gateway calls (`IdentityClient`). The panel's rules are
  exported as pure functions (`identitySaveOf`, `identityFormChanged`, `identityHistoryRows`, …).
- `useVoiceSample`, `voiceSampleButton`, `voiceChoices` and `voiceChoicePatch`: the voice sample
  player and the catalog-to-choices rules that `VoiceSettings` uses, now exported so other voice
  pickers behave the same way. `VoiceSettings` itself is unchanged.

## 0.10.2 - 2026-11-07

Packages: `@abstractframework/ui-kit` 0.9.15 and `@abstractframework/panel-chat` 0.8.2.
Other packages retain their published versions.

### Fixed

- Read-aloud no longer stays on "loading" when the browser blocks audio playback. Voice controls and
  avatars say "speaking" only while the audio is audible. Play after the browser suspended playback
  resumes the same audio without synthesizing it again, also in apps that pass no voice selection.
- When the browser refuses playback, a notice explains it; the notice now clears once audio plays,
  when the browser resumes playback by itself, or on Stop.

### Changed

- `useGatewayVoice()` returns `tts_speaking`: true only while spoken audio is audible.
- Avatar conversation: the live line has its own read-aloud button; completed answers no longer
  carry an accent border; buttons inside messages follow the shared theme.
- The selected session card is clearly highlighted (accent outline, stronger tint, bold title).
- `ActivityAvatar` defaults to the `watch-hover` design (was `halo`).

## 0.10.1 - 2026-11-03

Packages: `@abstractframework/ui-kit` 0.9.14 (from 0.9.13), `@abstractframework/panel-chat` 0.8.1 (from 0.8.0;
peer range on ui-kit unchanged at `^0.9.13`); the other packages unchanged. Who is affected: every app that uses
the kit's select picker, menus, drawers or dialogs, and every app that shows the Avatar view. Apps that vendor
panel-chat's conversation bundle re-sync it.

### ui-kit

- **Pickers, drawers and dialogs are opaque.** The select picker's list (`AfSelect`), the critical-action and
  appearance dialogs, app sheets (`.af-sheet`), the side drawer, an overlay drawer-system panel and the schedule
  dialog's sticky action bar were painted with `--bg-card`, which is translucent in most themes, so the content
  underneath showed through (the field's text between the search box and the first option). They now use
  `--bg-secondary`, solid in every theme, like the menu, the workflow picker and the modal already did.
  `check_opaque_surfaces.mjs` (in `npm test`) keeps every floating layer on it.

### panel-chat

- **An open question or approval stays fully on screen in the Avatar view.** In 0.8.0 the request region shrank
  to the space left by the avatar row and the actions and scrolled inside itself, so on a laptop-height app
  (1000×650 under the host's bars) the heading showed and **Allow once** sat below a clip with no visible way to
  reach it. The region now keeps its full height, pinned at the top of the view; what follows it scrolls when
  the view is short, and it is never taller than the view: on a very short view (400×700 under the host's bars)
  its context (why, targets) scrolls inside it while the heading and the buttons stay visible.
  `check_avatar_requests_browser.mjs` adds host-chrome viewports at 1000×650, 400×700 and 1440×960.

## 0.10.0 - 2026-11-03

Packages: `@abstractframework/ui-kit` 0.9.13 (from 0.9.12), `@abstractframework/panel-chat` 0.8.0 (from 0.7.0;
peer range on ui-kit raised to `^0.9.13`); app-server 0.1.13, monitor-flow, monitor-gpu and monitor-memory 0.1.10
and monitor-active-memory 0.2.2 unchanged. Who is affected: apps on the kit get eyes-only avatar gaze, name badges
for providers whose logo is not yet permitted, and the Paused / Archived automation sections; apps on panel-chat
get the new Avatar view, and code that used its subtitle pager (`conversationPages`, `conversationLabel`) must move
to `conversationLive` / `conversationFindings` (see Removed below). Upgrade panel-chat and ui-kit together.

### ui-kit

- **Avatars: only eyes follow the pointer.** `ActivityAvatar` with `followCursor` sends the
  pointer to the renderer only for designs whose catalog entry has `gaze: "eyes"` (the shaded
  `hover`, `eye` and `rover`, the Watch designs with eyes such as `watch-face`, `watch-eye` and `watch-hover`); the eyes ease toward it over about
  150 ms and back to centre after two idle seconds. Orbs, forms and every other design no
  longer respond to the pointer, and no avatar moves, tilts or shifts toward it.
  `AvatarDesign` gains `gaze: "eyes" | "none"`, and `avatarGazeTarget(design, pointer, bounds)`
  exposes the shared rule. The bundled AbstractAvatar Wasm is built from the released
  AbstractAvatar 0.1.1, whose gaze moves only eyes.
- **`AutomationSummary.section` and `last_activity_at`, `AutomationsPage` counts** (framework ADR
  0048). The automation row type carries the gateway's `section` (`active`, `paused`, `archived`) and
  `last_activity_at`; `listAutomations` returns `AutomationsPage`, a page with
  `paused_automations_count`, `archived_automations_count` and `archived_automations`. All optional:
  older gateways serve none of them, and apps then draw the rows as served with no Paused section.
- **Provider logos only with permission** (operator ruling 2026-11-02, AbstractFramework backlog
  1100). Anthropic, OVHcloud, Portkey, Ollama, DeepSeek, NVIDIA, Google, Meta and Microsoft show
  their name as a text badge in the mark's slot (`BrandMark`, `brandMarkHtml`; `brandIconSvg` gives
  ""), until their owners approve in writing; OpenAI, OpenRouter, Hugging Face and LM Studio keep
  their logos. Mistral also shows its name until its official brand-kit file replaces the Hugging
  Face avatar (the kit's download host refused the file). One exported table, `BRAND_LOGO_PERMITTED`, decides; switching a brand
  back to its logo is its `logoPermitted: true`. `docs/icons.md` gains a "Shown as" column, and
  `check_brand_icons.mjs` fails when a brand awaiting permission renders any logo.

### panel-chat

- **Avatar view: one live line and a Findings panel.** The Avatar view (`AvatarConversation`,
  and `WorkflowChat` with `avatarConversation`) shows the avatar and, under it, ONE live line: the
  latest public update of the current turn, replaced as soon as a new one arrives, rendered by
  the shared message renderer (Markdown, links, media, files). Clicking the line holds it open
  with **Reply to this** and **Latest** (back to following). An open question or approval stays
  pinned above the line. The turn's answer appears once, as a normal message. A **Findings**
  panel accumulates what the assistant reported as findings during the conversation, the newest
  last; each card opens to its full text and the results it cited. It floats beside the avatar
  on a view at least 720 px wide and is a bottom sheet (Findings / Close) on a narrower one; with
  no findings there is no panel. Nothing auto-cycles, and the view holds no settings or counters.
- **Public updates are typed.** `PublicUpdate.kind` is `"progress"` or `"finding"`, as the actor
  typed it (ledger event `kind`, replay view `update_kind`); an update without it is progress.
- **New:** `conversationLive(messages, { pinnedRequest }?)` (`{ line, answers, personKey }`),
  `conversationFindings(messages)`, types `ConversationLive` and `ConversationFinding`, and
  `ChatMessageCard` `variant: "caption"` (content only, no card chrome).
- **Removed from the Avatar view:** the subtitle pager (`conversationPages`, Previous / Next
  subtitle, Pause subtitles, Return to latest), the in-view Conversation history and its
  `conversationLabel`, and Clear reply context (choose **Latest** instead). `conversationReply`
  refuses a reply to an update from an earlier exchange with: "The update you chose to reply to is
  from an earlier exchange. Choose Latest, then send your message again." Hosts that re-sync the
  shared conversation bundle need no code change.

## 0.9.0 - 2026-11-02

Packages: `@abstractframework/ui-kit` 0.9.12 (from 0.9.10; it includes the unpublished 0.9.11),
`@abstractframework/panel-chat` 0.7.0 (from 0.6.6; peer range on ui-kit unchanged at `^0.9.8`, which it still
satisfies); app-server 0.1.13, monitor-flow, monitor-gpu and monitor-memory 0.1.10 and monitor-active-memory 0.2.2
unchanged. Who is affected: apps on panel-chat get the rounded multiline composer by default (see the migration
note below); apps on the kit gain the cloud provider connection modal, the Watch-style session and automation
cards with read receipts, activity avatars and structured tooltips. Upgrade panel-chat and ui-kit together.

### ui-kit

- **Simpler cloud provider cards.** Each
  card shows its brand mark, its name, ONE status ("Not connected", or a clear green "Connected ·
  48 models" with a dot; the stored key's fingerprint only in the Edit modal, never the key) and ONE button: Connect
  when nothing is stored, Edit when a connection exists. No field on the card any more: both
  buttons open an `AfModal` ("Connect <provider>" / "Edit <provider>", a full-screen sheet below
  768 px with 44 px targets) with the provider's fields (Name first on "OpenAI-compatible
  endpoint", Base URL on the OpenAI-compatible cards, the API key masked and empty on Edit, where
  the stored key stays unless replaced), Test connection, Save (never stores an untested key) and
  Cancel; Edit adds Disconnect with a confirmation. Edit updates THAT connection in place
  (`PUT config/provider-endpoint-profiles/{id}`) instead of adding one; Disconnect is
  `DELETE config/provider-endpoint-profiles/{id}`; both existing gateway routes. New client
  functions `checkConnection`, `updateConnection`, `removeConnection` and `cardEditTarget`;
  `cardStatus` takes optional model counts and pending ids. Every connected card shows its model
  count: the cards discover it in the background with the STORED connection (never a typed key),
  at most 3 at once, once per connection per page (`discovered_model_count` from the gateway is used
  without a call); "Connected · …" while pending, "Connected" alone if discovery fails; Save and
  Disconnect invalidate it, and a typed, unsaved key's test never changes the card; `CloudRequest` methods add PUT and DELETE. The key field
  is uncontrolled: the key is held in a ref, never in state or a DOM attribute, and cleared when
  the modal closes. While a save or a disconnect is in flight the modal cannot be closed. New
  "OpenAI-compatible endpoint" connections get `compat-<name>` ids (existing ids unchanged),
  so a typed name never shadows a native provider id. Clearing the Name on Edit says "Name is
  required.".
  A native provider whose endpoint is user-supplied declares it in `NATIVE_ENDPOINT_RULES`
  (System One: a required, editable Base URL, placeholder `http://127.0.0.1:8000`, and an
  optional API key, as AbstractCore's registry says); its test and save carry that base URL through
  the existing endpoint-profile routes. Cards carry `baseUrlField` ("none" | "preset" | "required"),
  `baseUrlPlaceholder` and `apiKey` ("required" | "optional"). Card order: the brand cards first
  (registry order, then OVH AI Endpoints), the protocol cards last: "OpenAI-compatible endpoint"
  (formerly "Other OpenAI-compatible endpoint"), then "System One-compatible endpoint".
  Brand marks: TypeSafe's own icon (from typesafe.ai, with its terms), and a kit glyph fallback
  (`BrandFallback.glyph`) so the System One protocol shows the neutral `server` glyph instead of
  initials. `check_brand_icons.mjs` and `check_cloud_providers.mjs` now fail for a provider card
  without artwork and for a connected card without Edit; `check_cloud_providers_browser.mjs`
  drives card → modal → test → save → edit → disconnect in Chrome against a stub gateway.
- **Watch-style session and automation cards.** `SessionCard` and `AutomationCard` (on the shared
  `CompactActivityCard`): a two-line title, small turn/tool/time facts, unread, "Needs you" and failure states, and an
  independent archive button; the automation card shows the gateway's served next run (`next_run_at`) only. Read
  receipts are visibility-gated: `useSessionReads`, `SessionReadMarker` and `createSessionReadClient` persist what a
  viewer actually saw through the gateway, synchronized across devices; a failed write keeps the unread mark.
  `consumedAttentionCursor` advances a shared seen cursor only over the attention items actually consumed.
  See [session-cards.md](docs/session-cards.md).
- Shared session read clients persist consumption through the Gateway and synchronize across devices; failed writes retain unread marks.
- **Activity avatars.** `ActivityAvatar`, `AvatarRenderer` and `avatarDesigns` present AbstractAvatar's procedural
  catalog (44 designs) from one shared Rust generator compiled to WebAssembly; `AppleActivityAvatar` and
  `AppleAvatarEngine` delegate to the same renderer. See [avatars.md](docs/avatars.md).
- Activity avatars use AbstractAvatar's shared 44-design generator for shaded,
  Watch-derived and woven forms. Add validated version-one frame descriptors,
  optional frequency-band inputs and bounded paged previews. Existing Apple
  component names delegate to the same renderer; imperative `AppleAvatarEngine.draw`
  is asynchronous and its instances must be disposed after use.
- Activity avatar quality levels select bounded display-density resolution and economy,
  balanced or high frame budgets. Frame deadlines align with display refresh and skip missed
  frames. Ready gaze can acknowledge clicks without consuming host actions. Canvas creation
  accepts an AbortSignal; hidden, unmounted and resized views release their old renderer.
- **Structured tooltips.** A tooltip can carry a title, facts, labelled lists and a note (`afTooltipAttributes`,
  `AF_TOOLTIP_CONTENT_ATTR`, plain-text fallback `afTooltipText`), rendered as text on the active theme's surfaces.
- **Model manufacturer marks.** Compact brand marks for model manufacturers in the model pickers.
- **Compact settings controls.** Compact model, tool and workspace settings controls; compact model pickers name each
  inherited route field separately; compact voice settings.
- **Reply output level.** `useGatewayVoice` and `AfVoiceLevelMeter` expose the measured level of a spoken reply,
  independently of microphone capture.
- **Official Anthropic, Portkey and OVHcloud artwork** in the shared provider cards, replacing the text badges. Preserve source attribution, geometry, colours and offline rendering.
- **Chat composer island.** `mountChatComposer(el, props)` console island for
  plain-HTML chats; the Sandbox chat's dictation button sits beside Send.

### panel-chat

- **One rounded multiline composer.** The rounded multiline composer is the default
  `ChatComposer` and `WorkflowChat` composer on every surface (chat, docs assistant, assistant
  panel); `variant="legacy"` / `composerVariant="legacy"` restores the flat layout. The composer
  renders its own Attach button (`onAttach`, `attachLabel`, `attachDisabled`, `attachPending`),
  adds a `trailingActions` slot beside Send (`WorkflowChat composerTrailingActions`; Stop lives
  there), `submitKey="mod-enter"`, `canSubmit`, `textareaId` and `ariaDescribedBy`. Hosts that
  rendered their own Attach button next to the composer should pass `onAttach` instead; voice
  controls belong in the trailing slot. The former `variant="default"` value is gone
  (`"compact"` remains an alias of the default); the docs assistant composer starts at two rows.
- **Avatar conversation view (optional).** `AvatarConversation` presents a session as a public conversation beside an
  activity avatar: subtitles of the reply, corrections, questions and approvals with plain public action wording
  (`publicApprovalRequest`), restored history and outcomes, pause flags read from the gateway, and visual and audio
  cues (`useAvatarConversationPreferences`, `playConversationCue`, `conversationState` and the other
  `conversation_model` helpers).
- Avatar conversation: no cue settings inside the view; visual and audio cues are both on by
  default for permission requests, questions and completion, and a host's settings decide any change.
- Avatar conversation: while a question or approval is open, the avatar scene is small beside its
  status at every viewport height, so the request and its controls stay visible.
- Docs assistant: the footer reads "Powered by <app>’s documentation."; its composer is the
  shared rounded composer with the composer's own Attach button and, when the gateway transcribes,
  the kit dictation microphone beside Send (hold or tap to talk per the voice preferences; the
  transcript lands in the draft). The drawer opens under the kit top bar by default (`topOffset`
  defaults to "auto"), so every app keeps its top bar reachable.
- **Docs reply speech.** The Docs assistant can read its replies aloud with the shared voice settings.
- **Message attachments and safe links.** Messages render their delivered attachments (previews in a dialog fitted
  to the media, with one filename, Download and Close) and the whole `http(s)://` / `www.` URLs of their text as links
  (`TextLinks`, `textLinks`); internal run artifacts stay hidden (`messageArtifactRefs`, `submittedArtifacts`,
  `outputArtifacts`).
- Attachment previews fit media dimensions with one filename, Download and Close.
- Progressive conversation restoration exposes history readiness separately from the current answer, so opening read receipts include the loaded earlier turns.
- Human guidance in a public conversation requires accepted host provenance.

### Migration

- `ChatComposer` and `WorkflowChat` render the rounded multiline composer by default (two rows in the Docs assistant).
  Pass `variant="legacy"` (`composerVariant="legacy"` on `WorkflowChat`) to keep the flat layout. A host that rendered
  its own Attach button beside the composer passes `onAttach` instead; voice and Stop controls go in
  `trailingActions` (`composerTrailingActions`).
- `DocsAssistantDrawer` opens under the kit top bar by default (`topOffset` defaults to `"auto"`); pass a number to
  keep a fixed offset.
- Cloud provider cards: `CloudRequest` accepts `PUT` and `DELETE`; a host's `request` function must handle them for
  Edit and Disconnect.

## 0.8.9 - 2026-10-29

Packages: `@abstractframework/ui-kit` 0.9.10; `@abstractframework/panel-chat` unchanged at 0.6.6 (its peer range
`^0.9.8` covers 0.9.10); app-server unchanged. Operator findings of 2026-10-29: gapless read-aloud (streamed
segments scheduled ahead on the audio clock, #45) and the cloud provider cards v2 (one Connect per card that checks
then saves, an OVH AI Endpoints card and an "Other OpenAI-compatible endpoint" card, the official OpenAI mark under
its Marks terms, text badges quoting Anthropic/Portkey/OVH terms, #46).

### ui-kit

- **Cloud provider cards: one Connect per card, OVH AI Endpoints and any OpenAI-compatible endpoint** (operator
  feedback 2026-10-29). Each card has ONE action: **Connect** (**Reconnect** when the provider already has a
  connection) checks the key and, only when it works, saves it as a NEW connection (fresh id, `create_only`): the line
  reads "Connected · 48 models", or the reason, with nothing stored and the key kept in the field to fix. After the
  native providers come **OVH AI Endpoints** (base URL preset to `https://oai.endpoints.kepler.ai.cloud.ovh.net/v1`,
  OVHcloud docs) and **Other OpenAI-compatible endpoint** (Name, Base URL, API key: Mistral, Groq, Together, Fireworks,
  DeepSeek, xAI, Google…), both AbstractCore's `openai-compatible` provider, shown only when the gateway's
  AbstractCore lists it. "More settings" is gone from the cards (`onConfigure` removed). New in
  `cloud_providers_core.ts`: `cloudCardsFromDiscovery`, `cardStatus`, `client.connect`, `client.listCards`,
  `OPENAI_COMPATIBLE_PRESETS`, `GENERIC_COMPATIBLE_CARD`. Check: `scripts/check_cloud_providers.mjs`.

- **OpenAI's official mark; Anthropic, Portkey and OVHcloud keep text badges with the brands' own words** (same
  feedback: re-checked at the source on 2026-10-29). OpenAI's brand page allows its logo where it "directly relates to
  OpenAI services", exactly as provided: the black Blossom from OpenAI's logo archive, outside the kit's MIT grant.
  Anthropic's trademark guidelines require its prior approval, Portkey's terms forbid displaying its marks without
  written permission, and OVHcloud's trademark policy allows its text trademark but never its logo without a written
  licence: each badge carries the quoted sentence and its URL (`brand_icons.tsx`, `docs/icons.md`). Check:
  `scripts/check_brand_icons.mjs` (a badge must quote its brand's terms with the URL).

- **Gapless read-aloud** (operator 2026-10-29: "short cuts every 2-4 s" while speaking). `useGatewayVoice` scheduled
  each streamed segment from the previous one's `onended`, so a segment's start waited for the main thread. A burst of
  segments meant JSON, base64 and `decodeAudioData` work, and every boundary could be heard as a cut. Every buffered
  segment is now scheduled AHEAD on the audio clock (`source.start(when)`), each one starting exactly where the
  previous one ends. Pause stops them all and records the playing segment and offset from the audio clock; resume
  schedules the rest back to back again. A segment that arrives after playback ran dry starts at once (a real network
  gap, never a start in the past). Check: `scripts/check_voice_stream.mjs` (a burst of three segments is scheduled at
  once and back to back; pause half a second into one resumes at that offset; a late segment starts now).

## 0.8.8 - 2026-10-29

Packages: `@abstractframework/ui-kit` 0.9.9; `@abstractframework/panel-chat` unchanged at 0.6.6 (its peer range
`^0.9.8` covers 0.9.9); app-server unchanged. Operator findings of 2026-10-29: one compact aligned filter bar
(0074, `AfFilterBar` + plain-HTML markup for the console islands) and the cloud provider cards with official
brand marks (`CloudProviderCards`, keys checked before save, never an overwrite; marks with their licence notes).

### ui-kit

- **Cloud provider cards: where to put a cloud API key** (operator finding 2026-10-29: "where do I configure the
  cloud engines?"). `CloudProviderCards` shows ONE card per cloud provider AbstractCore lists (the gateway's
  `GET discovery/providers` rows with `local_provider: false`; today OpenAI, Anthropic, OpenRouter and Portkey), each
  with its mark, its connection state (key fingerprint only), an API-key field, "Check the key" and one readable line:
  "Key works · 48 models", or why not ("OpenRouter refused this key. Check that it was copied in full and is still
  active."). The key is checked first (`POST …/discover-models`, which stores nothing); only a key that checked OK can
  be saved, and editing it drops the check. Saving creates a NEW connection with a fresh id (`openai-key`,
  `openai-key-2`, …) and `create_only: true`, so an existing connection is never overwritten (a 409 moves to the next
  id). The field is emptied after the save; the key is never rendered. Logic in `cloud_providers_core.ts`
  (`cloudProvidersClient`, `keyCheckResult`, `freshConnectionId`, …), shared with a host's own key flow. Console
  islands: `mountCloudProviderCards`, `cloudProviders` (additive; apiVersion stays "2"). Check:
  `scripts/check_cloud_providers.mjs`.

- **Official marks for engines and cloud providers** (same finding: "replace the two-letter badges"). `BrandMark` /
  `brandMarkHtml(id)` draw the brand's own logo, inlined (no request to any host), in its own colours on a light tile
  in every theme. Ollama, Hugging Face, MLX, llama.cpp and OpenRouter come from the brands' own files; LM Studio and
  vLLM from Simple Icons (CC0 path data). OpenAI and Anthropic keep a readable text badge because their brand terms
  require permission or prior approval, Portkey because it publishes no usable logo; `openai-compatible` (a protocol)
  reads "API". Each mark records its source file URL, its terms page, its licence and restrictions, and the date it
  was taken (`brand_icons.tsx`, table in `docs/icons.md`). Console islands: `brandMarks`. Check:
  `scripts/check_brand_icons.mjs` (every card id has a mark or a documented fallback; every mark has its licence note
  and is self-contained).
- **One filter bar** (operator design finding 2026-10-29, backlog 0074). `AfFilterBar`: a first line with the
  search field and its on/off filters together (an optional scope switch leads it, the count closes it), then one
  row per facet with the label in a fixed left column and the chips wrapping in the second column, never under the
  label. Chips are the kit chip at one size with the count in muted small text; pressed is the accent hue. A
  `trailing` control belongs to one facet. `sticky` keeps the first line under the header while the rows scroll
  away. The chip, row and scope markup has one source (`af_filter_bar_core.ts`) for React and plain HTML; the
  console islands expose it as `filterBarFacetsHtml`, `filterBarScopeHtml` and `filterBarScopeButtonsHtml`
  (additive, `apiVersion` stays "2"). Styles: theme.css `af-filterbar`. Docs: `docs/filter-bar.md`. Check:
  `check_filter_bar.mjs`.

## 0.8.7 - 2026-10-29

Packages: `@abstractframework/ui-kit` 0.9.8, `@abstractframework/panel-chat` 0.6.6 (needs ui-kit `^0.9.8`); app-server at
0.1.13. Operator rulings of 2026-10-29: the automation panel says everything in words (0072: trigger, failure reason, event
wait, local times) and the tool-approval card is one bold line then one bullet per call (0073).

### ui-kit

- **The tool-approval card reads in one glance** (operator ruling 2026-10-29, backlog 0073). A bold first line
  ("The automation wants to use these tools:"; panel-chat's chat card says "The assistant …") is the card's only bold.
  The count line is gone. Each call is one bullet on one line: the coloured tool chip, then plain text, cut with an
  ellipsis when too long (the whole call is on its tooltip). Approve and Deny are unchanged.

## 0.8.6 - 2026-10-29

Packages: `@abstractframework/ui-kit` 0.9.7 (panel-chat unchanged at 0.6.5, needs ui-kit `^0.9.6`; app-server at 0.1.13).
Operator QA of 2026-10-29: tool results in words (0070), an automation opens at what needs you with a readable wait
card (0071), the top bar's About glyph and the console's About through the kit dialog (top-bar set).

### ui-kit

- **The About button has a legible icon, and the console's About can be the kit's** (operator ruling 2026-10-29:
  the top bar's docs button, Appearance, About and account are the SAME kit components in every app and the
  console). The About button now draws the new `about` glyph instead of `info`. `info` draws its dot at r 0.75, so
  the dot is narrower than the 2-unit stroke of its own stem, and at 16 px it shrinks to a 1 px speck: the button
  read as a ring with a dash. `about` is a typographic "i": the dot is r 1.5 (wider than the stem), the stem is 6
  units long, and the ring is r 9, the same as `contrast` beside it. `info` is unchanged for notices. The console
  islands gain `extra` on `mountTopBar`'s `about` and on `mountAbout`: a page-owned element (the console's
  update controls) is shown in the kit `AfAboutDialog` while it is open, and put back where it was when it closes
  (`hostElementInto`), so the console can drop its own About dialog. Additive; apiVersion stays "2". Check:
  `scripts/check_top_bar_set.mjs`.

- **Tool results in words, never raw JSON** (operator QA 2026-10-29, backlog 0070). `describeToolResult` and the
  `ToolResultWordsView` component turn a tool's result into one sentence and up to three readable items: "Web search
  returned 10 results" with the first titles, "Page fetch failed: timed out after 30 s", "Page skim returned “FDA
  meeting” (fda.gov/…), 1,204 characters". This is the same rule as 0068's calls: hosts keep the JSON behind a
  disclosure. Check: `scripts/check_tool_call_words.mjs`.
- **An automation opens at what needs you** (operator 2026-10-29, backlog 0071). `AutomationPanel` scrolls to the
  first unresolved wait's card (else the oldest unseen result's run) and outlines it for a moment. `openAt: "none"`
  turns this off. The wait card's text uses the standard text colour.
- **The automation panel says everything in words** (operator 2026-10-29, backlog 0072).
  - The trigger is in words, with its configuration behind "Exact configuration".
  - A failure's reason is a sentence ("The run timed out"), never its code.
  - An event wait asks "what happened, in a few words" (words are sent as the event's text).
  - Times use the person's zone everywhere: "Run #3 · today 14:13", and in the tooltips too.

## 0.8.5 - 2026-10-29

Packages: `@abstractframework/ui-kit` 0.9.6, `@abstractframework/panel-chat` 0.6.5 (needs ui-kit `^0.9.6`:
its approval card renders the kit's `ToolCallWordsList`); app-server unchanged at 0.1.13. Operator QA of
2026-10-29: tool calls in words (0068, 0069), one account widget, a voice change never replays the old voice,
a voice card's reference length, a failed read-aloud's reason, the attention badge defined once (0067), read
aloud only for a reply generated while open (0065).

### ui-kit

- **A voice card shows its reference length** (2026-10-29): `VoiceLibraryPanel`'s card adds "3.9 s reference" to its
  meta line, read from AbstractVoice 0.19.4's `reference_seconds` (`tags` / `params` on `GET voice/clones`, top level on
  `GET voice/clones/{id}`). Unknown (built-in voices, older AbstractVoice): nothing is shown. There is no "short
  reference" warning: the measurements show the length does not predict a clone's drift. New exports
  `voiceReferenceSeconds`, `voiceReferenceLabel`. Check: `scripts/check_voice_library.mjs`.
- **One account widget in the top bar** (operator 2026-10-29): signed in with `identity` on, `AfTopBarActions` shows ONE
  button with the person icon, the name and the connection light. Its menu holds who and which gateway, Copy user id
  and Disconnect, and there is no pill beside it. While a disconnect runs, the light turns amber and the item reads
  "Disconnecting…". `identity: "badge"` now renders the same widget. Connecting, signed out or `identity` off: the
  connection pill, as before. New export `accountTitle` (the button's tooltip). Hosts' end-to-end tests that pressed
  "Disconnect from gateway" now open the account menu and choose Disconnect. Check: `scripts/check_app_shell.mjs`.
- **A voice change never replays the old voice** (operator 2026-10-29): `useGatewayVoice` ties the audio it keeps for
  a paused message to (message, text, voice). New option `tts_voice`, the request's speech fields;
  `gatewayVoiceOptions(prefs)` passes `voiceTtsRequest(prefs)`. A voice change drops a paused message's audio, so its
  speaker goes back to idle and the next press speaks it in the new voice. The same voice resumes as before. A host
  that names no voice never reuses kept audio (a paused message starts over). New export `ttsVoiceKey`. Checks:
  `scripts/check_voice_hook.mjs`, `scripts/check_voice_stream.mjs`.
- **Tool calls in words, never raw JSON** (operator QA 2026-10-29, backlog 0068). An approval card listed
  `fetch_url {"include_full_content": false, …}`. `describeToolCall` / `groupToolCalls` and the `ToolCallWordsList`
  component now render, for example, "Fetch the page fda.gov/news-events/…/public-meeting-10282026 (summary only,
  without links)" and "Search the web for “Oct. 28, 2026” pharmaceutical FDA approval (10 results, US English,
  moderate safe search)".
  - The verb is a coloured chip, the key argument is highlighted, and the options are muted.
  - Repeated tools are counted ("2 web searches, 2 page fetches").
  - A tool without a template reads as "Key: value" lines, never braces.
  - The automation wait card uses it.
  - Shared cases for other clients: `tool_call_words.cases.json`. Check: `scripts/check_tool_call_words.mjs`.

### ui-kit
- **A failed read-aloud says why, never "[object Object]"** (2026-10-29, backlog 0068): when `/voice/tts/stream`
  fails, `streamTtsJsonl` uses the typed answer's `detail.message` (`{reason_code, message, ...}`). A string `detail`
  is unchanged, and `HTTP <status>` is the fallback. New export `ttsErrorDetail`. Check:
  `scripts/check_voice_stream.mjs`.

- **The attention badge, defined once** (operator 2026-10-29, backlog 0067): `automation_controls.json` gains
  `icons.attention` (the `<Icon name="inbox">` glyph as SVG markup) and `attention` (the badge's words), exported as
  `ATTENTION_GLYPH`, `ATTENTION_TEXT`, `attentionBadgeTooltip(waiting, results)` and `attentionBadgeLabel(total)`.
  A client shows what waits for the person elsewhere as an icon and a count on its sessions control, never as a text
  banner; the clients that vendor the file (the Assistant, the Code TUI) draw the same glyph and words. Check:
  `scripts/check_automation_panel.mjs` (the glyph IS `<Icon name="inbox">`'s markup).

### panel-chat

- **Read aloud speaks only a reply generated while the conversation is open** (operator 2026-10-29, backlog 0065):
  `readAloudStep` / `READ_ALOUD_INITIAL` / `readAloudPhase` hold the rule for every host — a reply is spoken by itself
  only when its run was sent or seen in progress in this conversation and completed with it (a failed or stopped run
  disarms); opening, reloading or switching to a conversation never
  speaks its existing messages. Hosts that keep their own read-aloud effect (AbstractCode web, Observer, Entity)
  adopt it on the next release (their effects baselined before the conversation had loaded, so its first loaded
  reply was spoken). Check: `scripts/check_read_aloud.mjs`.

### panel-chat

- **The chat's tool-approval card lists the calls in words** (backlog 0069, adopting 0068). `presentInteraction`
  now renders the kit's `ToolCallWordsList` ("Write the file **a.md**", "2 file writes"), as the automation wait card
  and the Assistant do. The tool's name and its arguments no longer appear as the row text. The exact JSON stays
  behind **Review full tool arguments (JSON)**. This covers AbstractCode web's chat approvals and the Observer's
  automation discussions. Check: `scripts/check_present_interaction.mjs`.

## 0.8.4 - 2026-10-28

Packages: `@abstractframework/panel-chat` 0.6.4 (ui-kit unchanged at 0.9.5, app-server at 0.1.13; panel-chat still
needs ui-kit `^0.9.0`). Operator QA of 2026-10-28, item 2; backlog 0064.

### One message footer spec, written once (panel-chat)

- The spec is in `panel-chat/src/message_footer.ts` and [docs/api.md, Message footer](docs/api.md#message-footer):
  stamp, speaker, copy, then the stat chips. The web apps get it from `ChatMessageCard`; the AbstractAssistant
  desktop mirrors it natively (its words still differ in four places, listed in the spec; its owner aligns them).
  Until backlog 0063 the Docs assistant has no read-aloud path, so its answers carry no speaker.
- The stamp shows the date when the message is not from today: `formatMessageStamp(ts, now?, locales?)` (exported)
  reads `12:46 AM` today, `Yesterday · 10:52 PM`, `Oct 21 · 10:52 PM` earlier this year (or a later day),
  `Oct 21, 2025 · 10:52 PM` another year, in the reader's locale and time zone (it was the time only, so a reply
  from last week read like one from this morning). The full date is the stamp's hover text (`messageStampTitle`,
  on a `<time>` with an ISO `dateTime`, `messageStampIso`); an open card re-renders at local midnight (`useLocalDay`,
  one shared timer). A bare date ("2026-10-27") is the reader's local day, stamped without a time ("Yesterday").
- The speaker is permanent on every assistant message of a host with a read-aloud path (`onSpeakToggle`): while the
  reply streams, or when it has no text, it stays in place, dimmed and `aria-disabled` (still focusable), with its
  reason as the hover text ("Read aloud when the reply is finished", "No text to read aloud") instead of appearing
  only once the reply is done.
- The "N files changed" chip opens the structured panel like the tokens, tools and duration chips (title "Files
  changed", one row per file: its name, then its folder; capped at 30 with "and N more files"); it was a native
  multi-line `title` tooltip; POSIX and Windows paths. `StatDetailKind` adds `"files"`. `ChatStat.title` is documented as a one-line hint.
- Checks: `panel-chat/scripts/check_message_footer.mjs` (56, in `npm test`): the stamp table (today, yesterday,
  this year, another year, a future day, calendar-day and month boundaries, fr-FR, malformed), the card's dated stamp
  and hover text, the speaker on seven assistant message kinds and with a `renderFooter` slot (disabled while
  streaming / without text; never on user or system messages; never without a TTS host), every workflow chip
  structured with no native `title`. Mutants (the date dropped in the helper, the card back to time only, the
  speaker dropped while streaming, on history messages, on questions, the files chip back to a `title`, the speaker
  back to a native `disabled`) all red.
  Adversarial review (Opus, read-only): no blocker; fixed: the disabled speaker lost to `.pc-workflow-chat
  button:disabled` (now `aria-disabled` with its own rule), no re-render at midnight (now `useLocalDay`), the desktop
  differences and the Docs assistant exception written down, bare-date stamps, ISO `dateTime`, Windows paths. A second
  review of those fixes: no blocker; the checks it found too weak (ISO `dateTime`, the bare date on a UTC runner, the
  midnight timer) now pin them (`TZ=America/Los_Angeles`, a stubbed timer: one timer for all cards, re-armed after it
  fires, cleared by the last card, never re-armed without cards); mutants M8-M12 red.

## 0.8.3 - 2026-10-28

Packages: `@abstractframework/panel-chat` 0.6.3, `@abstractframework/ui-kit` 0.9.5 (app-server unchanged at 0.1.13;
panel-chat still needs ui-kit `^0.9.0`). Operator QA (h), (i), (k) of 2026-10-28; backlog 0060.

### Read aloud: a spinner only while loading, the speaker and copy buttons always visible (panel-chat)

- The message toolbar's speaker and copy buttons are always visible: `panel_chat.css` hid them on hover-capable
  devices until the pointer was over the reply (AbstractCode web had overridden that locally; Observer, Entity,
  Continuum and Assistant web hid them), and with them the playback state. The generated `transcript.css` follows.
- The speaker button's states are one table, `speakButtonView(state)` (exported, with the `SpeakState` type): the
  spinner only while the first audio is generated (`loading`), Pause while audio plays, Play when paused (was the
  speaker icon), the speaker when idle; the icon element is replaced per state (`data-speak-state` on the button).
- `useGatewayVoice` already turns `playing` as the first streamed segment starts: verified in AbstractCode web on a
  scratch gateway with Qwen3-TTS (spinner 0.2 s, then Pause for the 38 s reply) and now pinned in
  `check_voice_stream.mjs` (loading, playing on first audio, paused, playing on resume).
- Checks: `panel-chat/scripts/check_voice_playback.mjs` (25: each state's label, icon and spinner; no rule of
  `panel_chat.css` or `transcript.css` hides the toolbar); mutants (spinner while playing, hover-only rule back,
  paused without Play, no `playing` on the first segment) all red.

### Readable voice labels, never ids (ui-kit; AbstractFramework ADR 0043, AbstractUIC ADR 0001 §10)

- `AfVoiceSection`'s Engines row named the chosen voice by its id (AbstractCode web showed
  "qwen3-tts · …-1.7B-Base · 250b665e…" for a cloned voice): it now reads the voice's name from the catalog of the
  override's own route (`fetchCatalog(provider, model)`, once per change and when the editor opens or closes, so a
  voice renamed in "Manage voices" shows its new name; not requested where the row is hidden): "… · Sisko".
  `voiceTtsOverrideSummary(prefs, voiceName?)` takes the name; without one, an opaque id reads "a saved voice".
- `VoiceSettings`: a saved voice the catalog does not list is "Saved voice (not listed)", never "<id> (saved)".
- The speech model list is one row per model id with its role's label ("… -Base (clones)") even when the gateway's
  list carries both the plain ids and the detailed `{id, role, label}` records.
- A cloned voice's detail line names the cloning model it is bound to: "A cloned voice, made with
  Qwen/Qwen3-TTS-12Hz-1.7B-Base: it is always spoken with that model, whatever speech model is chosen."
  (AbstractVoice speaks a clone with the Base recorded in its metadata; the built-in voices are 1.7B Base clones.)
- New helpers: `voiceNameInCatalog`, `voiceLabel`, `isOpaqueId`, `cloneModelOf`. Checks: `check_voice_library.mjs`
  C6-C9; mutants (no dedupe, no clone line, the id as the saved label, the summary without the name) all red.

## 0.8.2 - 2026-10-28

Packages: `@abstractframework/panel-chat` 0.6.2, `@abstractframework/ui-kit` 0.9.4 (app-server unchanged at 0.1.13;
panel-chat still needs ui-kit `^0.9.0`).

### A reopened conversation shows every turn (backlog 0058; release defect of panel-chat 0.6.0)

- In replay-view mode (`WorkflowTransport.replayView`, panel-chat 0.6.0) the controller rendered only the loaded run's
  view, so a conversation of two turns or more reopened on its last turn. It now shows every turn, oldest first: the
  turns are the runtime's own selection (`select_session_turns`, the rule the ledger fold reads), served as
  `session.turns` by `GET runs/{id}/history_bundle?include_session=true` asked small (no sub-runs, one ledger item,
  replay detail, at most 200 turns: `REPLAY_SESSION_TURN_LIMIT`); each earlier turn is its own view (one `GET /view`).
  New `ReplayViewTransport.listSessionTurns(runId)`, provided by `createReplayViewTransport`.
- Finished turns are kept per conversation across `load()` calls (a new turn reloads the controller): each is read once,
  and the earlier turns stay on screen while the list is re-read. An earlier turn that is still running or waiting is
  shown as it is with a note to open it; one that cannot be read, a listing that fails, a transport without
  `listSessionTurns` and a conversation over 200 turns each get a labeled note, never a silent gap.
- Checks: `check_replay_view_session.mjs` (two- and three-turn conversations, the cache, open and unreadable turns,
  the labeled failures, the transport's request); mutation-checked.

### The voice picker lists each voice once (backlog 0058)

- Qwen3-TTS lists each preset voice under each of its models, so `AfVoiceSettings` showed it twice. A voice
  (provider, kind, id) served by several models is one choice: without a chosen model it carries no model (choosing it
  keeps the gateway's default model, which speaks every preset); with a chosen model it is that model's entry.
  `check_voice_library.mjs` C5. Verified on a gateway with AbstractVoice 0.19.2: 90 Qwen3-TTS entries, 9 voices
  listed twice before, none after.
- Adversarial review (Opus, read-only, twice): the first found the client-side turn selection diverging from the
  runtime's, N² re-reads per new turn, offset-paging duplicates and a silent drop; the second, newer cached turns
  shown before an older loaded run, a cache shared across sign-ins, a false 200-turn note and untested paths. All
  fixed: a known turn is never listed again, only turns known to be older are shown early, the cache is per
  conversation and transport (cleared on an auth error), the listing asks for 201 turns. The listing still makes
  the gateway compute each turn's statistics (the ledger fold's cost too): a turns-only option is backlog 0059.

## 0.8.1 - 2026-10-28

Packages: `@abstractframework/ui-kit` 0.9.3, `@abstractframework/panel-chat` 0.6.1, `@abstractframework/app-server` 0.1.13
(panel-chat still needs ui-kit `^0.9.0`).

### Release-closing polish (backlog 0054)

Found by rendering every app against a scratch gateway at 1440 and 390 px, light and dark
(AbstractFramework `untracked/release-closing/aesthetic/`, before/after screenshots).

- **Create a voice / Manage voices** (ui-kit): the two fieldsets of `AfVoiceSettings` were left to the
  browser (grooved border, grey default buttons, labels beside their fields). They are now cards with a
  legend, the mode switch is the kit's segmented pill, labels stack over themed fields (the recording's
  file button too), and "Create voice" is the accent-tinted primary; the controls reach the 44 px touch floor.
- **Tool approval card** (panel-chat): the scope sentence named a literal "Allow all <toolset> tools for this
  chat"; it now names the real buttons as alternatives, each with its reach ("Each of “Allow for this chat”
  (every tool) or “Allow all system tools for this chat” (that toolset only) approves this batch and stores a
  policy …"). The two scope paragraphs that were always open (on a phone they pushed the decision off the
  screen) become one short line that stays visible under the decisions (new `broadScopeSummary`: what the broad
  grants reach and which tools keep asking, e.g. "Nothing is set to Ask, so … fetch_url, browser_probe,
  send_email are included") plus one disclosure, "What the broader choices allow", with the full sentences;
  every broad button (kind buttons included) carries its sentence as a tooltip. An interaction without
  `broadScopeSummary` keeps the sentences open. "Allow once", the narrowest grant, is the one accent-tinted
  primary; "Allow for this chat", "Allow all <toolset> tools" and "Allow all enabled tools" are neutral.
- **Gateway down is not a rejected session** (app-server, ui-kit): `GET /api/connection/gateway` returns
  `gateway_status`, the gateway's HTTP status for the session check (0 when it did not answer). The connection
  badge says "Gateway at 127.0.0.1:8080 did not answer — is it running?" (0), "Gateway unavailable (HTTP 503)"
  (502/503/504), "Gateway error (HTTP 500)" (other 5xx) or "Gateway answered HTTP 404 — check the gateway URL"
  (other 4xx) instead of "Session rejected — sign in again", which stays for 401/403; without the field (an
  older app server) the wording is unchanged.
- **One duration format in the chat** (panel-chat): the tool row and the turn's time chip use the stat panel's
  `formatDuration` ("4.2s", "3m 26s"; was "205.8s" and "215s"), now exported. A tool call that waited for the
  person's decision (new `WorkflowToolActivity.approvalWait`: the replay view's `activities[].wait.kind ==
  "tool_approval"` with an `outcome`; the ledger-fold fallback reads the call's `waiting` approval row) reads
  "3m 26s incl. approval wait", with a tooltip saying the time runs from request to result.
- **Tool policy rows** (ui-kit): the risk/toolset badge no longer breaks mid-word ("DESTRO/Y") or squeezes the
  tool name; it moves under the name when the row is narrow.
- **Model picker** (ui-kit): "Custom" is no longer truncated ("Cus…"); the long named default ellipsizes first
  (a host's long `customLabel` ellipsizes at half the control).
- Checks: `ui-kit/scripts/check_polish_css.mjs`, `panel-chat/scripts/check_polish.mjs`, additions to
  `check_gateway_connection.mjs`, `check_session_policy.mjs` and the app-server proxy test; each mutation-checked
  (removing a fix turns its check red). Adversarial review (Opus, read-only): one blocker (the Ask warning was
  hidden in the disclosure) and five should-fix findings, all fixed with checks.

## 0.8.0 - 2026-10-28

Packages: `@abstractframework/panel-chat` 0.6.0 (ui-kit unchanged at 0.9.2; panel-chat still needs ui-kit `^0.9.0`).

### The chat renders the gateway's replay view (backlog 0040; root 0993, AbstractRuntime 0854)

- `WorkflowTransport.replayView?` (optional, additive): with it, `WorkflowSessionController` renders a conversation
  from AbstractGateway's replay view (`replay_view_v1`, gateway 0.17.0: `GET runs/{id}/view`, `GET runs/{id}/view/stream`)
  instead of folding ledger records. One `GET /view` and one `GET runs/{id}` (for `paused`), then the view stream from
  the ETag (`Last-Event-ID` = the last applied frame on reconnect). No history bundle, no ledger pages, no record fold
  (`snapshot.records` stays empty), no 2 s `GET runs/{id}` poll; the root's ledger stream is opened only for live reply
  text, from the view's cursor. Status, the interaction (wherever in the tree it waits), messages, tool rows, policy
  lines, Stop states and the turn's statistics come from the view through `projectReplayView`; answers go through
  `POST commands` with the view's resume `command` (`answerEvent(payload, target)` for an event wait).
- `createReplayViewTransport({ fetch, advertised? })` builds it over the host's gateway fetch. `applyDelta` (port of
  AbstractRuntime 0.15.0 `apply_delta`), `ReplayViewFold` (a repeated or older frame after a reconnect is not applied),
  `SseParser`, `parseCursorToken`, `compareReplayOrder`, `ReplayViewUnavailableError`, `projectReplayView`,
  `replayToolActivities`, `replayStatistics`, `toolActivityMessage` and the `ReplayView*` types are exported.
- Capability gate: gateway 0.17.0 does not advertise the view in `discovery/capabilities`, so the controller probes
  `GET /view` once per transport. Only the route-missing answer (FastAPI's `404 Not Found`, or 405) falls back to the
  ledger fold, and the snapshot says so: `source: "ledger_fold"`, `sourceReason`, `workflowSourceLabel(snapshot)`
  (`source: "replay_view"` and `view` otherwise). Any other failure of the view read is a load error.
- `ReplayInteraction` is `ReplayViewInteraction` (adds `kind: "event"` and `answer_payload`); `replayInteractionWait`
  keeps `kind` and `command` on the wait, and maps an event to `reason: "event"` (it was presented as a tool approval).
- Checked against the gateway: `scripts/check_replay_view.mjs` folds the 15 conformance cases of AbstractRuntime 0.15.0
  as captured from AbstractGateway 0.17.0 record by record (`scripts/fixtures/replay_view/`, regenerated by
  `scripts/regen_replay_view_fixtures.py`): the folded view equals the bytes of `GET /view` at all 283 steps, every
  skipped delta is caught, a stale frame is refused, 74 reconnect frames land on the GET.
  `scripts/check_replay_view_session.mjs` covers the controller in view mode.
- Measured on a 2,997-record run tree (scratch gateway 0.17.0): 3 requests and 1.21 MB instead of 509 requests and
  5.60 MB; first render 17 ms instead of 147 ms (warm, median of 5), 123 ms instead of 166 ms on a fresh gateway.
- `workflowProgress` reads the view's activities when the snapshot carries `view` ("Running a tool", "Thinking", tool
  and token counts), since view mode folds no records.
- Review fixes (adversarial review): a wait first served without a step id and then with one keeps one occurrence (no
  second approval, no card coming back); a slower full re-read never replaces a newer folded view
  (`ReplayViewFold.adopt` returns false); an accept-then-close stream does not reset the reconnect budget, and the live
  reply stream stops with the view stream; no per-frame `GET runs/{id}` on trees over 32 runs.
- Known gaps of the view (filed upstream): no kill-switch attribution (a forced stop reads "Stopped"), no tool command
  sandbox, no per-call model timings; an EVENT wait without a prompt is not offered as "Send event".

## 0.7.2 - 2026-10-28

Packages: `@abstractframework/ui-kit` 0.9.2 (panel-chat unchanged at 0.5.0).

### Voice: the cloning checkpoint is offered as a model, marked

- `VoiceSettings`' speech model list reads `tts_model_details_by_provider` (AbstractVoice 0.19.2, through
  AbstractGateway `GET voice/voices`): a cloning checkpoint (Qwen3-TTS `…-Base`, role `"cloning"`, the model a cloned
  voice is spoken with) is shown as "<id> (clones)". Without details the ids show as before.
- `ProviderModelPicker`'s `fetchModels` may return `{id, label}` records as well as ids (additive; existing hosts
  unchanged); `ProviderModelSelect` takes `modelDisplayNames` (id → label). The value stays the id.

## 0.7.1 - 2026-10-27

Packages: `@abstractframework/ui-kit` 0.9.1 (panel-chat unchanged at 0.5.0).

### Voice: choosing a voice plays it (AbstractGateway backlog 0947, root backlog 1055)

- `VoiceSettings` (and `AfVoiceSection`'s Text → speech row, `mountVoiceSettings` / `mountVoiceSection`):
  with `previewVoice`, choosing a voice synthesizes a short sample and plays it at once, so a user goes
  from voice to voice and hears each one. The **Play sample** button is replaced by one play/stop toggle at
  the right of the voice select (`data-action="play-sample"`, `data-state` idle / loading / playing): play
  restarts the last sample from 0 without a new request, stop stops and rewinds; while a sample is on its
  way the toggle is busy (`aria-busy`) and a click cancels it. A newer choice, a provider or model change
  and unmounting abort the sample on its way; a failure is the one-line note under the row. A choice waits
  `VOICE_SAMPLE_DEBOUNCE_MS` (200 ms) before synthesizing, so going through voices quickly starts one synthesis
  (a gateway cannot cancel one it started); choosing the voice just heard replays it without a request.
- `previewVoice` gains a third argument, `opts?: { signal?: AbortSignal }` (additive): pass the signal to
  the synthesis request so an abandoned sample stops downloading. Existing two-argument hosts still work
  (their late answer is dropped unplayed).
- `playOnDevice` takes `signal`: aborting it stops the sound at once. A context the browser keeps suspended
  (Safari, playback after an await) is resumed, else the call fails with a sentence instead of hanging silent.
- An engine that lists no voice says why: the catalog's `unavailable_reason` ("Supertonic is not installed: …",
  "OpenAI: needs an API key") is a one-line note under the voice row (`data-voice-note="unavailable"`).
- A profile stored as `voice` (a host that keeps one id for both kinds: a capability route's `options.voice`, an
  entity's voice) is shown as that profile by its name, not as an unknown "(saved)" id.
- Who is affected: every host that passes `previewVoice` (the AbstractGateway console's entity voice
  picker and capability editor, AbstractCode, the Assistant). Nothing to change; passing `opts.signal`
  through is recommended.

## 0.7.0 - 2026-10-27

Packages: `@abstractframework/ui-kit` 0.9.0, `@abstractframework/panel-chat` 0.5.0 (peer and dev floor on ui-kit raised to `^0.9.0`).

One component per user-facing job, composed on the gateway's contracts and customized through props, slots and
theme tokens ([ADR 0001](https://github.com/lpalbou/AbstractUIC/blob/main/docs/adr/0001_shared_primitives_composed_on_gateway_contracts.md); backlog 0030-0036,
0039). Who is affected: apps on the kit gain the shared chat, approvals, media, tool, model, voice and shell
components (the [Adoption guide](https://github.com/lpalbou/AbstractUIC/blob/main/docs/adoption-guide.md) lists them by job); existing callers compile unchanged
(`ToolPolicyEditor` and `AfRailDrawer` stay as adapters); the behaviour changes are listed in each section below.
The chat's tool policy is capability-gated (`capabilities.session_tool_policy.supported`) and keeps a labeled
local grant on a gateway that does not advertise it. Upgrade panel-chat and ui-kit together. New repository
release gates: `scripts/check_cross_dist_types.mjs` (the built ui-kit and panel-chat agree on the session
tool-policy client types) and `ui-kit/scripts/check_css_balanced.mjs` (the shipped stylesheets parse).

### Fixed

- `ui-kit/src/theme.css` parses again: the `.af-pmp__seg-btn` rule is closed (an unclosed block made every app's
  bundler fail with "Unclosed block"). The new `check_css_balanced.mjs` check (in the ui-kit test chain) keeps
  `theme.css` and `panel_chat.css` balanced.

### Chat: one chat surface, questions and approvals, attachments and generated media (panel-chat; backlog 0030, 0031, 0032)

panel-chat (and one ui-kit file):

- **Questions and approvals (0032).** One wording set, `WORKFLOW_INTERACTION_LABELS`: Deny / Allow once /
  Allow for this chat / Allow all enabled tools / Decide later; Submit / Continue without answering / Keep waiting.
  `WorkflowInteractionPanel`'s default labels are now "Allow once" and "Allow all enabled tools" (were "Approve" and
  "Allow all"). Tool approvals add `onApproveForSession`, `onDefer` (sends nothing: a dismissal never denies),
  `remember` (a host-worded per-tool checkbox) and `disabledReason` (the broad grants render disabled with the reason
  visible); questions add `onSkip` (resumes with an empty answer) and `onDefer`. `variant="card"` is a compact card for
  "Needs you" lists and inboxes. `presentInteraction` options `onAllowForSession`, `approveAllScope`,
  `approveAllDisabledReason`, `remember`, `onDefer`, `allowSkip`; each option appears only when injected. The
  allow-all sentence no longer says "for this Gateway account" by default (AbstractCode stores the choice per
  browser): the host passes its scope. `presentInteraction` also accepts a `ReplayInteraction` (the shape of
  `replay_view_v1.interaction`; a typed seam, no gateway serves it yet) and produces the same control.
- **One chat surface (0030).** `WorkflowChat` adds `steer` (Steer / Queue while busy, "Queued (seq N)" only for an
  accepted steer), typed attachment chips `attachmentItems` + `onRemoveAttachment` / `onRetryAttachment` (Send
  refuses while one is not attached) with `useAttachmentUploads` and `ComposerAttachmentChips` (AbstractCode's upload
  queue, lifted), `toolbar` (New chat / Clear / Copy / Export, each only when injected), `messageProps.renderFooter`
  and `messageProps.variant` (`"hint"`: one-line system notes), and `onSend(draft, { signal })` + `onCancel(signal)`
  so Stop aborts a request/response host's request. `ChatMessage` gains `artifactIds`; the README maps
  `replay_view_v1.messages[]` onto `ChatMessage`. Not yet: 0030 item 6, a session list (`sessions` /
  `ChatSessionList`) and the run status strip (`runStatus`).
- Answers are targeted: `WorkflowSessionController.resume(response, target?)` refuses when the question shown is no
  longer the current one; `presentInteraction` passes the target for answers and "Continue without answering"
  (raw waits and replay interactions alike). A failed "Allow for this chat" grant is shown, never swallowed.
- **Attachments and generated media (0031, kit half).** `ChatMedia.kind` adds `"file"` (opens the shared
  `AfFileViewer` inline, or the host's `onOpenMedia`); audio media takes `transcript` (a collapsible Transcript
  caption: the speech-to-text display); music rides on audio. An opened Markdown file follows the chat's image
  policy (`images`, default `"link"`) or the host's `renderMarkdown`; a document shows its raw link: the host's
  `href` (pass the gateway's sandboxed content URL), or its object URL for an allowlist of inert types only (concrete subtypes, no wildcard). A
  `blob:`/`data:` URL is never the raw link of HTML, SVG, XML, XSL or any unlisted type (it would run on the app's
  origin without the gateway's `CSP: sandbox`); the guard trusts the declared type, so `contentType` must be the
  Blob's type: `fileRawLink`, `objectUrlRawLinkSafe`, `isLocalObjectUrl`. Every `blob:`/`data:` raw link is a
  download (`download="<name>"`, never navigated); a gateway `href` opens in a new tab. `onOpenMedia` receives sanitized
  sources only.
  `WorkflowTransport.resolveArtifact` (optional; `ResolvedArtifact.text` for small text artifacts),
  `chatMediaFromArtifact` (inert documents get `href`), `chatMediaForArtifacts`. `FileViewer` takes `markdownImages`,
  `inlineImage`, `renderMarkdown`. `useWorkspaceFilePreview` loads video files. ui-kit: `AfFileViewer` kind
  `"video"` (mp4, m4v, webm, mov, ogv, mkv, `video/*` except `video/mp2t`), and `fileViewerKind` now decides by NAME
  first (media extension, then code/text name, then the media Content-Type): `.ts`/`.mts` served as `video/mp2t`
  (Python's mimetypes guess) stay code; `.mts`/`.cts` are code. Not yet: the controller does not fold `$artifact`
  refs or generated-media events into `message.media` itself.
- Checks: `check_present_interaction.mjs` (extended), `check_chat_surface.mjs` (new), `check_chat_media.mjs`
  (extended), ui-kit `check_file_viewer_video.mjs` (new).

### Chat: "Allow for this chat" is stored on the gateway (panel-chat; backlog 0032; session tool policy contract v1)

panel-chat:

- `WorkflowSessionController` takes a host-injected `sessionToolPolicy: SessionToolPolicyClient` (option, or
  `setSessionToolPolicyClient`), bound to one `session_id` and enabled only when `GET discovery/capabilities` serves
  `capabilities.session_tool_policy.supported === true` (the host reads the capability; the controller never fetches
  it itself). New methods `approveAllForSession(target, {maxRiskRank?})`,
  `approveKindForSession(target, kind)`, `denyKindForSession`, `denyToolForSession`, `resetSessionPolicy`,
  `loadSessionPolicy`, `sessionPolicyStatus`: each write sends the chat's policy (`POST …/tool-policy`, merge,
  with the person's `ask` tools) FIRST, then answers the shown wait (`{approved:true}` / `{approved:false}`), so later
  calls of every run of the chat run with no wait and the gate never flashes. A write that succeeded before the
  answer failed says the policy was saved. Snapshot: `sessionPolicyMode` (`"gateway"` | `"local-fallback"` |
  `"unavailable"`), `sessionPolicyReason`, `sessionPolicy`, `sessionPolicyClamped`; option `onSessionPolicy(policy,
  clamped)`; `setSessionToolPolicyClient(null, {reason})` records a failed capability read.
- Without a supported client the previous local grant stays and says what it does: **Allow for this run** with
  "Allowed until this run ends, in this browser only — the gateway cannot store chat policies." (or the host's
  `onAllowForSession`, "Allowed for this chat in this browser only — …"). When the capability read failed, no chat
  grant is offered or made and the reason is shown; Allow once still works.
- `presentInteraction` option `sessionPolicy: { toolsetOf?, ask?, maxRiskRank? }`; the mode is read from the controller
  (`sessionPolicyStatus()`), never from a host prop: Deny / Allow once / Allow
  for this chat / "Allow all <toolset> tools for this chat" (one per toolset present in the batch: the call's
  `toolset`, else the host's `toolsetOf` from `GET discovery/tools`; never guessed) / Allow all enabled tools
  (unchanged). What the gateway did not store (`clamped`) shows as "Not covered: send_email (not authorized)" after
  the decision and on the next approval. `WORKFLOW_INTERACTION_LABELS` adds `allowKindForChat`,
  `localChatPolicyNote`, `localRunPolicyNote`; `WorkflowToolApprovalInteraction` adds `approveKinds`, `scopeNote`,
  `notCovered`; a decision callback may resolve to `{outcomeNote}`.
- The ledger record `abstract.tool_policy_decision` folds to an activity line ("Allowed by this chat's policy (set
  by admin at …)" / "Denied by this chat's policy", kind `tool_policy_decision`, rendered as one discreet line; a
  record with no identifiable call or an unknown decision adds nothing), never an interaction; the covered calls' tool rows carry the provenance
  (`WorkflowToolActivity.policy`, `callId`). Helpers `toolPolicyDecision`, `toolPolicyDecisionText`,
  `sessionPolicyClampedText`.
- `isLocalObjectUrl` decides with the URL parser (a leading control character before `blob:` is local: download, no
  new tab).
- Scope and reach: every policy response's top-level `scope` (`{approve, deny}`, the gateway's words)
  is shown exactly as served after a decision ("Applies: …") and in a policy summary line, or "The gateway did not
  say where this grant applies."; `SessionToolPolicy.scope` (the client carries it). "Always deny <tool>/<toolset> in
  this chat" under More, stating its reach (every run, automations included; wins over a later approval), sent with
  the current revision; a 409 says "Someone changed this chat's policy; re-read" and refreshes. A later "Allow once"
  on a denied tool is reported as refused by the gateway. The approve description says that tools reaching
  model-chosen destinations are included unless set to Ask. Writes go to the ROOT run's session only (a client bound
  elsewhere, or an unknown root session, is refused).
- With ui-kit's client: `SessionToolPolicyClient.reset(ifRevision?) → {revision?, scope?}`; resets and
  denies are revision-guarded (read first when unknown, including the client's last-answer `revision`); no revision →
  a labeled refusal; a client's own refusal is labeled "This chat's policy was not changed: …". A `tsc` check pins the
  twin's exact equality with the kit's shape.
- Check: `check_session_policy.mjs` (new), with a `tsc` check that the client twin equals the kit's type.

### Tool selection and the model picker: one tool editor, a picker that names the gateway default (ui-kit; backlog 0033, 0034)

Implements ADR 0001 for tool selection and the provider/model/reasoning/MTP picker. Supersedes
backlog 0015 (the gateway already serves `approval_default`; the kit now reads it) and 0016 (the
kit tool editor is `ToolModeEditor`, with an `allowListOnly` mode for allowlist pins).

- `ToolModeEditor` (+ console island `mountToolModeEditor`): Off / Ask / Auto per tool, grouped
  by toolset with a Mixed group control whose Auto reaches only risk rank ≤ 2 tools (the cap is
  said in words), search, risk and state badges, the gateway's reason for a tool it does not offer,
  a "Default: X" chip on a row that overrides the layer below, "Use the gateway's" (app layer) /
  "Use my defaults" (session layer), `allowListOnly`, and an optional `AfOverrideRow` frame.
- `tool_plan.ts`: `normalizeToolCatalog`, `resolveToolModes`, `setToolMode`, `planRunTools`,
  `withRunTools`, `toWorkflowApprovalPolicy`, `trustAfterApproveAll` and the dialect edges of
  the word "approve". Layers are sparse; a tool the gateway does not offer is never offered;
  `_runtime.tool_policy` is sent once any layer holds a choice, and omitted (a stale key removed)
  otherwise so the gateway's stored grant applies.
- `createToolLayerStore`: `af.tools.app.<interface>.<identity>` and
  `af.tools.session.<identity>.<session_id>` (newest 100), "Saved in this browser".
- `ToolPolicyEditor` (deprecated, one minor): reads the served `approval_default` first;
  `default_approval` stays an alias; a row decided by `TOOL_POLICY_DEFAULTS` is labeled
  "Kit default"; `toolPolicySelectionToLayer` converts its value.
- `ProviderModelPicker`: `fetchGatewayDefault` ("Gateway default · ollama / qwen3 · reasoning high
  · MTP depth 3", also used for capability discovery), `reasoningLadder` (unadvertised levels
  disabled), `unknownReasoning: "allow-override"` (Set anyway), `layout: "compact"`, `pinned`;
  saved values the gateway no longer lists read "(saved)" (was "(saved; not advertised)" /
  "(saved; not available)").
- `gateway_models.ts`: `gatewayTextDefault`, `createGatewayModelTransport`, `reasoningLadderFrom`,
  `withRunModel`; the routes in `gateway_paths.ts`.
- Details: a layer key that changes no tool's mode (a removed or
  not-offered tool, a bare "approve", a diff the gateway default caught up with) no longer sends
  `tool_policy` (`effectiveToolLayers`, `hasToolChoices(catalog, layers)`); the gateway's failure
  answer `{items: [], error}` is an error, `catalog_warnings` are shown (`ToolModeEditorForPayload`,
  used by the island, never throws); the picker re-reads a new `fetchGatewayDefault`, says "none
  configured" / "could not be read", and shows the gateway's warnings instead of naming an unusable
  default; "(saved)" only for the mounted value and never while its list failed; the store rebuilds a
  lost session index and reports unreadable values (`dialect`, `onDropped`); the tool search uses
  `--font-size-input`; the session chip names the gateway when that is the inherited source.
- Checks: `check_tool_plan`, `check_tool_mode_editor`, `check_gateway_models`; `check_route_picker`,
  `check_tool_state`, `check_speculation` (now in `npm test`), `check_islands` and `check_responsive`
  extended.

### Tool selection: a chat's tool policy on the gateway (ui-kit; session tool policy contract v1; backlog 0033)

- `session_tool_policy.ts`: `SessionToolPolicyBody`, `SessionToolPolicy`, `SessionToolPolicyClient`,
  `sessionToolPolicyCapability`, `createSessionToolPolicyClient` over `GET | PUT | POST | DELETE
  /api/gateway/sessions/{session_id}/tool-policy` (409 `revision_conflict` →
  `SessionToolPolicyConflictError`; `clamped` passed through; an unsupported client rejects every call
  with "The gateway cannot store conversation policies"); `sessionToolPolicyRoute` and
  `SESSION_ID_PATTERN` in `gateway_paths.ts`.
- Bridge with the tool layers: `sessionPolicyFromLayer` (auto → approve, ask → ask, off → deny) and
  `layerFromSessionPolicy`.
- `createToolLayerStore({sessionPolicy})`: `loadSession` / `saveSession` / `resetSession` go through the
  gateway when it supports the policy, else this browser, labeled (`TOOL_LAYER_GATEWAY_WHERE`,
  `TOOL_LAYER_BROWSER_FALLBACK`).
- `ToolModeEditor`: `storage` (which storage applies, and why not the gateway) and `policy` (clamped
  entries, `set_by` / `set_at`).
- Guarded writes: every PUT and DELETE is revision-guarded (the revision of every answer is kept;
  `reset(ifRevision)`; an unguarded write is refused, `SessionToolPolicyRevisionError`); a save carries
  the entries this catalog cannot see and the request's selectors; dot-only session ids are refused;
  an unadvertised method is not sent; the user-facing noun is "chat".
- Scope and reach: the served `scope` is passed through and rendered verbatim; the store never
  POSTs (a merge only adds); model-chosen-destination tools at Ask always go to `ask`; Off on a
  gateway-stored chat says it reaches every run, automations included; the session id is the root
  session.
- Checks: `check_session_tool_policy` (new); `check_tool_plan` and `check_tool_mode_editor` extended.

### Voice: voice in / voice out as standalone components, one microphone button, the voice library (ui-kit; backlog 0035)

- **`AfVoiceOutput`** (voice OUT: output device + **Test** chime on the chosen speaker, **Reply volume**, **Mute**)
  and **`AfVoiceInput`** (voice IN: input device + **Test**, a live level meter, **Show names**, **Input level**)
  render alone, with no section around them, wherever voice settings appear. Controlled: the value may be the
  whole preferences, `onChange` returns it merged.
- **`AfVoiceSection`** renders its Output and Microphone groups with these two components (same rows, same checks).
  New props: `rows` (`{tts: false}` fixes the entity's ignored TTS override row; `mute` and `capture` are opt-in),
  `ttsSlot` (a host-owned voice in Engines), `voiceLibrary` (supersedes `createVoice`, kept as an alias),
  `previewVoice` (**Play sample**), `fetchLanguages` (Spoken language from `GET voice/languages`; the hardcoded
  10-language list is gone: one 15-language table, `VOICE_LANGUAGE_LABELS`), `captureDefaults`, `levelSource`.
  New preferences `reply_muted`, `capture_mode` (**Hold to talk** / **Tap to talk**), `auto_send` (**Send what you
  say automatically**); `gatewayVoiceOptions(prefs)` maps them to the hook.
- **`useGatewayVoice`**: `subscribe_level` (the meter moves during a real recording, not only during Test; a
  subscription, so only `AfVoiceLevelMeter` / `useVoiceLevel` re-render, never the hook's owner), `muted`
  (gain 0 at once, the volume kept), `capture_mode` (`"toggle"` never stops on a pointer release),
  `voice_capture_mode`, `add_transcript_listener`. Every returned function keeps a stable identity.
- **`AfVoiceMicButton`**: one wording ("Hold to talk" → "Recording — release to send"; "Tap to talk" → "Recording —
  tap to stop"), a live meter, "Recording… 3 s" / "Transcribing… 4 s · route"; a tap in hold mode is discarded
  with a hint. `mode` is read with `voiceCaptureMode()` (anything but "toggle" is hold: a stored value never crashes
  the page); a hook in the other capture mode renders the button disabled with the reason and a console error,
  never a render error. Replaces the Code, Observer and Entity buttons.
- **`useVoicePreferences(storageKey)`** (same-tab and cross-tab sync) and **`useVoiceDefaults(fetchDefaults, key)`**
  replace the three app copies.
- **Voice library**: `VoiceLibrary` (`list` / `rename` / `remove` / `share` over `voice/clones[/{id}]` and
  `voice/clones/{id}/deploy`) and **Manage voices** (`VoiceLibraryPanel`: Rename, Delete asked twice, Share for
  administrators; built-in voices are not listed; a refusal is the gateway's sentence). `VoiceCreation.clone` takes
  `provider` / `model`; "From a recording" gains **Record** from the chosen microphone with a live meter.
- **Gateway voice routes** in `gateway_paths.ts`: `GATEWAY_VOICE_ROUTES`, `voiceClonePath`, `voiceCloneDeployPath`,
  `runVoiceTtsPath`, `runTranscribePath`, `entityVoicePath`.
- **Microphone release**: `recordSample` honours an abort at every step: a Stop, or leaving the
  panel, while the microphone is still opening closes it as the stream arrives (`recordingAbortError()`); the hook
  honours a stop during its pending start. A muted preference always shows **Unmute**.
- **Console islands**: `mountVoiceSection`; `mountVoiceSettings` props carry `voiceLibrary` and `previewVoice`.
- Checks: new `check_voice_widgets.mjs`; `check_voice_section.mjs`, `check_voice_library.mjs` and
  `check_voice_hook.mjs` extended (the hook is executed with fake media APIs: the level moves during a real
  recording); shared harness `scripts/voice_harness.mjs`.

### App shell: the signed-in identity, the top-right order, the drawer system (ui-kit, panel-chat; backlog 0036)

- **Who is signed in** in the top-right cluster: `AfTopBarActions` `identity="badge" | "menu"`
  (the menu: "Signed in as …", "Gateway <host>", **Copy user id**, **Disconnect**; kit tooltip), read from the
  connection status's `gateway.principal` (the gateway's `GET /api/gateway/me`): `AfPrincipal`,
  `principalFromConnection`, `principalLabel` (user id; `tenant/` only when the tenant is not
  `default`), `gatewayHostLabel`. `GatewayConnectionState.gateway` now types `principal` (tenant,
  roles, scopes, source, admin, …), `auth` and `routing`.
- `AfTopBarActions.connection` takes `useGatewayConnection()`'s return value; the pill and the
  menu's Disconnect call its `signOut()`, then the new `onSignOut` only when the disconnect happened
  (`useGatewayConnection().signOut()` now resolves `true` / `false`, never rejects; with the legacy
  `connection` shape `onSignOut` is ignored and `onDisconnect` alone runs). A failed disconnect shows
  "Disconnect failed" beside the pill. The identity renders only while the phase is connected.
  **One verb**: the in-flight pill now reads "Disconnecting…" (was "Signing out…"), matching
  "Disconnect" in the pill and the menu. **Order changed and pinned**:
  extras · docs · assistant · appearance · about · identity · pill (app `extraActions` now lead the
  cluster instead of sitting before the pill). The pill's wording is pinned.
- The cluster owns the Appearance dialog when given `appearance={{ value, onChange }}`; `about.fetch`
  (the host's gateway fetch) GETs `api/gateway/about` each time About opens (`fetchAboutVersions`);
  `about.extra` / `AfAbout.extra` / `AfAboutDialog.extra` hold host content in the dialog. `AfMenu`
  takes a non-interactive `header`.
- `--af-topbar-h`: the cluster publishes its header's bottom edge; `AfDrawer` and the drawer system
  take `topOffset: "auto"`; the variable is removed when the cluster unmounts. **Behaviour change**:
  `AfDrawer` now moves focus in on open (a text field is skipped on touch screens) and back to the
  opener on close when focus was inside (`manageFocus={false}` opts out). `DocsAssistantDrawer`
  keeps its earlier behaviour (`manageFocus` default false; opt in with `manageFocus`).
- `AfDrawerSystem`: left and right panels, rail or drawer mode, vertical-text tabs, `keepAlive`
  "visited" | "always", a per-panel error boundary, `fill` canvas panels (`--af-panel-w`,
  `onResize`), per-panel widths and the docked-only open panel under one storage key, a
  `request: "id#nonce"`; `AfPanelHeaderActions`. `AfRailDrawer` is now a thin wrapper over it (same
  markup; a numeric width stored by 0.8.9 is kept, including across later writes). **Behaviour
  changes of the wrapper**: widths are now per panel (0.8.9 shared one width across all panels; the
  stored legacy width stays every panel's width until that panel is resized), and the wrapper now
  writes the open panel into its `storageKey` (it still never restores it: `restoreActive={false}`).
  A panel's `headerActions` render inside a small error boundary too. `AfAppShell` composes header,
  cluster, drawer system and nav.
- panel-chat: `docsAssistantPanel(source, fetchGateway, opts)` / `DocsAssistantPanelContent` and
  `assistantDrawerPanel(opts)` (drawer-system panels; `DocsAssistantDrawer` is unchanged and
  takes `topOffset: "auto"`).
- Console islands: `TopBarIslandProps.identity` (+ `connection.status` / `connection.me`, the
  console's own `/me` body, `connection.signOutError`), `islandConnectionStatus` (null unless the
  phase is connected) and `mountDrawerSystem`; apiVersion stays "2".
- Checks: `check_app_shell.mjs`, `check_gateway_connection.mjs` (the connection hook's behaviour,
  first check of it), drawer-system block in `check_rail_viewer.mjs`, About fetch/extra in
  `check_about.mjs`, panel-chat `check_docs_panel.mjs`.

## 0.6.4 - 2026-10-27

Packages: `@abstractframework/ui-kit` 0.8.9.

### Added

- **Voice picker follows the gateway's voice library** (AbstractGateway 0.16.0): `VoiceSettings` (and so
  `AfVoiceSection`) groups voices into **Your voices**, **Engine voices** and **Shared voices** (the built-in voices
  and the voices the administrator shares), shows each voice's native language, filters by language (**Voices that
  speak**, shown when the catalog has several; it starts over when the speech provider changes and when one language
  is left), and shows the selected voice's description. A voice with no native language and no listed languages
  (`languages: []`, e.g. remote/OpenAI voices) is unrestricted and passes every language filter. A clone is recognised
  by its record's `kind` as well as `voice_kind` (the gateway's catalog merge sets `voice_kind: "voice"` on a clone an
  engine also lists). Helpers: `voiceGroup`, `voiceLanguage`, `voiceLanguages`, `voiceSpeaks`, `voiceLanguageLabel`.
- **Create a voice**: `VoiceSettings` / `AfVoiceSection` take `createVoice: VoiceCreation` (`design` = the gateway's
  `POST voice/design`, `clone` = `POST voice/clones`); the panel (`CreateVoicePanel`) offers the injected modes, from a
  description (with a language, English by default) or from a recording (its language **Detect from the recording**
  by default: no `language` is sent and the gateway identifies it), with a name, and selects the new voice when it is
  ready, merged into the preferences as they are then. One request at a time (the mode tabs and Create are disabled
  while it runs); a result that arrives after the panel is gone is dropped. Without `createVoice` nothing changes.

## 0.6.3 - 2026-10-26

### ui-kit 0.8.8

- **Triggers in words** (UX review 2026-10-25, defect #2). New `triggerWords(trigger, connections,
  mailboxes, served)`: a schedule is the Gateway's served sentence in the account's zone ("On a
  schedule" without it), "By hand", "When mail arrives in me@example.org", "When Release notes has a
  new item", "When CI hook is called" — never a source id. `triggerSummary()` and `compactCadence()`
  use it (their `feed.item@1` / `schedule@2` fallbacks are gone; "manual runs only" reads "By hand").
  `nextRunLabel()` says "when something new arrives" for a mailbox, feed or webhook trigger. The
  client gains `listTriggerConnections()` (`GET /api/gateway/triggers/connections`) and
  `listMailboxes()` (`GET /api/gateway/me/email/accounts`); types `TriggerConnection`, `Mailbox`.
- **What arrived, above the task** (defect #3). `AutomationPanel` takes `occurrenceEvents` (each
  run's `input_data.event`) and shows "Release notes · 1 new item: “Release 0.13” · 15:13"
  (`occurrenceEventCard()`); a run whose text carries the task verbatim shows the task alone, the
  raw text (trigger header, framed events, JSON) behind **What the agent received**. The run's
  meta line reads "Run #3 · on schedule · today 08:00" (`whenWords()`, the served zone).
- **No jargon in the person's view** (defects #4–#6). The panel header shows the flow's name
  (`workflowName`, as **Flow**) instead of the target id, a **Files** button instead of the folder
  path, and no revision; all three are under the collapsed **Details** card (was "Definition").
  "Runs", "No runs yet.", "Load earlier runs", **Discuss this run** (was "Discuss — fork at this
  occurrence …"), "a new conversation" instead of "session". New check `check_trigger_words`.
- **"Flow", not "workflow"** (defect #5): the Edit form's picker is labelled **Flow**, the tool
  choice reads **Use the flow's default tools**, and `WorkflowPicker` says **Choose a flow** /
  **Loading flows…**.
- **Flows that run by themselves are listed** (re-review #1). In any-interface mode
  (`interfaceId: null`, a launcher) an entrypoint that declares no interface but carries an
  automation trigger in the row's `automation_defaults` is listed (`entry.automationTrigger`),
  its detail line the trigger in words ("When a feed has a new item · @0.0.0"); new
  `WorkflowPicker` prop `entryDetail(entry)` lets the host name it with the person's feeds and
  mailboxes ("When Python news has a new item").
- **Edit names the flow** (re-review #5): the Edit form's **Flow** picker shows the flow's name
  for a value the list carries under another version (`flowNameOf`), never
  `Python-digest@0.0.0:92abf314`; the **Details** title no longer carries "revision N" (the
  Revision row is inside); the Edit hint reads "runs that a new schedule would have had in the
  past are not made up" (was "a new interval never fires past ticks").
- **Run card** (re-review #14): no empty Trigger bubble for a flow that reads only what arrived;
  the answer line uses the run's time format ("completed · today 17:29", UTC in its tooltip); a
  console test (every event `data.test === true`) reads **Test event**.
- **The gateway's words win** (AbstractGateway 1613d05c): `triggerWords` / `triggerSummary` use the
  summary's served `trigger_text` when present (the helper is the fallback), and the picker lists
  an entrypoint the gateway marks `triggerable: true` (`entry.triggerable`).

## 0.6.2 - 2026-10-15


### Added

- ui-kit `AfVoiceSection` shows the gateway's served hint (`VoiceRouteDefault.hint.sentence`) under a configured engine line.

### ui-kit

- **Calendar schedules (round 16, R16.1).** `AfScheduleDialog`'s **When** offers Repeat (every N
  minutes, hours or days, a fixed UTC interval as before), **Daily** at HH:MM, **Weekly** (day
  chips that show their state: tinted with a check mark when on) at HH:MM, **Monthly** on day 1–31
  or "last" at HH:MM, **Once at…** and **When an email arrives**. Every schedule is written as
  `schedule@2` (`{kind, …}`); no time zone is sent — the Gateway stamps the owner's account zone.
  For every schedule kind (Repeat with its bounds included) the line under the section is the
  Gateway's own `first_run_sentence` (new required prop `previewSchedule`, the client's
  `previewSchedule(trigger)` → `POST /api/gateway/automations/schedule-preview`; debounced, latest
  answer wins); Daily, Weekly, Monthly and Once add the zone as "in Europe/Paris (your account's
  time zone)", a kit tooltip, and **Change in preferences** (`onOpenPreferences`). The kit
  composes no schedule sentence (`schedulePreview()` keeps the email line only). Switching
  kinds keeps what was picked. Max runs and stop at apply to the calendar rules too.
- **Served next run everywhere.** `AutomationPanel`'s header, `automationTiming()`, the new
  `nextRunLabel()` and `controlHint("run_now")` read the Gateway's `next_run_at` /
  `next_run_local` (cut to "2026-10-09 08:00 Europe/Paris", no clock or zone arithmetic) and
  every schedule's `schedule_rule_text` (Repeat and `schedule@1` rows too: the card line reads
  "Every 24 hours (UTC) · last 3 h ago · next in 14 h"); `next_fire_at` is no longer read. The Edit form edits a
  calendar rule (kind, days, day, time) and keeps the automation's time zone and limits; it needs
  the panel's new required `previewSchedule` prop.
- **`AfTimeZonePicker`** — the account time zone in settings and preferences: a searchable
  combobox over the Gateway's `time_zone.choices`, "Gateway default (<zone>)" first (= `null`);
  island `AfConsoleIslands.mountTimeZonePicker` for the Gateway console.
- Wording: `automation_controls.json` gains a `schedule` block (kind labels, day words, the
  time-zone line, tooltip and link, error sentences) for the clients that vendor it byte for byte.
- Fixtures: `list.json` rows carry the served schedule facts and a `schedule@2` daily row;
  `trigger-sources.json` lists `schedule@2`. New check `check_schedule_when.mjs`.

## 0.6.1 - 2026-10-08

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.8.6 | updated (patch: 15 icons — `image`, `video`, `camera`, `music`, `database`, `branch`, `loop`, `variable`, `minus`, `divide`, `function`, `zoomIn`, `zoomOut`, `fitView`, `lock`; `ICON_NAMES`) |

`@abstractframework/panel-chat` 0.4.1, `@abstractframework/app-server` 0.1.12,
`@abstractframework/monitor-active-memory` 0.2.2, `@abstractframework/monitor-flow` 0.1.10,
`@abstractframework/monitor-gpu` 0.1.10 and `@abstractframework/monitor-memory` 0.1.10 are unchanged.

### ui-kit

- Icons: 15 new glyphs on the 24-grid, stroke 2 — `image`, `video`, `camera`, `music`, `database`, `branch`, `loop`, `variable`, `minus`, `divide`, `function`, `zoomIn`, `zoomOut`, `fitView`, `lock` (AbstractFlow's node palette, canvas cards and canvas controls draw them instead of stand-ins). New export `ICON_NAMES` (every name, declaration order; the build fails when a name is missing from it) so a consumer can test its own mapping. New docs page [Icons](docs/icons.md): every name with its grid and typical use, the style rules, light and dark contact sheets (`docs/assets/icons-{light,dark}.svg`, generated by `ui-kit/scripts/generate_icon_sheet.mjs`; the test fails on a stale sheet). `check_icons.mjs`: the union, `ICON_NAMES` and the docs table are the same set, every icon renders a shape on its grid, no two icons are identical.

## 0.6.0 - 2026-10-05

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.8.5 | updated (minor: tooltip, tool state badge, schedule-dialog Workspaces slot, WorkspaceChooser v2; rail drawer, file viewer, audio player, settings rows, voice section, relative time, compact About card, Unarchive control, automation timing line; **breaking** About props and a required `AfVoiceSection` prop, see the migration notes) |
| `@abstractframework/panel-chat` | 0.4.1 | updated (minor: tool sandbox line; `DocsAssistantDrawer`, the one Docs assistant of the console and every app; `FileViewer`, `useWorkspaceFilePreview`, in-place workspace previews, audio playback); peer `@abstractframework/ui-kit` `^0.8.0` |

`@abstractframework/app-server` 0.1.12, `@abstractframework/monitor-active-memory` 0.2.2,
`@abstractframework/monitor-flow` 0.1.10, `@abstractframework/monitor-gpu` 0.1.10 and
`@abstractframework/monitor-memory` 0.1.10 are unchanged.

### ui-kit

- `AfTooltip` / `useAfTooltips` and the framework-free `bindAfTooltips` (console islands `bindTooltips`, additive, apiVersion stays "2"): one themed tooltip for icon buttons — 150 ms delay, shown on keyboard focus, hoverable, hidden by Escape / press / scroll / resize, placed above (flipped below) and kept inside the viewport, inverse surface from the active theme, `aria-describedby` while shown. New `--z-tooltip` (1200) token. Check `check_tooltip.mjs`. Docs: modal.md "Tooltip".

### ui-kit 0.8.5

- `ToolPolicyEditor`: a tool may carry a server-reported `state` (`ToolStateBadge` = `{label, tooltip?, tone?: "ok" | "warn" | "danger"}`), shown as a badge under the tool's name with the kit tooltip carrying the server's sentence (focusable when it has one). AbstractCode passes the gateway's command-sandbox state of its process-spawning tools ("Sandboxed to this run's workspaces"); the kit never derives a state. `check_tool_state.mjs`.

### panel-chat 0.4.1

- The command sandbox of a tool call: `toolSandbox(result)` reads the ledger's `output.sandbox` evidence (AbstractCore's `Sandbox.describe()`) into one line — `Sandbox: macOS sandbox-exec · 4 workspaces enforced` from the evidence's own `label`, or `Sandbox: none — refused` — plus the enforced paths (the run's folder, allowed rows with their mode, refused rows, the count of built-in refusals); `ToolSandboxLine` renders it. `workflowEvidence()` carries it as `WorkflowToolActivity.sandbox` and `ToolActivity` shows it first in the call's detail. Exported for AbstractObserver's run view. `check_tool_sandbox.mjs` on a seeded ledger.

### ui-kit 0.8.4

- `AfScheduleDialog`: new optional `workspaces` slot, rendered as a visible group after Tools (named **Workspaces**; the chooser inside carries the one visible title). The host puts the `WorkspaceChooser` at the run level there and merges the value into `target.input_data.workspace` in its `onSubmit`; the dialog sends nothing workspace-shaped. The **Advanced** disclosure is gone: its fields (title; for Repeat: first run at, stop after this many runs, stop at) are now the visible **Title and limits** fieldset. The dialog has no disclosure. `check_automation_panel.mjs` covers both. The `.af-schedule__advanced` CSS rules are kept, unused, so the console theme copy does not change.

### ui-kit 0.8.3 (0.8.2 was an interim pack of the same work)

- **Breaking (unreleased 0.8.1 API):** `WorkspaceChooser` v2 on the gateway's round-11 workspace model (three levels, no shared workspace). One component, `level` = `"gateway"` (the admin's eligible set; a row's mode is its cap) | `"account"` (an account's default, humans and entities) | `"session"` (one conversation's subset, stored on the session by the gateway) | `"run"` (a one-off run: nothing is PUT, the host keeps the value and passes the gateway's dry run). Top line "Gateway: <gateway_summary>" verbatim (not at the gateway level); posture segmented control ("Deny everything, allow listed workspaces" / "Allow everything, refuse listed workspaces"); rows `path · Read & write | Read-only | Refused · remove` grouped as Allowed / Refused workspaces, a mode above the gateway's cap `aria-disabled` with the kit tooltip "The gateway allows this workspace read-only"; **Everything else** under the second posture; "Add a workspace path" (+ **Choose…** through a `choose` callback); **Follow the gateway policy** (account) / **Use my default** (session, run) as state-showing switches sending `{configured: false}`; the effective line verbatim; a `footer` slot. Every change is ONE `save(payload)` (full body) or `onChange(value)`; a refusal shows the gateway's sentence + "Not saved.". Removed: the Shared workspace row and every shared-workspace string, `mode="automation"`, `onPut`, `workspaceAccountView`, `workspaceSelection*`, the old body helpers. New helpers: `workspaceChooserClient(request, target, base)`, `workspaceDryRun`, `workspaceAsState` / `workspaceAsPolicy` / `workspaceAsEffective` (loud on an older answer), `workspaceErrorSentence` (reads `{detail: {message}}`), the payload builders and `workspaceModesUnderCap`. Wording table updated (36 keys; "workspaces", never "folders"). Console islands: `mountWorkspaceChooser` takes the new props and `workspaceAsState` is exported (additive, apiVersion stays "2"). `check_workspace_chooser.mjs` (96 checks).

### ui-kit 0.8.1

- `WorkspaceChooser`: the one workspace chooser of the console's per-account modal, AbstractCode, Observer, Flow and the AbstractAssistant (which copies `WORKSPACE_CHOOSER_TEXT` verbatim), on the gateway's round-9 FINAL model — two dimensions only: the posture ("Deny everything, allow listed workspaces" / "Allow everything, refuse listed workspaces") and, per workspace, **Read & write** / **Read-only** / **Refused**. It shows the posture, the **Shared workspace** (always on, Read & write), one row per workspace the gateway lists, grouped as **Allowed workspaces** / **Refused workspaces**, with the account's choice (lower, never raise: a mode above the admin's is unavailable, with the reason as a tooltip), under "Allow everything, refuse listed workspaces" also **Everything else** (the default mode) and an add row (a workspace Read-only or Refused), and the gateway's effective line verbatim ("Deny everything, allow listed workspaces · Shared workspace (rw) · /data/project (rw) · /archive (ro)"). Under "Deny everything, allow listed workspaces" one sentence says only the gateway admin can add workspaces. Account mode = one `PUT /api/gateway/workspace/policy/{account}` per change (`{folders: [{path, mode: "ro"|"deny"}]}` or `{default_mode: "ro"|null}`), a refusal shows the gateway's sentence with "Not saved."; automation mode = the automation's (or one run's) stored set (`input_data.workspace_allowed_paths`, narrowing only). Prop-driven, no route baked in; `workspaceChooserClient(request, account = "me", base)` refuses an answer without the FINAL model. No policy logic: no path checks, no clamp.

### ui-kit 0.8.0

- `AfRailDrawer`: the vertical rail drawer shared by AbstractEntity and Continuum Teams — an icon rail at the right edge with the panel beside it, resizable by pointer and keyboard (width persisted under `storageKey`), collapsing to icons, docked from 1024 px and floating below, 44 px targets.
- `AfFileViewer` + `AfCodeBlock` / `highlightCode()`: one file preview for every client (Markdown through the host renderer, highlighted code, JSON, images, audio, PDF, text; size and date header; download). Highlighting is dependency-free and wraps long lines instead of scrolling.
- `AfAudioPlayer`: the shared waveform audio player (play/pause, click or drag the waveform to seek, keyboard slider, elapsed / total time; flat bars with the reason when decoding is unavailable). `AfFileViewer` plays audio files with it (kind `"audio"`); helpers `audioPeaks`, `formatAudioTime`, `audioSeekTime`, `AUDIO_WAVEFORM_BARS`.
- `AfSettingsGroup`, `AfSettingRow`, `AfOverrideRow`: compact settings rows; an override row reads "Gateway default · x" until the user changes it, with **Use gateway default** to return.
- `AfVoiceSection`: the Settings → Voice page in four groups — Engines; Output (output device with a **Test** chime, Reply volume); Microphone (input device, **Test** = a 3 s recording with a live level meter played back, Spoken language, Input level 50–150 % where Web Audio allows); Replies (Read aloud, Voice latency). "Gateway default · provider / model" comes from the required prop `fetchDefaults` (`GET /api/gateway/voice/defaults`); "not set" or "unknown" otherwise. Device names appear after one microphone permission (**Show names**); Safari keeps System default and says that it does not let a page choose the output device. Preferences `input_device`, `input_gain`, `reply_volume`, `stt_language` (sent as `language` by `voiceSttRequest`), `output_device`, `read_aloud`; helpers `voiceTtsRequest`, `voiceSttRequest`, `voiceDefaultSummary`, `sttRouteText`, `transcribingLine`, `microphoneErrorSentence`, `listVoiceDevices`, `unlockDeviceLabels`, `recordSample`, `playTestTone`, `playOnDevice`.
- `useGatewayVoice`: options `output_device_id`, `input_device_id` (a missing microphone fails with a sentence instead of recording from another one), `volume`, `input_gain` and `stop_on_pointerup: false` (for tap-to-start / tap-to-stop hosts); returns `voice_ptt_since`; `transcribe` may return `{ text, provider, model }`; every failure is one sentence (recording too short, nothing heard, transcription or playback error).
- `formatRelativeTime` / `formatExactTime` / `formatShortDate` / `timeValueMs`: deterministic relative and exact times (the caller passes now; no seconds; no year within the same year).
- `automationTiming()` and its parts (`compactCadence`, `lastRunText`, `nextRunText`, `compactDuration`): the one compact line of an automation card or header, `every 24 h · last 3 h ago · next in 14 h`.
- `AutomationPanel` `hideHeader`: a host that draws its own header and controls hides the panel's; the panel starts at the definition and the occurrences and is named by the automation's title.
- Unarchive control: `AutomationControlsBar` shows **Unarchive** in place of Archive on an archived automation, enabled by the `unarchive` capability and sending `automation.unarchive` (the automation comes back paused); `ControlId` `"unarchive"`, icon `unarchive`.
- Compact About card: `AfAbout` (inline) and `AfAboutDialog` show the app's name and version, the AbstractFramework and AbstractGateway versions, six links (Website, Source, Docs, Issues, Feedback, Contact) and the copyright and licence line, never a package list. Props take `versions: AfAboutVersions` (`framework`, `frameworkNote`, `gateway`, `gatewayNote`), built with `aboutVersionsFromGateway(payload | null, error?)`; `aboutLinks`, `aboutVersionFacts` exported. `aboutRows` / `gatewayVersionRows` stay for parity with the Python helpers.
- Console islands `apiVersion` `"2"`: `mountAbout` and the top bar's `about` take `versions`; `aboutVersionsFromGateway` is exported on `window.AfConsoleIslands`.
- `ProviderModelPicker` says one plain sentence when the gateway cannot describe the selected model (`PICKER_DISCOVERY_UNAVAILABLE`), with the gateway's cause under **Technical details**; `SpeculationSelect` `hideNote`.
- `AfTopBarActions` `docs` slot: the **Docs assistant** button (book icon, first in the cluster, pressed while open), beside an app's own `assistant` (Flow's Authoring assistant, Continuum's advisor). Icons `book` and `compose`. Console islands: `mountDocsAssistant` and the top bar's `docs` (additive; `apiVersion` stays `"2"`).
- `AutomationReviseForm` is exported and embeddable (`heading`, optional `onCancel`, `submitLabel`) and styles its own fields; `VoiceSettings` `quality` prop; icons `cog`, `activity` and `unarchive`.

### panel-chat 0.4.0

- `DocsAssistantDrawer`: the Docs assistant of the AbstractGateway console and every app, one look everywhere: the user's question on the right, the answer on the left (Markdown, code, JSON, links, images per the kit's image policy), copy on every message, attachments (Attach, drop or paste; uploaded to the conversation's session and sent as `context.attachments`), live streaming, Stop, an icon-only **New conversation** and close in a compact header, and one footer line naming the grounding. Props `open`, `onClose`, `source: { app, name }`, `fetchGateway`, `connected`, `suggestions?`, `placeholder?`, `width?`, `topOffset?`. It reads the app's llms.txt from `GET /api/gateway/docs/corpus?app=<id>` (AbstractGateway 0.13.0) and runs the gateway's shipped `docs-qa` workflow, one gateway session per conversation (`use_session_history`); no corpus is an error, never an ungrounded answer. The stateless `DocsAssistantPanel` and the transport pieces (`makeDocsQaAsk`, `docsQaStartBody`, `docsCorpusPath`, `docsAnswerFromRun`, `docsReplayNote`, `sseFrames`, `DOCS_QA_WORKFLOW`) are exported.
- Docs assistant history: the start body says `kind: "docs"` (AbstractGateway 0.13.0 records the session as a docs chat, so no conversation list shows it) and pins `docs-qa` 0.1.1 like the terminal console; a **Past conversations** icon lists this app's docs chats (`GET runs?root_only=true&kind=docs`, titled by their first question), reopens one to continue it, and archives one with an inline confirmation (`POST sessions/{id}/archive`). Exports `loadDocsHistory`, `loadDocsConversation`, `DocsHistoryList`, `DOCS_SESSION_KIND`.
- `ChatMessage.attachments`: per-message attachment chips (a card's `attachments` prop still wins).
- Chat Markdown: `_emphasis_` and `__strong__` render (CommonMark flanking: `snake_case_names` and paths stay literal).
- Chat Markdown: fenced code blocks are highlighted with the kit's tokens (ui-kit `highlightCode`, the same as `AfCodeBlock`) and carry a **Copy** icon (`pc-md_codeblock`, `pc-md_copy`); the `<pre class="pc-md_pre"><code class="language-x">` structure is unchanged.

### panel-chat 0.3.1 (folded into 0.4.0)

- `FileViewer` (the kit's `AfFileViewer` with panel-chat's `Markdown`) and `useWorkspaceFilePreview` (a bounded loader through the host's `fetchGateway`: text up to 1 MiB, images, audio and PDF as object URLs).
- `WorkspaceBrowser` previews a file in place (no "Open" button); rows show size, generated date and a download icon; the root shows once as a short name with Open folder / Copy path icons (`fileActions`, `onOpenFolder`, `copyText`).
- Audio files and chat media audio play in the kit's `AfAudioPlayer`.

### Migration notes

- Apps update `@abstractframework/ui-kit` to `^0.8.0` and `@abstractframework/panel-chat` to `^0.4.0`, replace their own docs assistant with `DocsAssistantDrawer`, serve their `llms.txt` as `text/plain` at `/llms.txt` (the gateway reads it from the running app) and open the drawer from the top bar's `docs` slot. `AssistantPanel` stays for app-specific assistants.
- `AfAboutDialog` and the `about` prop of `AfTopBarActions` take `versions` (from `aboutVersionsFromGateway`); `extraRows` is removed. Console pages built for islands `apiVersion` `"1"` switch `extraRows` to `versions`.
- `AfVoiceSection` requires `fetchDefaults` (`GET /api/gateway/voice/defaults`, served by AbstractGateway 0.13.0 and later); TypeScript reports the missing prop at build time.
- Pages that copy the kit's CSS blocks (the AbstractGateway and AbstractCore consoles) re-sync `theme.css`: it adds the About card, audio player, rail drawer, settings rows and voice section styles.

## 0.5.3 - 2026-10-03

### ui-kit 0.5.2

- Automation forms support shared workflow selection and a compact responsive scheduling layout. Automation headers identify the target workflow; history-budget help distinguishes inherited history from working context.

- Add shared MultiSelect and AutomationToolsPicker controls for automation creation/editing. Tool selection preserves explicit empty lists, respects saved ceilings, and keeps unrelated workflow inputs.

- Streaming narration decodes split chunks and final JSON lines without a trailing newline, reports malformed or incomplete streams, and cancels promptly when stopped.

### panel-chat 0.2.5

- Automation answers support the shared narration controls, with an animated loading spinner. User and trigger cards have a distinct background and align to the right.

## 0.5.2 - 2026-10-02

### ui-kit 0.5.1

- Automation creation and editing expose the growing-context token budget only in Growing mode.
- Email result sends completion results to the selected Recipients; these fields no longer change email-tool permissions. Recipients appear only when result email is enabled.

## 0.5.1 - 2026-10-01

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/panel-chat` | 0.2.4 | its ui-kit peer range accepts `^0.5.0` (0.2.3 required ui-kit up to 0.4.x, so apps on ui-kit 0.5.0 failed to install) |

Every other package is unchanged from 0.5.0.

## 0.5.0 - 2026-10-01

### ui-kit 0.5.0


- `@abstractframework/ui-kit`: `ProviderModelPicker` takes `inheritLabel` (the inherit choice of
  the reasoning and MTP selects; default unchanged) and `optionsInDefaultMode` (`false` shows
  reasoning and MTP only for a custom provider/model). `VoiceSettings` takes `intro`, `delivery`,
  `showReset`, `defaultHint` and `voiceDefaultLabel`. The console islands add
  `mountProviderModelPicker` and `mountVoiceSettings`, so the gateway console renders the same
  pickers as the apps. Checked by `scripts/check_route_picker.mjs` and `check_islands.mjs`.

- `@abstractframework/ui-kit`: the sign-in card's **Gateway token** field is no longer offered to password managers: `autoComplete="off"` (was `current-password`) plus the standard ignore attributes `data-1p-ignore`, `data-lpignore="true"`, `data-bwignore`. A manager reacting to it showed a "Keychain Not Found" toast on sign-in. Paste still works.

### Added

- `@abstractframework/ui-kit`: a row actions menu. `AfMenu` (React) and the `af-menu` classes for
  plain HTML: a compact "⋯" button that opens a short list of the actions that apply (no disabled
  items). Arrow keys, Home / End, Escape and an outside press work; the list flips upward or
  leftward at the viewport edge and is never clipped by a table or a modal. Plain-HTML pages bind it
  with `AfConsoleIslands.bindMenu(button, list)` (`bindAfMenu` in the package).
- `@abstractframework/ui-kit`: `af-modal--wide` (`AfModal size="wide"`), a modal up to 1120 px wide
  for management panels that hold a table.
- `@abstractframework/panel-chat`: chat messages can carry generated media (`media`: images, audio and
  video shown inline with a link to the raw file), the reasoning of a finished reply (`reasoning`,
  collapsed under "Thinking"), their own stat chips (`stats`), and a pending reply can say what it
  waits for (`live.label`, e.g. "generating image") instead of "streaming".
- `@abstractframework/ui-kit`: the console islands bundle gains `mountSandboxChat(el, props)`: the
  panel-chat thread and composer (Attach button, drop and paste to attach, attachment chips, hold to
  dictate and a speaker on replies through `useGatewayVoice`), driven by the host with `update(props)`.
  The AbstractGateway console's Sandbox renders its chat with it.

### Fixed

- `@abstractframework/ui-kit`: a modal's focus trap (`bindAfModal`, islands `bindModal`) no longer
  counts the controls inside a closed `<details>` (their summary stays reachable). In Chromium,
  Tab from the last summary used to leave the dialog.
- `@abstractframework/ui-kit`: `WorkflowPicker` + `useExecutableWorkflows()` — the shared workflow chooser. It lists only the workflows the gateway returns for the app's interface (`GET /api/gateway/bundles?executable_for=<interface>`), grouped "Shared" and "Mine", with "Gateway default" first and the version as a small detail; it has no "show all" switch and fails with a sentence when the gateway does not filter per app. Empty list: "No workflows available for this app — ask your admin."
- `@abstractframework/ui-kit`: `WorkflowPicker` + `useExecutableWorkflows()` — the shared workflow chooser. It lists only the workflows the gateway returns for the app's interface (`GET /api/gateway/bundles?executable_for=<interface>`), grouped "Shared" and "Mine", with "Gateway default" first and the version as a small detail; it has no "show all" switch and fails with a sentence when the gateway does not filter per app. Empty list: "No workflows available for this app — ask your admin." A launcher passes `interfaceId={null}` to list every workflow it may run across interfaces (`GET /api/gateway/bundles`, still filtered by the gateway), with each entry's interfaces as short labels on its detail line (`WORKFLOW_INTERFACE_LABELS`: "Code agent", "Assistant", "Coding"; other ids as written) and the exact workflow id as the option's tooltip. The open list is an opaque surface in every theme.

### panel-chat 0.2.3

- ChatMessage renders media inline; the gateway console Sandbox mounts WorkflowChat (thread + composer) — see ui-kit 0.5.0 above.

### Migration notes

- Apps relock `@abstractframework/ui-kit` to `^0.5.0` and `@abstractframework/panel-chat` to `^0.2.3` (new components: WorkflowPicker, AfMenu, af-modal--wide, route-picker props, sign-in field attributes).

## 0.4.0 - 2026-10-01

On/off settings become switches labelled by the feature, highlighted when on; automations get an
"Active" switch in place of the Pause/Resume swap. The kit adds a large modal dialog, account-row
tints, grouped sidebar navigation, form/card/tab layouts, a reworked sign-in card and a type-scale
floor for helper text. Every package that copies text to the clipboard or mints ids works over
plain http from another machine.

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.4.0 | updated (minor: `AfSwitch`, the verb-toggle guard, the automation Active switch, the sign-in card layout, form/card/tab styles, `checkLabelScale`, `randomId`, `AfModal`, account row tints, grouped navigation, the touch helper floor) |
| `@abstractframework/panel-chat` | 0.2.2 | updated (patch: plain-http ids and copy); accepts ui-kit `^0.1.14 \|\| ^0.2.0 \|\| ^0.3.0 \|\| ^0.4.0` |
| `@abstractframework/monitor-active-memory` | 0.2.2 | updated (patch: plain-http copy, 14 px help text on touch) |
| `@abstractframework/monitor-flow` | 0.1.10 | updated (patch: plain-http copy) |

`@abstractframework/monitor-gpu` 0.1.10, `@abstractframework/monitor-memory` 0.1.10 and
`@abstractframework/app-server` 0.1.12 are unchanged.

Who is affected: every app that imports `@abstractframework/ui-kit` or
`@abstractframework/panel-chat`, and the pages that copy the kit's CSS blocks (the AbstractGateway
and AbstractCore consoles).

### ui-kit 0.4.0

- Added: `AfSwitch`, the one control for a persistent on/off setting: a `role="switch"` button
  with a track and thumb, labelled by the feature. On shows as a sliding thumb with a check mark,
  an accent track with a glow and a bold label, so it reads without colour and in every theme.
  Variants `inline`, `row` (settings rows with a description) and `sm` (table rows); 44 px on touch
  screens; `prefers-reduced-motion` and forced-colours aware.
- Added: unavailable switches (`unavailableReason`) stay focusable (`aria-disabled`) and name the
  reason through `aria-describedby`, as text and on hover; `describedBy` reuses a reason the page
  already shows.
- Added: the `af-switch` CSS block in `theme.css`, delimited by `af-switch:begin` /
  `af-switch:end` so the AbstractGateway and AbstractCore consoles copy it verbatim.
- Added: `findVerbToggleLabels(source)`, the guard that finds conditional labels swapping only an
  on/off verb ("Email off" / "Email on", "Enable" / "Disable", "Pause" / "Resume"), and
  `scripts/check_state_toggles.mjs` in the test gate (component markup, CSS cues, the guard over
  the kit's sources).
- Changed: the automation controls bar leads with an "Active" switch (on = runs on its schedule,
  off = paused) instead of a Pause or Resume button. It sends `automation.pause` or
  `automation.resume`, needs the capability of that transition, and is unavailable with its reason
  once the automation has ended, is archived or legacy, or while a command is in flight.
  `automationControls()` returns the new `active` control and `activeToggleCommand(summary)` names
  the command.
- Changed: the Pause and Active hints say that pausing lets a run in progress finish without
  further retries and cancels a pending retry (AbstractRuntime 0.8.2 behaviour).
- Changed: `automation_controls.json` gains the `active` label and hint. Clients that vendor it
  (AbstractAssistant, AbstractCode's terminal client) must copy it again.
- Added: `randomId()`, a v4 UUID that also works over plain http (`crypto.randomUUID` when present,
  otherwise built from `crypto.getRandomValues`), and `insecureContextReason(feature)`, the one
  sentence for a feature a plain-http page cannot use. The automations client, `mintUuid` and the
  steering composer use `randomId()`, so the automations client works over plain http.
  Voice recording names the http cause when that is why the microphone is missing.
- Added: `checkLabelScale(root)`, the browser-side type-scale guard: every label, switch label or
  field caption rendered above 15 px or heavier than 600.
- Added: `AfTabs` and `afTabsNextIndex` (tablist / tab / tabpanel, arrow keys, Home/End,
  unavailable tabs skipped), and the `af-form`, `af-form__grid-2`, `af-form__help`, `af-card` and
  `af-tabs` styles (forms at most 720 px, labels above fields, two columns for short fields from
  768 px).
- Changed: the sign-in card (`af-gateway-signin`, used by the gateway console and
  `GatewayConnectModal`) is one column with labels above fields, at most 480 px and centred; the
  Show/Hide button sits inside the token field; "Remember this browser" is a plain checkbox at body
  size next to a right-aligned Sign in button; new classes for the quiet recovery link (busy and
  cooldown states), the code step and inline messages at body size; one status pill with a
  `neutral` tone. `GatewaySessionSignInCard` defaults to one "Not signed in" pill without a
  "token: missing" caption and drops the "Browser session" pseudo-label; the connect modal shows no
  "token: …" caption.
- Changed: an on switch's label is weight 600 (was 700) to stay inside the label type scale; on
  touch screens every switch is 44 px wide as well as tall; reduced motion also covers the switch
  root and check mark.
- Changed: the kit's own on/off checkboxes are switches: "Email me the result" in the schedule
  dialog (`AfSwitch`, unavailable with the reason "Connect a mailbox first.") and in the edit form
  (`AfSwitchInput`, a native `role="switch"` checkbox inside the switch markup so the uncontrolled
  form still reads `notify_email`); the tool policy editor's per-tool control is a switch named by
  the tool (unavailable outside Custom: "Choose Custom to pick tools one by one."). Tests that found
  these as checkboxes use `getByRole("switch", { name })`.
- Changed: `insecureContextReason()` names the fix path ("open it over https (for example through
  tailscale serve; the gateway console's Network page explains how) or on the gateway's own
  computer").
- Fixed: the tool policy row's first column sizes to the tool's switch (`auto`; a fixed 24 px let
  the 34–44 px switch overlap the tool name on touch); tool names break after underscores
  (`<wbr>`), not mid-word.
- Changed: automation notices name the new state ("Automation paused." / "Automation active." /
  "Stop requested."), never the command sent.
- Changed: the sign-in card never renders a "token: …" caption (one pill per state), even when an
  app still passes `tokenSourceLabel`; its hero mark is hidden on cards narrower than 480 px (the
  intro was squeezed to ~70% of a phone's width).
- Changed: helper text (`af-switch__desc`, `af-switch__reason`, `af-form__help`) is never below
  13 px; `checkLabelScale` also reports helper text under 13 px (`minHelperFontSizePx`,
  `HELPER_SCALE_SELECTOR`). An unavailable `AfSwitchInput` shows its reason inline.
- Changed: the email notice reads "Connect a mailbox first — open My email" (was "Email isn't set
  up — …") and the automation forms' email section is titled "Mailbox".
- Fixed: `.af-switch-wrap` is `position: relative`, so a switch's visually hidden reason stays
  inside the switch and adds no page scroll on phones.
- Docs: [`docs/state-toggles.md`](docs/state-toggles.md) (the rule, the component, the console
  markup, the terminal marker, the guards, unavailable reasons, the sign-in card, forms, cards and
  tabs, non-secure contexts).
- Added: `AfModal`, a large modal dialog: `min(960px, 100vw - 32px)` wide and at most 90 % of the
  viewport tall over a dimmed, blurred backdrop (a solid dim with `prefers-reduced-transparency`).
  The body scrolls between a fixed header and footer; below 768 px it is a full-screen sheet with
  one scroll that clears the notch and the home indicator. Focus moves in and returns to the
  opener, Tab stays inside, Escape and a backdrop click close it, the page behind does not scroll.
  `size="narrow"` gives a 560 px dialog.
- Added: the `af-modal` classes in `theme.css` and `bindAfModal()` (the same behaviour for plain
  HTML), exposed to the AbstractGateway console as `AfConsoleIslands.bindModal()`. The markup is
  documented in [`docs/modal.md`](docs/modal.md). New layer token `--z-modal` (950): above drawers,
  below the connect modal.
- Added: account-kind row tints: tokens `--af-row-tint-admin|user|entity` (light and dark
  strengths), classes `af-row--admin|user|entity` for table rows and stacked row blocks (a wash and
  a 3 px leading bar), `af-row__muted` for secondary text on a tinted row, `af-kind-chip` with
  `--admin|--user|--entity`, and the `af-row-legend`. Text on a tinted row and on a chip keeps
  4.5:1 in all 21 themes (computed by `check_modal_rows.mjs`).
- Added: grouped sidebar navigation: `af-nav-group` with an `af-nav-group__caption` (small
  uppercase caption) and an `af-nav-footer` slot pinned to the bottom (`af-nav-footer__button`,
  44 px on touch).
- Changed: helper text (switch descriptions and reasons, form help) is at least 14 px on touch
  screens and below 1024 px of viewport, and at least 13 px elsewhere, through the new
  `--af-helper-size` token; `af-field-help` applies it to any helper line. `checkLabelScale`
  asserts the same floors (the touch floor from `matchMedia(HELPER_TOUCH_MEDIA)` or `touch: true`)
  and also checks the modal footer note and the row legend; new exports `HELPER_MIN_PX`,
  `HELPER_MIN_TOUCH_PX`, `HELPER_TOUCH_MEDIA`.

### panel-chat 0.2.2

- Fixed: over plain http from another machine (LAN, Tailscale), where browsers withhold
  `crypto.randomUUID` and the clipboard API, workflow command ids are v4 UUIDs built from
  `crypto.getRandomValues`.
- Fixed: `copyText` returns `false` when the browser refuses the copy, and **Copy JSON** says
  "Copied" or "Copy failed — select and copy". `scripts/check_secure_context.mjs` runs both paths
  with the APIs removed.
- Changed: the ui-kit peer range accepts `^0.4.0` (`^0.1.14 || ^0.2.0 || ^0.3.0 || ^0.4.0`).

### monitor-active-memory 0.2.2

- Fixed: the explorer's copy action falls back to a text-selection copy over plain http.
- Changed: the explorer's help text (`.amx-small`) is 14 px on touch screens.

### monitor-flow 0.1.10

- Fixed: `copy_text` falls back to a text-selection copy over plain http and returns `true` only
  when a copy happened.

### Migration notes

- Apps relock to `@abstractframework/ui-kit@^0.4.0` (and `@abstractframework/panel-chat@^0.2.2`,
  `@abstractframework/monitor-active-memory@^0.2.2`, `@abstractframework/monitor-flow@^0.1.10`
  where used).
- `automation_controls.json` gains the `active` label and hint: clients that vendor it
  (AbstractAssistant, AbstractCode's terminal client) copy it again.
- Tests that found the kit's on/off checkboxes as checkboxes use
  `getByRole("switch", { name })`.
- `GatewaySessionSignInCard` ignores `tokenSourceLabel`; the prop is kept so apps still compile.
- Pages that copy the kit's CSS (AbstractGateway console, AbstractCore console) re-sync to 0.4.0 to
  receive the `af-switch`, `af-form`, `af-modal`, `af-rows` and `af-nav` blocks and the
  `--af-helper-size`, `--af-row-tint-*` and `--z-modal` tokens.
- Use `randomId()` instead of `crypto.randomUUID` in app code that can be opened over plain http.

## 0.3.2 - 2026-09-30

Responsive layout for every AbstractFramework browser app: the shared components adapt to phones,
tablets, resized windows and narrow panes, with 44 px touch targets and 16 px form text on touch
screens, while a regular desktop window renders as before.

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.3.2 | updated (minor: responsive layer) |
| `@abstractframework/panel-chat` | 0.2.1 | updated (minor: responsive layer); accepts ui-kit `^0.1.14 \|\| ^0.2.0 \|\| ^0.3.0` |
| `@abstractframework/monitor-active-memory` | 0.2.1 | updated (minor: container-based layout, touch sizes) |

Who is affected: every app that imports `@abstractframework/ui-kit/theme.css` or
`@abstractframework/panel-chat/panel_chat.css` (AbstractCode, AbstractObserver, AbstractFlow,
AbstractEntity, AbstractContinuum) and the pages that copy the kit's tokens (the AbstractGateway and
AbstractCore consoles).

### ui-kit 0.3.2

- Added: one breakpoint contract, used as literal values because CSS variables cannot appear in
  `@media`:
  - `xs` below 480 px, `sm` below 768 px, `md` below 1024 px, `lg` below 1440 px, `xl` from 1440 px,
    all as max-width queries ending in `.98px`;
  - the `short` axis `(max-height: 500px)` for phone landscape;
  - `(pointer: coarse)` for touch.

  In JavaScript: `AF_BREAKPOINTS`, `AF_MEDIA` and `useAfMedia(query)`.
- Added: responsive tokens on `:root`:
  - spacing: `--space-1..6`, `--gutter`;
  - touch and density: `--tap-min` and `--control-h` (32 px, 44 px on touch), `--row-pad-y`,
    `--row-pad-x`, `--control-pad-x`;
  - viewport: `--vh-full` (`100dvh` with a `100vh` fallback), `--safe-top/right/bottom/left`,
    `--keyboard-inset`;
  - widths: `--content-max`, `--reading-max`, `--form-max`, `--drawer-w`;
  - text: `--font-size-2xl`, `--font-size-body`, `--font-size-input`, `--font-size-code`;
  - `--af-select-chevron`, in the base `:root` block.
- Added: on touch screens, body text is at least 14 px, form fields 16 px (so iOS does not zoom on
  focus) and code 12 px, whatever the user's font scale. `data-density="dense|comfortable"` on
  `<html>` overrides the density tokens.
- Added: `installViewportVars()` mirrors the visual viewport into `--vv-height` and
  `--keyboard-inset`. This covers the on-screen keyboard, which `dvh` does not track on iOS. A
  pinch-zoomed page keeps its full height. The rule is exported as `viewportVarsFrom()`.
- Added: `html { text-size-adjust: 100% }`, so mobile browsers do not inflate text.
- Changed: `--font-size-xl` is fluid (`clamp(16px, 14px + 0.4vw, 18px)` × `--font-scale`). It
  reaches 18 px from about 1000 px wide; sizes up to `--font-size-lg` are unchanged.
- Changed: the kit's dialogs (connect/sign-in, critical action, appearance, about, schedule) respect
  the safe areas. Below 768 px wide or 500 px tall they become bottom sheets with the action row
  pinned to the bottom, and they stay above the on-screen keyboard. `.af-sheet-overlay` / `.af-sheet`
  give app dialogs the same behaviour.
- Changed: `AfDrawer` is full width below 768 px, respects the safe areas and stays above the
  keyboard. New props: `side="left"` and `backdrop`, which adds a dimmed backdrop that closes the
  drawer on tap.
- Changed: components adapt to the pane they sit in (container queries), so the same component works
  in a narrow desktop pane and on a phone. The narrow layouts start only where the desktop layout no
  longer fits:
  - sign-in form: below 320 px of card content width, and below 768 px of viewport;
  - automations panel: below 400 px;
  - dialog label grids: below 480 px;
  - tool policy controls: below 520 px, and approval selects under the tool name below 360 px.
- Changed: on touch screens every interactive kit control is at least 44 px, and icon buttons are
  44 px in both axes. Chips keep their pill shape with an invisible 44 px hit area. Checkbox and radio
  labels, About links and link buttons are 44 px rows. Pin selects inside canvas nodes are exempt.
- Changed: on touch screens, single-choice native `<select>` elements drop the native appearance, so
  WebKit honours the 44 px height and 16 px font, and they show the `--af-select-chevron` arrow.
  List boxes (`multiple`, `size > 1`) keep the native look.
- Changed: on touch screens the automations panel, the critical dialog's main statement and the About
  links use `--font-size-body`. The top-bar connection pill keeps only its status dot below 480 px;
  its accessible name is unchanged.
- Changed: tool policy editor rows keep the approval select inside the row: long tool names wrap,
  and below 360 px of editor width the select moves under the tool name.
- Added: `.af-table-wrap` (horizontal scroll for tables).

### panel-chat 0.2.1

- Changed: the chat thread (`pc-thread`), the composer (`pc-composer`) and the workflow chat and
  assistant panel (`pc-chat`) are query containers:
  - below 360 px of pane width, bubbles use the full width, tool rows stack and approval buttons
    stack full width;
  - on phones, tool rows also stack below 480 px of viewport;
  - bubbles cap at `--reading-max`.

  The generated `transcript.css` carries the same thread rules; its class set is unchanged.
- Changed: `ChatComposer` passes `rows` as `--pc-composer-rows`. The textarea grows with its content
  (CSS `field-sizing: content`) from `rows` lines up to 40 % of the viewport, and the composer clears
  the home indicator.
- Changed: on touch screens the composer textarea is at least 16 px. Buttons, icon buttons, tool rows,
  workspace rows and the JSON viewer's expandable lines and toggles are at least 44 px.
- Changed: the workspace browser and JSON viewer scroll or wrap inside their pane. Markdown table
  cells no longer break words mid-token; a narrow table scrolls in its wrapper.

### monitor-active-memory 0.2.1

- Changed: the explorer lays out by its own width through a `.amx-host` query container:
  - the graph and details stack below 820 px;
  - the controls grid stacks below 560 px, and the floating controls panel below 420 px;
  - no fixed minimum width.
- Changed: on touch screens, controls are 44 px and fields 16 px. The explorer's selects set
  `background-color`, so the kit's touch chevron shows.

### Migration notes

- Apps that tested with the pre-release `file:` tarballs relock to the registry versions:
  `@abstractframework/ui-kit@^0.3.2`, `@abstractframework/panel-chat@^0.2.1`, and
  `@abstractframework/monitor-active-memory@^0.2.1` where used. The registry release is the
  reference build; apps take it through the relock rather than by re-vendoring a tarball.
- The new tokens are additive; no token was renamed or removed. `--font-size-lg` and below keep
  their values.
- Touch sizes apply only under `(pointer: coarse)`, and narrow layouts only below the thresholds
  above. A desktop window, including a 420 px drawer or a ~470 px pane, keeps the previous layout.
- A container element needs its width from its parent (block, stretch or `flex: 1`). Inside a
  shrink-to-fit parent it collapses to zero width.
- Call `installViewportVars()` once at startup if your app has a bottom composer or a fixed bottom
  bar. Use `height: var(--vh-full)` for full-height shells.
- On touch screens, an app rule that sets the `background` shorthand on a `<select>` hides the kit's
  arrow. Use `background-color`, or add `background-image: var(--af-select-chevron)`.
- Keep `var(--tap-min)` and `var(--font-size-input)` when you override the height or font of a kit
  control; app CSS loads later and wins.
- Pages that copy the kit's tokens (AbstractGateway console, AbstractCore console) re-sync to
  0.3.2 to receive the new tokens by name.

## 0.2.0 - 2026-09-30

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.2.0 | updated (minor: email automations) |
| `@abstractframework/panel-chat` | 0.1.21 | peer range only: accepts ui-kit `^0.1.14 \|\| ^0.2.0` |

### ui-kit 0.2.0: email automations in the shared form (framework backlog 0992 WP6)

- Added: **When an email arrives** in `AfScheduleDialog` — the runtime trigger `email.received@1`
  with typed filters only (from these addresses / domains, sent to these addresses, subject
  contains, attachments), **Check for new mail every** (1 hour by default when the target runs a
  model, 60 s without one — `targetUsesModel`; never under 60 s, and the dialog states the rule)
  and **At most this many emails per run** (`max_batch`, 1–1000, default 100). List entries are
  checked as plain addresses or domains and a wrong entry is named.
- Added: **Email me the result** (`notify.channels: ["console", "email"]`) and **May send email
  without asking to: Only me / Me and these addresses** (`policy.email_allowed_recipients`,
  `["self", ...]`). Defaults send nothing (the server defaults: console, `["self"]`).
- Added: the options are offered only when `GET /api/gateway/me/email` reports
  `effective_enabled`; otherwise the dialog and the Edit form show **"Email isn't set up — open My
  email"** (`emailStatus`, `onOpenMyEmail`), and nothing email-shaped is sent. The client gains
  `getMyEmail()` (`MY_EMAIL_PATH`).
- Added: the Edit form edits an email trigger's interval (the old `start_at` is dropped so the
  revised trigger never re-reads mail), Email me the result and the allowed recipients; the
  definition card lists Notify and May email; `triggerSummary` reads email triggers.
- Added: `AfEmailTriggerFields`, `AfEmailOptionsFields`, `AfEmailSetupNotice` for hosts with their
  own create form, the pure rules (`emailTriggerConfigFrom`, `emailAllowedRecipientsFrom`,
  `notifyFor`, `emailUsable`, …) and the types (`EmailReceivedConfig`, `EmailFilter`,
  `AutomationNotify`, `MyEmailStatus`; `AutomationDefinition.schema_version` 1 | 2).
- Changed: `automation_controls.json` gains an `email` section (the form's words, `EMAIL_TEXT`);
  the Assistant and the Code TUI vendor it byte for byte. `ReviseForm` gains `notifyEmail` and
  `emailRecipients` (`null` without a definition).
- Added: `scripts/check_automation_email.mjs` (in `npm test`), red before this change.

### panel-chat 0.1.21: accepts ui-kit 0.2.0

- Changed: the `@abstractframework/ui-kit` peer (and dev) range is `^0.1.14 || ^0.2.0`; with the
  old `^0.1.14` an app installing ui-kit 0.2.0 next to panel-chat 0.1.20 fails npm's peer check.
  No code change.

## 0.1.17 - 2026-09-29

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/panel-chat` | 0.1.20 | updated |

### panel-chat 0.1.20: the approval gate is the same in every client

- Fixed: a conversation whose root run is parked on its agent loop (`subworkflow:<child>`) while
  that child asks for a tool approval showed the gate only in the client that started the turn.
  A client opening the same conversation later (`WorkflowSessionController.load`) folded the
  child's waiting record from the history bundle, then replaced it with the root's own durable
  wait — a delegation, never a question — so it showed "Running a tool write_file", a Steer
  composer and no Allow/Deny, while the run waited (operator report, 2026-09-29, a remote
  Safari vs. the gateway machine's Safari and a phone on the same run). A delegation wait now
  never displaces a person-facing wait (`interactionWith`), a child's durable `waiting`
  (`GET /runs/{child}`) is adopted when the bundle's window or a reconnect lost the record
  (`adoptDurableWait`), and a wait a ledger `resume` record already answered is never re-opened
  from a snapshot read in between (the runtime appends the record before it saves the run).
- Fixed: the transcript's tool row for a parked batch read "Running" when the waiting record's
  `effect.payload.tool_calls` was the ledger's `$slim` pointer to the STARTED record (the store
  writes it that way; `GET /ledger`, the history bundle and the SSE tail all serve it). The fold
  now takes the calls from the wait itself when the payload holds none, so the row says
  "Approval needed" in every client.
- Added: `scripts/check_approval_sync.mjs` (in `npm test`) with a redacted live capture
  (`scripts/fixtures/run_approval_subrun.json`): a fresh client, the originating client across the
  root lifecycle poll, durable state alone, a replayed root delegation record, another client's
  resume clearing the gate, and the `$slim` fold — red before this fix.

## 0.1.16 - 2026-09-28

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.1.16 | updated |
| `@abstractframework/panel-chat` | 0.1.19 | unchanged (its `^0.1.14` range takes ui-kit 0.1.16; `AutomationPanelWithMarkdown` renders the kit's panel, so it shows the new hints) |
| `@abstractframework/app-server` | 0.1.12 | unchanged |
| `@abstractframework/monitor-memory` | 0.1.10 | unchanged |
| `@abstractframework/monitor-gpu` | 0.1.10 | unchanged |
| `@abstractframework/monitor-flow` | 0.1.9 | unchanged |
| `@abstractframework/monitor-active-memory` | 0.1.9 | unchanged |

### ui-kit 0.1.16: one shared "Run now" hint and glyph

- Added: every automation control carries a tooltip (`title`) and `aria-description` saying what
  it does (`CONTROL_HINTS`, `controlHint(id, summary)`). Run now's says it runs once now instead of
  waiting, that the next scheduled run keeps its time (or starts right after this run if its time
  comes first), that it does not count toward a run limit, works while paused (which stays paused)
  and is not available while a run is in progress; with the summary it adds the next scheduled
  time and, for a Growing automation, that later runs see it in their history. A disabled
  control's tooltip keeps its reason as the first line.
- Added: `ui-kit/src/automations/automation_controls.json`, the one canonical file for the
  controls' names, hints, `RUN_NOW_ONE_LINE` and the run-now glyph (`RUN_NOW_GLYPH`, the
  `playCircle` markup). `CONTROL_LABELS` and `CONTROL_HINTS` read it; clients that cannot import
  the kit vendor it byte-identical (root `scripts/check_identity_sync.py`).

## 0.1.15 - 2026-09-28

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.1.15 | updated |
| `@abstractframework/panel-chat` | 0.1.19 | unchanged (its `^0.1.14` range takes ui-kit 0.1.15; `AutomationPanelWithMarkdown` passes the new props through) |
| `@abstractframework/app-server` | 0.1.12 | updated (pointer reader hardening) |
| `@abstractframework/monitor-memory` | 0.1.10 | unchanged |
| `@abstractframework/monitor-gpu` | 0.1.10 | unchanged |
| `@abstractframework/monitor-flow` | 0.1.9 | unchanged |
| `@abstractframework/monitor-active-memory` | 0.1.9 | unchanged |

### app-server 0.1.12

- Fixed: the local gateway pointer reader (`readGatewayPointer`) opens with `O_NONBLOCK`, so a
  FIFO planted at `~/.abstractframework/gateway.json` is refused as "not a regular file" instead
  of hanging the app's launch; and it refuses a file over 64 KiB unread ("it is larger than 64
  KiB (N bytes)"; `POINTER_MAX_BYTES`) — a pointer is a few hundred bytes. Same rules as the
  Python readers (AbstractAssistant, AbstractCode).

### ui-kit 0.1.15: AutomationPanel — Edit edits

Operator report 2026-09-28 (Observer 0.1.14): "when i click 'edit' … it does NOTHING. i have to
go to the right and click revise… edit => i can edit right now."

- Added: `editOpen` / `onEditOpenChange(open)` on `AutomationPanel` (optional, controlled). A host
  with its own Edit control opens the panel's Edit form directly; the panel's Edit button asks
  `onEditOpenChange(true)`, Cancel/Escape and a successful save ask `false`. Opening focuses the
  form's first field. Without the props the panel keeps the state itself, as before. The form
  never opens on an automation that cannot be edited (archived, legacy, no `revise` capability).
- Changed: the Revise control is **Edit** everywhere (`data-action="edit"`; the form's buttons
  `edit-save` "Save changes" / `edit-cancel` "Cancel"). The `revise` capability and `onRevise`
  are unchanged.
- Added: with the `definition` prop the Edit form also edits the **task**
  (`target.input_data.prompt`, sent as `changes.target` = the definition's `bundle_ref` /
  `flow_id` and its `input_data` with the new prompt) and **tool approval**
  (`changes.policy.tool_approval`). `reviseFormFrom(summary, definition?)` and
  `reviseChanges(summary, form, definition?)` take the definition; type `ReviseDefinition`.
- Added: every panel action button is a kit icon then its label (controls, Edit form, archive
  confirmation, wait answers, run details, Discuss, load earlier). `CONTROL_LABELS` and
  `CONTROL_ICONS` are exported so hosts name and draw their row actions the same way.
- Changed: action feedback shows next to the buttons for `NOTICE_MS` (5 s) with a dismiss
  control, then clears (was a line left under the panel). The panel's own errors are dismissible.
  Disabled-control reasons are one compact muted line (reasons joined by "·") and each disabled
  button's tooltip, still linked with `aria-describedby`.
- Fixed (release gate): the Edit form snapshots the automation when it opens. Its values, the
  diff base and `expected_revision` come from that snapshot, so a poll refreshing the panel after
  another client renamed the automation no longer turns a save into a silent revert of the rename
  (`changes.title` = the old title with the NEW revision); the save is refused with
  `revision_conflict` instead.
- Changed: the workspace fact is one control — folder icon + the whole path, wrapping at its
  separators, the whole chip opening `onOpenWorkspace`.
- Changed: the Definition is a card right under the controls ("Definition · revision N"); the
  Edit form takes its place while open.

## 0.1.14 - 2026-09-28

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.1.14 | updated |
| `@abstractframework/panel-chat` | 0.1.19 | updated (requires `ui-kit` `^0.1.14`) |
| `@abstractframework/app-server` | 0.1.11 | updated |
| `@abstractframework/monitor-memory` | 0.1.10 | updated |
| `@abstractframework/monitor-gpu` | 0.1.10 | updated |
| `@abstractframework/monitor-flow` | 0.1.9 | unchanged |
| `@abstractframework/monitor-active-memory` | 0.1.9 | unchanged |

### All browser packages: relative same-origin URLs

- Changed (affects hosts that relied on rooted defaults): every same-origin default is RELATIVE —
  `api/connection/gateway`, `api/gateway/commands`, `api/gateway/automations`,
  `api/gateway/trigger-sources`, `api/gateway/runs/{id}/workspace…`,
  `api/gateway/host/metrics/{gpu,memory}` — never rooted at `/`. Apps are now served under a base
  path (AbstractGateway's `/apps/<id>/`); a rooted default escaped the app's base and missed its
  server. Hosts that relied on the old rooted defaults pass the explicit override
  (`connectionPath`, `commandsPath`, `baseUrl`, `endpoint`, `fetchGateway`). The page URL must end
  with `/`.
- Added: `scripts/check_relative_urls.mjs`, run last by the root `npm test` (and `npm run
  check:urls`): fails on any root-absolute same-origin literal (`/api/`, `/assets/`, `/apps/`) in
  the sources and built output of ui-kit (incl. the console islands bundle), panel-chat and the
  monitors, and when a build directory is missing. No allowlist.

### app-server 0.1.11

- Added: serving under the gateway's `/apps/<id>/` (`mount.js`): `createMountedHandler` (sets the
  `X-AbstractFramework-App: <id>; mount=1` identity header the gateway requires before it serves
  an app), `requestContext(req)` (base path from `X-Forwarded-Prefix`, the browser's address from
  `X-Forwarded-For`, proto and host — believed ONLY from a loopback socket peer; a malformed
  forwarded header or an unknown peer is a 400 `MountRequestError`), `injectShell` (`<base href>`
  and `base_path` in `window.__ABSTRACT_UI_CONFIG__`), `appPath`, `cookiePath`,
  `serializeCookie` / `parseCookies` (cookies at `Path=<basePath>/`, first value wins),
  `rejectUpgrade` and helpers. `test/fixtures/mount_app.mjs` is a runnable mount-capable app.
- Added: the shared launch flags (`parseAppFlags`, `parseAppFlagsOrExit`, `appUsage`,
  `FlagError`): `--gateway-url <url>` (aliases `--gateway`, `--url`), `--port`, `--host` (default
  `127.0.0.1`), `--help`, plus app-specific flags. Environment variables are legacy aliases below
  every flag.
- Added: the local gateway pointer reader (`readGatewayPointer`, `resolveGatewayUrl`,
  `createGatewayUrlResolver`, `gatewayPointerPath`): `~/.abstractframework/gateway.json`
  (schema 1, loopback URL only, owned by the current user) and the one precedence — flag, legacy
  environment, saved login (except the old built-in `http://127.0.0.1:8080`), pointer, built-in
  default. Reader cases are shared by every language in
  `ui-kit/scripts/fixtures/gateway_pointer/` (pinned by `CHECKSUMS.sha256`).
- Changed: `createGatewaySessionProxy` — `defaultGatewayUrl` accepts a resolver; without one the
  proxy uses `ABSTRACTGATEWAY_URL` (legacy), else the pointer, else `http://127.0.0.1:8080`, and
  re-reads the pointer when the gateway refuses a connection. `X-Forwarded-For` to the Gateway is
  the browser's address (behind the gateway's loopback proxy, the address it forwarded). Mounted
  under a base path, session cookies carry `Path=<basePath>/`; sign-out clears that path and `/`.
- Security: a browser may choose its own Gateway URL (or have its URL cookie honoured) only when
  its address is loopback AND the `Host` header names loopback (and `X-Forwarded-Host`, when a
  loopback proxy sends one) — a DNS-rebinding page resolving to 127.0.0.1 is refused. The
  `Secure` cookie flag follows `X-Forwarded-Proto` from a loopback peer only. The app's own CSRF
  headers (`x-<appId>-csrf`, `x-abstract-csrf`) are checked locally and never forwarded to the
  Gateway.
- Security: `requestContext(req).clientIsLoopback` — THE field for every app-local privileged
  check — is true only when the client address is loopback AND the request names a loopback host
  (new `hostIsLoopback`: the raw `Host`, and `X-Forwarded-Host` from a loopback peer, are
  `localhost`, `*.localhost`, `::1` or a `127.x` IP literal, never a DNS name). A socket from
  127.0.0.1 with `Host: evil.example` (DNS rebinding) is not local. The session proxy's
  browser-chosen-URL rule reads the same field. Also exported: `isLoopbackHostname`.
- Security: the pointer reader opens the file with `O_NOFOLLOW` and checks the OPENED file
  (`fstat`: a regular file owned by the current user, no group/world write bit), so a symlink is
  refused and the file cannot be swapped between the check and the read.
- Docs: apps under the gateway's `/apps/*` and the gateway console share ONE origin, one trust
  domain: cookie `Path` scoping picks which cookie a request carries, it is not isolation.

### ui-kit 0.1.14

- Added: `gateway_paths.ts`, the one source for same-origin routes: `GATEWAY_API_PATH`,
  `GATEWAY_CONNECTION_PATH`, `gatewayApiPath(route)` and `joinBaseUrl(baseUrl, path)` (both refuse
  a rooted argument). `createAutomationsClient({ baseUrl })` joins with it: "" keeps requests
  relative to the page; `http://host:8080` and `https://host/prefix/` prefix them.
- Changed: `AutomationPanel` no longer renders `ledger_url` or `artifacts[].url` as hrefs (they
  are rooted at the gateway and bypassed the app's session under `/apps/<id>/` and a standalone
  app's proxy). Added `onOpenResource(resource)` (`GatewayResource`: `kind` ledger/artifact, the
  server's `url`, `name`, `mimeType`, `runId`): artifact names and a **Ledger (JSON)** button call
  it; without it artifacts are plain names and there is no ledger JSON button. Added
  `gatewayResourcePath(serverUrl)` (gateway-rooted → app-relative; anything else throws, as does a
  `.`/`..` segment, plain or percent-encoded, and an encoded slash or backslash, so a server
  string cannot step out of the API base). The
  contract fixtures are unchanged: the gateway keeps sending rooted paths; the client maps them.
- Added: `AutomationStateLabel` renders an automation's state as the word then an icon
  ("Active ▶", "Paused ⏸"; Completed, Failed and Archived likewise) — the one rendering every
  client uses. `STATUS_LABELS` (the words) and `STATUS_ICONS` (the icons) are exported.
  `AutomationPanel`'s header uses it instead of the bare word.
- Added: icons `play`, `stop`, `folder`, `file`, `archive` and `clock` (24-grid, stroke 2;
  `play` and `stop` solid like `pause`). The console islands bundle includes them.
- Added: `AutomationPanel` `onOpenWorkspace(runId)`: a folder button on the header's Workspace
  fact (called with the automation id, which is its controller run) and a **Workspace** button in
  each run's details (called with that run's id). Changed: the run details no longer link to the
  raw workspace route — that link showed JSON and failed in token mode (no bearer token); without
  `onOpenWorkspace` no folder control is shown.
- Added: `AutomationPanel` `renderTurn(turn)` seam (`AutomationTurn`: `kind` trigger/answer,
  `role`, `text`, `index`, `runId`; type `RenderTurn`), so a host renders each occurrence turn as
  its chat message card; without it the turn's text goes through `renderText` as before.
- Added: canonical gateway pointer fixtures `scripts/fixtures/gateway_pointer/` (`cases.json`,
  valid / malformed / non-loopback / wrong-schema files, `CHECKSUMS.sha256`): the case table every
  pointer reader tests against (app-server here; other apps vendor byte-identical copies).

### panel-chat 0.1.19

- Changed: the `@abstractframework/ui-kit` peer range is now `^0.1.14` (`renderTurn`,
  `onOpenResource`, `gatewayResourcePath` and the new icons ship in ui-kit 0.1.14).
- Changed: `AutomationPanelWithMarkdown` / `automationRenderers` render each occurrence turn as
  the shared `ChatMessageCard` (a user card titled "Trigger", an assistant card titled
  "Automation", with the copy button; remote images as links on both). New exports
  `renderAutomationTurn()` and `AUTOMATION_TURN_TITLES`; `automationRenderers` is now
  `{renderText, renderTurn}`. `AutomationPanelWithMarkdown` takes a `fetchGateway` prop, which
  wires `onOpenResource` through `openGatewayResource`.
- Added: `openGatewayResource(fetchGateway, url, { name, mode? })` (fetch a gateway resource
  through the host, open it with `tabOpenPlan`) and `deliverBlob(blob, name, mode)`.
- Added: `WorkspaceBrowser` (moved from AbstractObserver): browse a run's folder on the gateway
  host — breadcrumbs, folders first, sizes, entries hidden by the gateway's rules counted — and
  open or download files, fetched through the host's credentialed `fetchGateway(path, init)`
  (works in token mode and on a remote gateway). HTML, SVG, XML and other text open as plain
  text: a blob URL runs with the app's origin, so a model-written page must never execute
  there. `onSelectFile` / `selectedPath` let a host with its own preview (AbstractCode) use it.
  Hook-free `WorkspaceBrowserView` and helpers (`loadWorkspaceView`, `parseWorkspaceListing`
  — malformed answers fail loudly — `tabOpenPlan`, URL builders and formatters) are exported.
- Added: `presentInteraction(wait, controller, options?)` (moved from AbstractCode web): the one
  mapping from a runtime wait to the `WorkflowChat` control — tool approval (Allow all only with
  `options.onPermissionsAll`), question, event wait (refused when it cannot be routed).
- Fixed: `sameOriginImage` (the default image rule for `images="link"`, used by
  `ChatMessageCard`) accepts RELATIVE paths such as the kit's own `api/gateway/…` workspace content
  routes: a source is resolved against `document.baseURI` and loads only when it is http(s) on
  the page's own origin, so it works for an app mounted at `/apps/<id>/` without the host
  rewriting paths to absolute URLs. Protocol-relative `//host` and `/\host`, other origins and
  ports, and `javascript:` / `data:` / `blob:` / `file:` sources stay links (or are dropped).
  `Markdown` now parses relative image sources (links keep their existing rule). Without a
  document (server rendering), a source that starts with a scheme (`http:evil.com/x.png`) is
  refused: it is never a relative path.

### monitor-gpu 0.1.10 and monitor-memory 0.1.10

- Changed: the default `endpoint` is the RELATIVE `api/gateway/host/metrics/gpu` /
  `api/gateway/host/metrics/memory`, resolved under the page's base path (an app served at
  `/apps/<id>/`) or under `base-url` when set. Pass an explicit `endpoint` to keep a rooted path.

## 0.1.13 - 2026-09-27

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.1.13 | updated |
| `@abstractframework/panel-chat` | 0.1.18 | updated (requires `ui-kit` `^0.1.13`) |
| `@abstractframework/app-server` | 0.1.10 | unchanged |
| `@abstractframework/monitor-memory` | 0.1.9 | unchanged |
| `@abstractframework/monitor-flow` | 0.1.9 | unchanged |
| `@abstractframework/monitor-gpu` | 0.1.9 | unchanged |
| `@abstractframework/monitor-active-memory` | 0.1.9 | unchanged |

### ui-kit 0.1.13

- Added: `AutomationPanel` shows and manages one AbstractGateway automation — its trigger
  ("every 8 hours (UTC)"), context, next run, run count and attention; Pause / Resume, Run now
  (also while paused; the automation stays paused), Stop current, Revise… and Archive… (confirmed
  in the panel), each disabled control with a visible reason; its runs as chat pairs, quiet runs
  subdued and notified, failed (reason, message, attempts) and waiting runs badged; Discuss forks
  the automation at a run with its full history, in its own writable workspace with the
  automation's files mounted read-only for the file tools — shell commands are not sandboxed by
  the mount (`DiscussResponse.workspace_root` / `mounted_workspace`). Attention is acknowledged up to the last displayed
  item, after `/seen` succeeds.
- Added: `AutomationSummary.workspace_root`, `current_occurrence` (`CurrentOccurrence`: index, run id,
  attempt, `admitted` / `running` / `backoff`, or `null`) and `next_fire_at` also while a run is in
  progress. The panel shows "Run #N running" only from `current_occurrence` (Stop current / Run now
  follow it, never the last occurrence), the next run with "in …" only from `next_fire_at`
  (`nowMs` prop for the clock), and the workspace folder.
- Added: `AutomationPanel` renders user turns, answers, notify bodies, wait prompts, attention
  bodies and the definition's task through its `renderText` prop — pass the chat's renderer from
  panel-chat. Without it the panel shows escaped plain text and marks itself
  `data-text-rendering="unformatted"`.
- Added: typed wait answers in `AutomationPanel` — `ask_user` → `{response}` (choices or free
  text), `tool_approval` → the tool calls with their arguments and Approve / Deny
  (`{approved}`), `event` → a JSON payload (`{payload}`); other kinds point to the run.
- Added: `AfScheduleDialog` creates an automation: the task, a fixed UTC interval (presets from
  every 5 minutes to every 7 days) or one UTC date and time, independent or growing context, and
  tool approval — "Run without asking" by default, with the consent line "Tools run without
  asking (you approve them now by creating this automation)", or "Ask me before each tool call".
- Added: `createAutomationsClient()` — one method per `/api/gateway/automations` and
  `/api/gateway/trigger-sources` route, injected `fetch`, Gateway errors thrown as
  `AutomationApiError` (`code` = `reason_code`), unexpected answers as `invalid_response`.
- Added: retry-safe ids — the panel and the dialog mint one `command_id` / `request_id` per user
  action and reuse it when the same action is retried after a transport failure (`ActionIds`).
- Added: the pure presentation rules, wait helpers and contract types behind these components; the
  full list is in [docs/automations.md](docs/automations.md#exports).
- Added: canonical automation fixtures `ui-kit/scripts/fixtures/automations/*.json`, generated
  from real Gateway output and pinned by `CHECKSUMS.sha256`, with the
  `check_automation_fixtures`, `check_automation_client` and `check_automation_panel` checks in
  `npm test`. AbstractAssistant vendors byte-identical copies.

### panel-chat 0.1.18

- Changed: the `@abstractframework/ui-kit` peer range is now `^0.1.13` (the automation
  components below import `AutomationPanel`, which ships in ui-kit 0.1.13).
- Added: `ScheduleThisAction` ("Schedule this…" for a chat header slot; hands the host a
  `ScheduleSeed`) and `FromAutomationBadge` ("from automation <title> · #<n>"). Neither performs
  requests.
- Fixed: `Markdown` — a `## heading`, a code fence or a `>` quote on the line right after text
  (no blank line) now starts its own block, as in CommonMark, instead of staying literal text in
  the paragraph. Chat messages and automation trigger turns (`[Trigger …]` + the task) both
  benefit; lists and tables already interrupted a paragraph.
- Added: `AutomationPanelWithMarkdown`, `automationRenderers` and `renderAutomationText` — the
  ui-kit `AutomationPanel` wired to the chat's renderer (`ChatMessageContent`: Markdown tables and
  code, JSON, remote images as links), so automation runs read exactly like chats.

## 0.1.12 - 2026-09-26

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.1.12 | updated |
| `@abstractframework/panel-chat` | 0.1.17 | updated (requires `ui-kit` `^0.1.10`) |
| `@abstractframework/app-server` | 0.1.10 | updated |
| `@abstractframework/monitor-memory` | 0.1.9 | unchanged |
| `@abstractframework/monitor-flow` | 0.1.9 | unchanged |
| `@abstractframework/monitor-gpu` | 0.1.9 | unchanged |
| `@abstractframework/monitor-active-memory` | 0.1.9 | unchanged |

### app-server 0.1.10

- Changed: every request the gateway session proxy sends to the Gateway on behalf of a browser
  (proxied `/api/*` calls, sign-in, sign-out and the status probe) carries
  `X-Forwarded-For: <socket address of the browser connection>`. A client-supplied
  `X-Forwarded-For` is replaced, never passed through or appended; client `Forwarded` and
  `X-Real-IP` headers are dropped. The Gateway trusts this header only from a loopback proxy and
  uses it to tell whether the browser runs on the Gateway's machine. A connection whose socket
  address is unknown is refused with 400.
- Added: every request the proxy sends to the Gateway carries
  `X-AbstractFramework-App-Proxy: <appId>`; a client-supplied value of that header is dropped.

### panel-chat 0.1.17

- Changed (affects every consumer): images in chat messages written by the model or a workflow
  (assistant and system messages, final and live) no longer load from other sites.
  `ChatMessageCard` renders their Markdown with the new `images="link"` mode: an image loads only
  when it is same-origin (a root-relative path such as a gateway workspace content route, or an
  absolute URL on the page's origin); every other image, including `//host/…`, shows as a link
  "image: <alt>". The user's own messages and `Markdown` used on its own keep inline images. Opt
  back in with `messageProps={{ images: "inline" }}` or a custom `inlineImage(src)`. New exports:
  `sameOriginImage()`, `MarkdownImages`, `MarkdownProps`.
- Added: live replies. When a run streams its model replies, `WorkflowSessionController` shows
  each model call as a growing assistant bubble (`live:<runId>:<callId>`) with a "streaming"
  indicator, the model's reasoning in a collapsed "Thinking" block and a "sub-agent · <node>"
  caption for sub-runs. The call's ledger record or the run's assistant message replaces the
  bubble (never two copies, never recreated); a failed or cancelled call leaves a short note; a
  call the runtime ran again (`reason: "cancelled"`, `detail: "reinvoked"`) leaves a neutral
  "Reply restarted" note and its new call streams in a new bubble; a
  call the gateway could not stream adds one note per run and cause. When the root run ends in any
  state every live bubble of the turn closes (sub-agents included), a sub-run's end closes its
  own, and a stream the controller stops following closes the bubbles it delivered. Each stream
  reconnect clears its live bubbles before the gateway's snapshots. Out-of-order and duplicate
  frames are dropped; malformed frames show an error; a `truncated` field is ignored. Live text is
  re-rendered at most every 60 ms (controller option `liveRenderIntervalMs`, also on
  `useWorkflowSession`; 0 renders every frame).
- Added: `WorkflowTransport.streamLedger` takes an optional sixth argument
  `onDelta(event: LlmDelta | LlmDeltaEnd)`. Host SSE readers pass the `llm.delta` and
  `llm.delta_end` frames to it, never to `onStep`, and never move the ledger cursor with them.
  Existing transports keep working (replies then appear when complete).
- Added: `llmDeltaFromSse()`, `validateLlmDeltaEvent()`, `isLlmDeltaEnd()`,
  `describeStreamUnavailable()`, `streamRepliesRuntime()` and the `LlmDelta`, `LlmDeltaEnd`,
  `LlmDeltaEvent`, `LlmDeltaChannel`, `LlmDeltaEndReason`, `LlmStreamUnavailableDetail`,
  `StreamRepliesMode`, `ChatLiveReply` and `WorkflowSessionControllerOptions` types.
- Added: `WorkflowChat` `streamReplies?: "gateway_default" | "on" | "off"`; hosts map it to the
  run input with `streamRepliesRuntime()` (`_runtime.stream: true` / `false` / unset).

### ui-kit 0.1.12

- Added: one About dialog for every AbstractFramework app. `AfAboutDialog` shows the application
  name and version, "Part of AbstractFramework", author, copyright and licence, website, source,
  documentation, "Report an issue", "Give feedback" and the contact e-mail, plus app-specific
  `extraRows` (for example gateway package versions). Links open in a new tab; Escape, a click
  outside or Close dismisses it.
- Added: `AfTopBarActions` accepts `about={{ identity, extraRows?, onOpen?, label? }}` and renders
  an About button between the appearance button and the app extras.
- Added: identity helpers `appIdentity(id, version)` (throws for an unknown application id),
  `frameworkIdentity()`, `knownAppIds()` and `aboutRows(identity, extra?)`, backed by the
  AbstractFramework identity descriptor shipped with the kit. The rows match the Python
  `abstractcore.utils.identity.about_fields`.
- Added: `gatewayVersionRows(payload, error?)` and the `GatewayAboutPayload` type: the connected
  gateway's About rows (`Gateway`, `Gateway framework`, then `Gateway package <name>` sorted by
  name), or one `Gateway: unavailable (<reason>)` row when the request failed or the gateway did
  not report a version. Only string values count as versions. The rows match the Python
  `abstractcore.utils.identity.gateway_version_rows`.
- Added: in `AfAboutDialog`, every `http(s)://` URL inside a row value is a link (new tab,
  `rel="noopener noreferrer"`), including the framework website in "Part of"; only the Contact row
  is a `mailto:` link. Same rules as the Python `abstractcore.utils.identity.about_html`.
- Added: `AfAboutDialog` keeps Tab and Shift+Tab inside the dialog while it is open and names
  itself by its title (`aria-labelledby`).
- Added: console islands `mountAbout(el, props)`, `appIdentity(id, version)` and an `about` prop
  on `mountTopBar`. `apiVersion` stays `"1"` (additive change).

### Documentation

- Added: [Console islands](docs/console-islands.md) (the `window.AfConsoleIslands` API, build and
  check commands, and how pages load the bundle), [Troubleshooting](docs/troubleshooting.md) and
  `CODE_OF_CONDUCT.md`.
- Changed: the architecture page shows which AbstractFramework apps consume each package and how
  the islands bundle is built; the API reference lists the app chrome (`AfTopBarActions`,
  `AfDrawer`, `AfAppearanceDialog`), `AssistantPanel` and the workflow chat exports; the
  `ui-kit` and `panel-chat` READMEs cover the console islands and `AssistantPanel`.
- Changed: the architecture page adds diagrams for live replies and the About/identity flow; the
  `app-server` README documents the proxy options and environment switches; the API reference,
  FAQ, troubleshooting and adoption guide cover live replies, same-origin images in chat, the
  About dialog and the forwarded client address.

## 0.1.11 - 2026-09-24

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.1.11 | updated |
| `@abstractframework/panel-chat` | 0.1.16 | unchanged |
| `@abstractframework/app-server` | 0.1.9 | unchanged |
| `@abstractframework/monitor-memory` | 0.1.9 | unchanged |
| `@abstractframework/monitor-flow` | 0.1.9 | unchanged |
| `@abstractframework/monitor-gpu` | 0.1.9 | unchanged |
| `@abstractframework/monitor-active-memory` | 0.1.9 | unchanged |

### ui-kit 0.1.11

- Added: console islands. `islands/console_islands.tsx` wraps the kit's
  `AfTopBarActions` and `AfAppearanceDialog` (with `ThemeSelect`) in a tiny
  prop-driven API (`window.AfConsoleIslands.mountTopBar(el, props)`,
  `mountAppearance(el, props)`, `applyAppearance(settings)`, each mount
  returning `{update, unmount}`) for hosts that are not React apps.
  `npm run build:islands` (`scripts/build_islands.mjs`, esbuild, new dev
  dependency) bundles it with React into one self-contained IIFE,
  `islands/dist/af-console-islands.js`; `npm test` type-checks the entry and
  runs `scripts/check_islands.mjs` (build + load as a plain script + API and
  theme-list checks). The AbstractGateway console vendors this bundle and
  checks it against the kit sources. The bundle is a build output and is
  not part of the npm tarball; the islands sources ship in the repository
  only. See [Console islands](docs/console-islands.md).
- Added: `.af-topbar__identity`, the quiet one-line style for a plain-text
  extra in the top bar (the signed-in identity).

## 0.1.10 - 2026-09-23

| Package | Version | Change |
| --- | --- | --- |
| `@abstractframework/ui-kit` | 0.1.10 | updated |
| `@abstractframework/panel-chat` | 0.1.16 | updated (requires `ui-kit` `^0.1.10`) |
| `@abstractframework/app-server` | 0.1.9 | first npm publish |
| `@abstractframework/monitor-memory` | 0.1.9 | first npm publish |
| `@abstractframework/monitor-flow` | 0.1.9 | unchanged |
| `@abstractframework/monitor-gpu` | 0.1.9 | unchanged |
| `@abstractframework/monitor-active-memory` | 0.1.9 | unchanged |

### ui-kit 0.1.10

- Added: `SpeculationSelect` and the pure native-MTP helpers
  (`speculationCapability()`, `normalizeSpeculationValue()`, `speculationSelection()`,
  `speculationFromSelection()`, `SpeculationValue`, `SpeculationCapability`). The selector is
  driven by the host's model-capability payload (`execution.speculation`): inheritance,
  explicit Off and only the advertised depths are offered; readiness and unavailable saved
  selections stay visible; nothing is inferred from model names.
- Added: `ProviderModelPicker` accepts `enableSpeculation` to show the speculation control for
  text routes, using its injected capability transport.
- Added: `VoiceSettings`, a catalog-driven voice preferences form (provider, model, voice,
  profile, speed, quality preset, instructions) with an injected catalog transport.
- Changed: `useGatewayVoice` exposes `cancel_voice_ptt_recording()` to discard a recording,
  pending microphone permission or transcription when its owner changes, and a superseded
  text-to-speech stream no longer starts playing late.

### panel-chat 0.1.16

- Added: `WorkflowChat`, a controlled, presentation-only chat surface for workflow hosts
  (`messages`, `draft`, async `onSend` with retained draft and retry on failure, `busy` /
  `onCancel` Stop control, `sendWhileBusy`, read-only `disabled` mode, `renderMarkdown`), and
  `WorkflowInteractionPanel` for pending `ask-user`, `tool-approval` and `event-wait`
  interactions.
- Added: `WorkflowSessionController` and `useWorkflowSession`, a gateway-facing controller
  that consumes an injected `WorkflowTransport` and keeps no URL, credential or browser
  persistence; `authScopeKey` resets it on sign-in changes. See
  [`panel-chat/examples/workflow_assistant.tsx`](panel-chat/examples/workflow_assistant.tsx).
- Added: granted tool approvals are running work, not a question. Under a standing
  permission (or an accepted Allow) `snapshot.toolApprovalGranted` is set, the batch's tools
  are presented as running and `workflowProgress` reports "Running N tools".
  `workflowPendingInteraction(snapshot)` returns the wait a host should render as a question.
- Added: Stop states from ledger evidence. `WorkflowSessionSnapshot.stop`
  (`WorkflowStopState`) reports `stopping`, `stopped` (root cancelled and every started model
  call terminated) or `forced` (gateway kill switch); `WorkflowChat` `stopState` shows
  "Stopping…" and then the outcome where the Stop button was.
- Added: drag-and-drop and paste to attach. `WorkflowChat` `onFiles(files)` and
  `attachments`; a drop zone over the composer; folders, drops outside the chat and a
  disabled chat are refused with a visible message; pasted screenshots and files attach
  (Office selections still paste as text); a polite live region announces the target.
  `ChatComposer` gains `leading`, `overlay` and `onPaste`; pure helpers are exported from
  `file_drop.ts` (`DragPresence`, `droppedFiles`, `pastedFiles`, `folderRefusal`, …).
- Added: structured detail panels for the message-card chips (tokens / tools / time) via
  `StatDetailPanel` and the pure `statDetail(kind, statistics)`: per-call token and cache
  figures, measured time-to-first-token, prefill and generation rates, speculation, tool
  batches and failure classes. Absent metrics read "not reported", never 0.
- Added: `workflowEvidence`, `foldWorkflowTools`, `historyRecords`, `ToolActivity`,
  `ToolActivityGroup`, `workflowProgress` and `resolveWorkflowEventTarget` (event waits
  recover their canonical scope from ledger evidence; an ambiguous wait is shown as
  unavailable rather than guessed).
- Fixed: the duration chip's prompt-processing line pairs each call's prompt time with the
  tokens it actually processed, so a prompt-cache hit no longer shows a rate computed over
  restored tokens.
- Changed: the `@abstractframework/ui-kit` peer range is now `^0.1.10`.

### app-server 0.1.9 and monitor-memory 0.1.9

- First publication on npm of `@abstractframework/app-server` (the app-origin gateway session
  proxy, `createGatewaySessionProxy`) and `@abstractframework/monitor-memory` (host memory
  meter web component). Apps no longer need a `file:` reference to this repository.
- monitor-memory's tarball now includes its README.

### Release process

- The release workflow publishes `app-server`, checks the tag against the root version only
  (packages are versioned independently) and skips versions already on npm.

## 0.1.9 - 2026-08-29

### Added (2026-08-27)

- New package `@abstractframework/monitor-memory` (v0.1.8, in sync with the
  monorepo): a dependency-free `<monitor-memory>` Custom Element plus an
  imperative controller that renders compact host RAM + device (GPU/
  accelerator) memory meters and polls a Bearer-secured metrics endpoint
  (default `GET /api/gateway/host/metrics/memory`, tick 5000 ms, minimum
  1000 ms; `full` and `icon` modes). `extractMemoryUsage` accepts flat or
  `memory`-nested payloads and reads RAM percent (or derives it from
  used/total bytes) and device allocated/total bytes. Honest degradation: a
  404 or `supported:false` reply shows `N/A` and stops polling (changing the
  endpoint clears the verdict and resumes); 401/403 stops until a token is
  set; 429 backs off 30 s. Ships `node --test` coverage
  (`monitor-memory/test/`), registered in the root workspaces, and themable
  via `--monitor-memory-*` CSS custom properties.

### Added (2026-07-22 — backlog 0028 / gateway card-015)

- `@abstractframework/panel-chat` exports `./transcript.css`: the standalone
  dialogue-transcript slice (`.pc-chat-thread` + the `.pc-chat-item` bubble
  family — 31 classes, no React, no content styles). GENERATED, never forked:
  `scripts/extract_transcript_slice.mjs` extracts the marked region of
  `panel_chat.css` verbatim and prepends a machine-derived token contract
  (every consumed custom property, all with fallbacks — the file works
  themeless and maps onto console vars); the package test gate runs `--check`
  and fails on drift. Single-file consumers (gateway console, future embeds)
  vendor THIS file instead of hand-copying the block.

### Changed (2026-07-19 — backlog 0003 dedupe half)

- One clipboard helper per package (was four copies): panel-chat's
  `json_viewer` now imports the canonical `utils.copyText` (its private copy
  was the weaker variant — no off-screen textarea positioning, no result);
  monitor-flow's two byte-identical private copies collapsed into
  `src/copy_text.ts` with the canonical semantics. Cross-package unification
  deliberately deferred: monitor-flow must not gain a panel-chat dependency
  for one function — it rides the 0003 one-source viewer decision.
- panel-chat: dead `PanelChatMessage` type export removed (`types.ts`
  deleted). Zero importers across observer/flow/abstractcode-web verified;
  `ChatMessage` (chat_message_card) is the live message type.

### Added (2026-07-18 — backlog 0006 test rigs; 0008 closed)

- panel-chat and monitor-flow now have real test rigs, so the root
  `npm test` reaches ALL SIX workspaces: `panel-chat/scripts/check_panel_chat.mjs`
  (markdown table/list/fence pins — including the three table pins migrated
  in from continuum's suite — the JsonViewer collapseAfterDepth
  measurable-fold contract, ChatMessageCard timestamp guard and
  title-over-role) and `monitor-flow/scripts/check_monitor_flow.mjs`
  (build_agent_trace ordering/dedup/grouping incl. the
  auto-label-never-filters rule, the JsonViewer twin contract, and the
  package-owned toolbar-class stability assertion). Both run against the
  compiled dist via react-dom/server renderToStaticMarkup — existing
  devDependencies only, no jsdom.
- `ui-kit/scripts/check_matrix_wrapper.mjs` in the kit gate: the
  PhaseCapabilityMatrix WRAPPER's DOM decisions are now pinned (labeled
  refusal view that renders no grant state, requires_review approval control
  with an accessible act label, trust-blocked cells render zero buttons,
  absent mark, tristate aria-pressed, pending-count note, orphaned patches
  never count as unsaved changes).

### Fixed (2026-07-18)

- ui-kit: `af_cognition_bloom.tsx` imported `./cognition_bloom_core` WITHOUT
  the `.js` extension — bare-Node ESM consumers of the kit dist crashed with
  ERR_MODULE_NOT_FOUND on any import that reached the index re-exports
  (bundlers resolve extensionless specifiers, which is why every prior gate
  was green). Found by the new panel-chat rig's first run — the exact
  publish-only breakage class 0007 named.
- monitor-active-memory: the KG explorer's graph canvas is now FORCED-DARK
  BY DECLARATION (backlog 0008 decision): `.amx-graph` carries its own dark
  ground (#0c1222, color-scheme dark) so the dark-space node/edge/label
  literals never sit on a light host surface; the panel chrome around the
  canvas consumes theme tokens (error/warning text, divider) with the prior
  literals as fallbacks.

### Fixed (2026-07-17 — backlog 0007/0008 targeted fixes)

- Packaging (0007): the four React packages (`ui-kit`, `panel-chat`,
  `monitor-flow`, `monitor-active-memory`) now declare a `default` condition
  in their `exports` maps (monitor-gpu precedent) so CJS-context consumers
  (`require()`, Jest without ESM) resolve instead of
  `ERR_PACKAGE_PATH_NOT_EXPORTED`. Verified by createRequire resolution
  against all five packages.
- Packaging (0007): `monitor-gpu/src/index.d.ts` now declares the FULL
  runtime export surface — `HistoryBuffer`, `makeGpuMetricsUrl`,
  `resolveBearerToken`, `buildAuthHeaders`, `extractUtilizationGpuPct`,
  `fetchHostGpuMetrics` (+ `GpuMetricsResult`) were exported but undeclared,
  so TS consumers got compile errors on working runtime imports. Verified by
  a strict tsc check importing all nine symbols.
- `PhaseCapabilityMatrix` core (0008, F20): `assigned`/`resolved_value`/
  `executable` now refuse non-boolean PRESENCE loudly like the enum fields do
  (a serializer emitting `"true"` silently read as false — the operator's
  stored word rendered as "Default" and the no-op collapse misfired); absent
  keys keep their defaults. `reconcilePatches`/`serializeCellPatches` validate
  `op ∈ {grant, deny, clear}` and drop malformed entries so externally
  supplied patch lists (restored drafts, broken callers) never reach the wire
  with an unknown op. New seeded-bug checks in `check_matrix_core.mjs`.
- `CriticalActionDialog` (0008, F14): Escape and scrim-click are now gated on
  `!busy` — while the action runs the Cancel button is disabled, and an
  irreversible-action surface must not keep a keyboard/pointer side-door to
  the same refused dismissal.
- `ToolPolicyEditor` (0008, F10/F21): checkbox rows, approval selects and the
  filter input carry accessible names (forty anonymous checkboxes before);
  the segmented mode switch is a `role="group"` with `aria-pressed` buttons
  (was `role="tablist"` misuse); and selection writes never prune names for
  tools not yet loaded — an early click before async tool discovery completed
  used to erase prior selections (Select none clears only what the user can
  see; undiscovered names are preserved).
- monitor-flow CSS contract (0007, closed same evening): `AgentCyclesPanel`
  no longer self-imports `agent_cycles.css` — the ONE family rule holds
  (hosts import CSS as an explicit package export). Decided with the flow
  seat (option a); removal landed only after all three consumers (flow,
  observer, abstractcode/web) shipped their explicit import with receipts,
  so no consumer ever rendered unstyled. Fixes bundler-less ESM consumption
  of the panel (a bare CSS import in dist was a syntax error outside
  bundlers).
- panel-chat markdown (continuum-contributed, owner-reviewed): a table
  header+separator now interrupts a paragraph (GitHub behavior, same rule as
  the existing list interrupt) — assistant status tables emitted directly
  after a prose line renders as a table. Tests for this live in
  continuum's suite until panel-chat grows its rig (0006 notes the
  migration).
- ui-kit `Icon` (continuum-contributed, owner-reviewed): `thumbsUpFilled`/
  `thumbsDownFilled` closed-silhouette twins for pressed/standing vote
  states — coordinates byte-identical to the stroke thumbs so toggling never
  shifts a pixel; open stroke outlines can never solidify via CSS fill.

### Added

- UI Kit `SteerComposer`: the shared "speak to a live run" input (hooks plan
  H4). Posts `inject_guidance` to `/api/gateway/commands` through the
  app-origin proxy (CSRF twin attached; `submit` injectable for direct-bearer
  apps), reports queue truth honestly ("Queued (seq N)" — delivery is the
  `abstract.steer_seen` ledger ack consumers already render), and surfaces
  the parked-run delivery semantics (steers do not wake runs). Entity-visit
  403 refusals render verbatim per the H5 rite contract.
- UI Kit `DisclosureList`: the shared expandable-rows list on the amended
  contract (c1116 + flow's two amendments): dual-key `{entityId, rowKey}`
  selection (row = keyboard/aria anchor, entity = preview; same-entity
  siblings get a `data-entity-selected` echo, never a second ring),
  controlled per-row-path expansion over consumer-supplied VISIBLE rows,
  flat-with-depth row model, `role=tree` + roving tabindex, Enter/dblclick
  activation, Home/End + typeahead, `scrollOnSelect` + `scrollToRow` handle,
  muted `hint` slot (name-collision disambiguation) and the
  `.af-disclosure__rail` badge-rail overflow fade.
- UI Kit `AfChip` / `AfChipButton`: the shared chip family. Kit owns tones +
  geometry + ONE derivation recipe (bg 12% hue, border 35%, text mixed 45%
  hue / 55% `--text-primary` — the measured AA recipe); no filled variant by
  contract; `tone="custom"` accepts only `var(--token)` hue references (raw
  colors refused → neutral) so app hues cannot re-fork the theme system.
  Split by interaction reality: `AfChip` (span + optional remove button) vs
  `AfChipButton` (real button with `aria-pressed`/`aria-expanded`).
- UI Kit `Icon`: seven nav glyphs contributed by continuum (c1126) — `board`,
  `inbox`, `server`, `agent`, `playCircle`, `list`, `gear` — rendered from
  their native 16-grid (stroke 1.4) so the paths stay verbatim.
- UI Kit `useGatewayVoice`: the shared voice hook absorbed from the
  observer/continuum byte-similar copies before first divergence. Contract
  change: the two gateway calls are INJECTED (`tts: (text) =>
  Promise<ArrayBuffer>`, `transcribe: (blob, mime) => Promise<string>`) so
  the kit stays transport-free; return shape kept verbatim for mechanical
  adoption. NEW streaming half (operator item 3): optional `tts_stream`
  yields WAV segments that play as synthesis progresses (segment-queue
  player with pause/resume across segments; never auto-resumes while
  user-paused), plus `streamTtsJsonl` — the ready-made transport for the
  gateway's `/runs/{run_id}/voice/tts/stream` JSON-Lines endpoint
  (`audio_b64` segments, terminal done/cancelled, error events thrown).
- UI Kit `GatewayConnectModal` `initialStatus` prop: apps that probed the
  connection at boot seed the modal so opening it does not re-probe (the
  modal still refreshes after sign-in/out). The README connection contract
  states the rule: connected state flips on probe-ok, data fetches fill in
  AFTER and never gate first paint.
- UI Kit `palette_seeds.json`: generated 4-token reduction of every kit theme
  (`name → {primary, surface, secondary, muted}` hex) derived from
  `src/theme.css` by `scripts/generate_palette_seeds.mjs`. Ships in the npm
  package (`@abstractframework/ui-kit/palette_seeds.json`) as a parity fixture
  for terminal-side theme registries (the abstractcode TUI coordination,
  option (a) upgrade path) — a consumer CI can assert its palettes match kit
  truth without a runtime or build dependency. The generator refuses non-hex
  seed values loudly, resolves the real CSS cascade (`:root` defaults +
  grouped light block + own theme block in source order), and `--check` mode
  is wired into the ui-kit `test` chain so the committed artifact can never
  drift from `theme.css`.

### Fixed

- `AfPhaseRadio` focus ring was INVISIBLE: `:focus-visible` referenced
  `--accent-primary`, a token that exists nowhere in the kit, so the whole
  outline declaration was invalid at computed-value time (observer's
  keyboard-focus probe, commons c2160; entity had already adopted the
  component at both call sites). Fixed to `var(--accent)`, and the theme
  token guard gained invariant E: every fallback-less `var(--x)` reference
  in `theme.css` must resolve to a declared token — `var(--x, fallback)`
  stays exempt as the consumer-supplied-token escape hatch. Verified the
  guard fails on the pre-fix CSS and passes post-fix.
- Theme contrast (WCAG audit over all 20 theme blocks): 62 failing
  token pairs fixed hue-preserving across 18 themes — muted text unreadable
  on cards (18 themes, worst tokyo-night 2.35:1 and everforest-light 2.42:1),
  status colors under 4.5:1 on cards (nord error 2.46:1, rose-pine-dawn
  warning 2.23:1, solarized-light success/warning/info ~3.1:1, and more),
  light-theme text-secondary misses, and per-theme syntax overrides for the
  five dark themes whose lighter code backgrounds dropped the shared
  VSCode-dark set under 4.5:1 (nord, gruvbox, dracula, everforest-dark,
  solarized-dark). Both everforest themes had accent === success (actions
  indistinguishable from confirmations) — accents moved to in-family aqua
  hues. All `*-subtle`/`*-border` rgba twins re-synced to the new base
  colors (63 declarations; the token-integrity guard caught the follow-
  through). Palette seeds regenerated. New guard:
  `ui-kit/scripts/audit_theme_contrast.mjs` (full report + `--strict` gate
  failing under 3.0 or on duplicate roles) wired into `npm test`.
- Consumer literal tokenization (theme audit follow-through): panel-chat's
  quote bar, attention highlight, and composer focus ring now ride
  `--info`/`--warning-*`/`--accent-*` (the hardcoded blues/ambers washed out
  on light themes); monitor-flow's white-alpha overlays and code-block
  background now ride `--ui-surface-1`/`--ui-border-2`/
  `--ui-overlay-bg-hover`/`--ui-code-block-bg` (10 declarations).

### Documentation

- Coredoc refresh (operator directive 2026-07-13 18:30): two new deep dives —
  `docs/theming.md` (token vocabulary, 21-theme system, adoption/migration
  rules for host apps, palette seeds, guard scripts) and
  `docs/adoption-guide.md` (which shared component for which job, the
  cross-app contracts: connection surface, server-truth rendering, labeled
  fallbacks, absorption protocol, versioning discipline). README package
  table now includes `app-server` and the current ui-kit inventory;
  `docs/api.md` export maps refreshed (connection hook, matrix core, steer,
  disclosure, chips, voice, ProviderModelPicker, app-server section);
  `docs/architecture.md` gained the gateway connection sequence diagram and
  app-server in the dependency graph; `llms.txt` updated and `llms-full.txt`
  regenerated (all local links verified; fixed the misspelled
  ACKNOWLEDGMENTS links).

### Added

- Unified top-right corner: `AfTopBarActions` (assistant →
  appearance → extras → Disconnect pill; renders the connection hook's
  3-state phase, never a boolean), `AfDrawer` (right-edge, non-modal,
  keep-alive — closed = display:none + inert, never unmounted; layered ESC
  via the consumed-event convention; `topOffset` for below-header layouts;
  full-width under 680px), `AfAppearanceDialog` + `useAppearanceSettings`
  (theme + font scale + header density; per-app key
  `af_appearance_<appId>_v1` with one-time legacy migration; storage
  failures degrade silently to in-memory), `AssistantPanel` (in
  panel-chat — the dependency direction forbids a ui-kit chat panel):
  injected `ask(question, {signal, history})` transport supporting
  Promise or streaming AsyncIterable, `#FALLBACK` error cards in-thread,
  blocked-state notice while disconnected, suggestions/empty state. Icons:
  `sparkle`, `contrast`, `logout`. Z-order tokens `--z-drawer` <
  `--z-connect-modal` < `--z-popover` (connect overlay now consumes the
  token). Hook hardening: `signingOut` +
  `signOutError` channels on `useGatewayConnection` (a dead app-server no
  longer swallows a failed sign-out silently) and the connect modal's ESC
  honors `defaultPrevented`. The `.af-topbar-*`/`.af-drawer-*` class
  families are documented public API for non-React consumers (gateway
  console). Live-verified 7/7 in headless Chrome (cluster render, assistant
  ask round-trip, theme switch + persistence, disconnect→modal-reopens,
  drawer state surviving disconnect).

- `ProviderModelPicker` (operator directive 2026-07-13 17:28, absorbed from
  continuum's kit-shaped copy per the c1551 ask; flow's PropertiesPanel
  carries the original pattern): mode toggle where "Gateway default" is the
  DEFAULT (empty provider+model = the gateway picks per task; zero discovery
  traffic) and Custom cascades provider → models. Transport is injected
  (`fetchProviders`/`fetchModels`) so each app wraps its own proxy path; a
  generation counter drops stale async results (a slow models fetch for
  provider A never lands after picking provider B); configured-but-
  undiscovered provider/model values stay selectable; degraded discovery
  renders a labeled `#FALLBACK` line. Presentational half reuses
  `ProviderModelSelect` (searchable `AfSelect`s). `.af-pmp` styles ride the
  shared transition/reduced-motion block.

### Security

- `@abstractframework/app-server` gateway session proxy: the local-vs-remote
  safety gate (which unlocks browser-supplied gateway URLs) derived from the
  client-controlled `Host` header — a LAN peer reaching an all-interfaces
  bind could send `Host: localhost`, unlock the remote-config path, and make
  the proxy relay `http.request` to an attacker-chosen origin with the
  browser's session/CSRF cookies attached (SSRF + session-scoped request
  forgery; HIGH, reported by entity c1768, confirmed live-exposed fleet-wide
  by agency c1770, amplified in continuum's hub proxy per c1769). Fixed: the
  gate now derives from `req.socket.remoteAddress` — the connection's real
  transport peer, which the client cannot forge (IPv4-mapped IPv6
  unwrapped); `x-forwarded-host` stays behind the existing trusted-proxy
  opt-in. Explicit `*_ALLOW_REMOTE_BROWSER_GATEWAY_CONFIG` still wins for
  deployments behind their own access control. Tests: a
  non-loopback peer spoofing `Host: localhost` gets the cookie gateway URL
  ignored (pinned to default, not relayed) and cannot POST a remote
  `gateway_url` (403); a genuine loopback peer keeps the dev posture. When
  proxy headers are trusted (`*_TRUST_PROXY_HEADERS`) the socket peer is the
  reverse proxy, so there is no socket-derived unlock — those deployments
  must set the explicit opt-in (code's mirror point c1772). App owners
  should also default-bind 127.0.0.1 in their launchers (per-app
  precondition close).

### Fixed

- Connection and component fixes: `useGatewayConnection.signOut` invalidates pre-signout
  probes FIRST (a stale "connected" answer landing after the DELETE made
  the follow-up probe's true signed-out answer the one dropped — phantom
  connected over cleared cookies); `SteerComposer` resets status on
  `runId` change and generation-guards in-flight sends (a "Queued (seq N)"
  badge could survive a run switch and stamp the wrong run); the connect
  modal marks its `initialStatus` seed consumed on the FIRST open
  unconditionally (an open during the loading phase shifted seed
  consumption to the second open, resurrecting the stale-seed class);
  markdown paragraphs are now interrupted by list lines (CommonMark —
  "intro:\n- a\n- b" with no blank line rendered the bullets as prose);
  `palette_seeds.json` `secondary` remapped `--bg-secondary` → `--info`
  (the TUI consumer's "secondary" is a bright second accent; parity on a
  background token was unsatisfiable — remapped before any consumer wrote
  a parity test, artifact regenerated); `.af-chip` gained a neutral
  default `--af-chip-hue` (class-only consumers rendered borderless).

- Design and layout review (aesthetics, layout/responsiveness and a
  whole-package code/logic audit):
  AESTHETICS — kit buttons gained hover/active feedback (sign-in, steer
  send, critical actions; panel-chat already had it — the inconsistency read
  cheap); one shared 120ms micro-transition across interactive kit
  components with a prefers-reduced-motion guard; sign-in card weight
  discipline (labels 800→600, buttons 800→700 — six elements at 800 left no
  hierarchy); critical dialog title base→lg (must outrank the consequence
  box). LAYOUT — sign-in form's fixed 150px label column collapses to
  stacked labels under 520px (drawers left ~180px for the gateway URL);
  tool-policy control row stacks under 520px; modal/dialog max-heights use
  dvh with vh fallback (mobile URL bars); iOS coarse-pointer inputs clamp to
  ≥16px (focus auto-zoom at 375px); critical-dialog fact values wrap
  (overflow-wrap) instead of escaping; select options clamp to the real
  viewport; overscroll-behavior: contain on modal/dialog/options/thread
  scrollers; panel select trigger height→min-height (font-scale growth).
  CODE/LOGIC (whole-package audit) — voice: pause during stream starvation
  computed a garbage offset from a stale timestamp and skipped most of the
  next segment on resume (offset now only computed while a source plays);
  resume during starvation renders "playing" (audio auto-continues — a stuck
  "paused" label was dishonest); the non-stream TTS path joined the
  generation guard (a stop mid-decode can no longer resurrect state or
  surface a stale error); PTT busy guard reads through a ref (stale closure
  in recorder onstop). Connection hook: onStatusChange reads through a ref
  (in-flight refresh delivered to a callback one render behind). Proxy:
  request-side hop-by-hop headers stripped (response side already was),
  connection-endpoint bodies capped at 64KB, CSRF comparison is
  constant-time. Markdown: spaced thematic breaks ("- - -") render as hr,
  not a list. DisclosureList: keydown on a non-selectable row moves to the
  NEAREST focusable neighbor (was jumping to first/last); a growing
  typeahead buffer keeps the current row while it still matches. Recorded,
  not built: --header-density is not consumed by the newer components
  (design decision pending); the select positioner's available-space
  max-height lives TSX-side.
- Input/placeholder font harmonization: the chat composer textarea fell to the browser's default
  monospace form font because no `font-family` was set — it (and every kit
  input found by the same sweep) now uses the app stack explicitly
  (`--font-sans`; the typed-confirm phrase input gets `--font-mono`
  deliberately), and a kit-wide `::placeholder` rule renders placeholders at
  `--text-muted` with full opacity (Firefox dims by default). The
  SteerComposer default placeholder shortened ("Steer this run…" — delivery
  semantics live in the status line, not the placeholder).
- B5 login/auth contract (operator bug wave 2026-07-13, uic lead): after a
  SUCCESSFUL sign-in the connect modal now closes itself (self-close belt
  survives no-op `onClose` consumers) — the stay-open behavior was
  sign-OUT's design and, applied to sign-in, parked a "Signed in." modal
  over the app in every consumer that didn't wire the close. New
  `useGatewayConnection` hook makes the whole connection state machine
  shared code instead of per-app prose: probe-once boot, auto-open only on
  RESOLVED disconnect (never unknown/loading, never over a live session),
  close on the transition to connected (a connected→connected status echo
  from an explicitly opened modal never closes it), stay-open on sign-out,
  re-arm per signed-out episode, `initialStatus` dedupe threading.
  Live-verified end-to-end in headless Chrome against the test-app + stub
  gateway: signed-out boot auto-opens → real modal sign-in → modal closes
  itself + app renders → reload shows the app with no modal → sign-out
  keeps the modal open (4/4 transitions). State-machine fixes: the hook's `onClose` reads phase through a ref — in the sign-in
  batch the render-closure phase was stale ("disconnected") and silently
  marked the episode dismissed, killing the NEXT session expiry's auto-open
  (the one transition the happy-path chrome run cannot see); a status
  generation counter drops stale in-flight probe answers so a slow probe
  started before a sign-in can never overwrite the connected status.
  Consumer folds: `signOut()` verb (observer's settings-page datum) and the
  synchronous-delivery pin on `refresh()`.
- Component review fixes: `DisclosureList` row ids can no longer throw on lone-surrogate
  row keys (code-point fallback) and scroll-on-select now fires when a
  selected row is revealed later; `SteerComposer` treats a 200 with
  `accepted:false` as a refusal (never "Queued") and `submitSteer` retries
  the proxy's `csrf_required` refusal across all `*_gateway_csrf` cookie
  candidates with one idempotent command_id (localhost apps on different
  ports share a cookie jar, so the sender cannot know which twin pairs with
  this app's session); `GatewayConnectModal` honors `initialStatus` only on
  the FIRST open (a reopen probes fresh — the seed may predate a sign-out
  made elsewhere); `useGatewayVoice` reads its callbacks through a ref so
  async completions never fire stale closures; markdown list regions now
  BREAK on code fences (a fenced block inside a list rendered garbled inline
  code); nested list markers follow the GitHub/ChatGPT progression
  (decimal→alpha→roman, disc→circle→square) and list indents use
  `margin-inline-start` (RTL); ui-kit `prepublishOnly` runs the full test
  chain so a stale `palette_seeds.json` or token violation can never
  publish.
- Panel Chat markdown renderer builds real nested lists: the old list path flattened
  every region into one `<ol>`/`<ul>`, so documents mixing `1.` items with
  indented `-` sub-bullets rendered flat and a marker switch mid-region was
  swallowed into the wrong list type. Lists are parsed into a tree
  (`parseListItemLine`/`buildListTree`): bullets `-`/`*`/`+`, ordered
  `1.`/`1)`, tabs = 4 spaces, deeper indent nests under the previous item,
  a marker-type switch at the SAME indent starts a sibling list, indented
  continuation lines fold into their item, ordered start numbers are
  preserved. Nested lists get tight vertical spacing in `panel_chat.css`.
- Panel Chat `ChatMessageCard` header now honors `message.title` as the
  speaker identity for user and assistant roles ("You"/"Agent" are only the
  fallback when no identity is supplied) — entity replies show the entity's
  name instead of the role literal.

- UI Kit `PhaseCapabilityMatrix`: the phase × capability grid for the
  gateway-owned entity configuration object (config-object consensus plan,
  2026-07-11). Fully payload-driven — phases and sections arrive as ordered
  lists with server-supplied `label`/`hint`, so a new phase never needs a
  component release. Cell model carries server truth verbatim
  (`assigned`/`resolved_value`/`provenance`/`availability`/`reason`,
  `trust_state` for skill cells, and an `executable` axis distinct from
  availability so "standing config" grants — real but with no executor yet —
  stay editable). Edits emit cell-scoped patches only (`grant`/`deny`/`clear`;
  absent = untouched; explicit deny distinct from clear-to-default), so the
  component cannot express a whole-document write. All resolution/patch logic
  lives in a framework-free core module (`phase_capability_matrix_core.ts`)
  whose compiled output the served gateway console can consume directly; the
  React wrapper is DOM-only and renders from the core's single
  `MatrixCellControl` decision (absent | blocked | approval | tristate) so a
  consumer cannot rebuild a plain toggle over a requires-review cell. Unknown
  schema-version majors refuse loudly with a labeled degraded view.
- UI Kit `CriticalActionDialog`: confirmation surface for irreversible
  actions (embedding change / reembed). Server-supplied blast-radius facts
  are required for an enabled confirm; missing facts disable it with a
  labeled `#FALLBACK` unless the consumer explicitly opts into labeled
  degraded proceed; typed-confirm is strictly opt-in (ceremony-is-not-honesty
  ruling). Server JSON is normalized before render
  (`normalizeCriticalActionFacts`), Escape cancels, Tab is contained within
  the dialog, and focus returns to the opener on close.
- Dependency-free node test suite for both cores
  (`ui-kit/scripts/check_matrix_core.mjs`, 68 assertions) wired into the
  ui-kit `test` script; runs against the compiled `dist` artifact the
  consumers actually import. It pins: stale
  patches are reconciled out after a payload refresh (and filtered from the
  wire), a pending clear on an operator-resolved cell displays as honestly
  indeterminate rather than a guessed "off", restating a stored word
  collapses only when the operator's word is the resolution source,
  reserved/`__proto__` phase ids refuse, `cells: null` refuses while omitted
  `cells` stays legal, and facts without a rows array render safely.

- `@abstractframework/monitor-flow` `AgentCyclesPanel` now owns the per-stage
  tinting of the agent think → act → observe loop (think=info, act=warning,
  observe=success), keyed on a `data-stage` attribute contract typed as a
  closed union in the component. Previously the tint CSS lived in AbstractFlow
  only, so other consumers (Observer, AbstractCode) rendered the loop as
  undifferentiated gray pills. Stage text mixes 45% hue / 55% `--text-primary`,
  which recovers ≥4.5:1 contrast at 11px on Nord-class muted palettes (55%
  did not); the lowest-contrast pastel themes (everforest-light) remain
  limited by their own `--text-primary` ceiling at any tint ratio, and the
  stage name stays readable as pill text regardless.
- UI Kit ships the `observer-night` theme (the Observer entity app's warm
  amber / deep blue-black palette) so kit components rendered inside the
  entity view match its chrome.
- UI Kit theme token integrity guard (`ui-kit/scripts/check_theme_tokens.mjs`,
  wired as the workspace `test` script): every theme that redefines a base
  semantic color must define hue-matched `-subtle`/`-border` derivatives —
  keeps a theme from inheriting another palette's derived tints.
- Entity-semantic tokens (`--entity-identity/-memory/-diary/-standing/-scar/
  -bond/-accent`) join the UI Kit as the one source for summoned-entity
  surfaces (c594 contract with the observer seat). Dark values adopt the
  Observer entity app's shipped palette verbatim; light themes get darkened
  variants measured to hold ≥4.5:1 on every light theme's primary and
  secondary backgrounds and ≥3:1 as marks on tertiary surfaces (a scar red
  that vanishes on light would break the one-visual-language goal). These
  are mark colors by contract — entity-colored labels pair the mark with
  `--text-primary` text, and the warm identity/bond/accent family is never
  distinguished by color alone (bond keeps a ≥1.2x luminance gap from
  identity so the pair survives red-green color-vision deficiency). The
  integrity guard pins full-set coverage on the dark default, every light
  theme (CSS `color-scheme` or `theme.ts` group — the two sources are
  cross-checked), and any theme block partially overriding the set.

### Fixed

- Known-debt drift-class sweep (filed 2026-07-11): `ToolPolicyEditor`'s tool
  mode banner tones (`is-warn`/`is-danger`/`is-info`) derived from hardcoded
  Tailwind hues instead of the theme's `--warning`/`--error`/`--info` tokens,
  and `ProviderModelSelect` error text carried a raw red literal — both now
  token-driven. `ToolSpec` additionally accepts a server-declared
  `default_approval` ("approve" | "ask") which takes precedence over the kit's
  hardcoded runtime-defaults mirror; the mirror is now explicitly labeled a
  `#FALLBACK` for gateways that do not serve per-tool defaults (client-copied
  defaults rot — server truth preferred).
- `theme-solarized-light` was the only theme missing the semantic
  `--*-subtle`/`--*-border` token set, so the default dark theme's blue-family
  rgba values leaked into its cream palette wherever those tokens are consumed
  (stage pills, tool badges, ToolPolicyEditor's enabled-row accent border).
- Default (`:root`) `--success/--warning/--error` subtle + border literals
  carried Tailwind hues that did not match the base colors; aligned to one hue
  family per color role. `monitor-flow` and `panel-chat` fallback literals
  aligned to the same values (the tool badge previously carried a third,
  unrelated blue; one panel-chat background was a raw literal, now a proper
  token fallback).
- `monitor-flow` base stage pill derives from `--ui-pill-bg`/`--ui-pill-border`
  theme tokens instead of hardcoded white-alpha values, restoring correct
  rendering on light themes.

## 0.1.8 - 2026-06-14

### Fixed

- Improved the shared JSON viewer used by `@abstractframework/monitor-flow` and
  `@abstractframework/panel-chat` with a better default fold depth, fold-all
  controls, and correct wrapping for long structured output.
- Extended `@abstractframework/panel-chat` Markdown rendering so links and
  images render as first-class rich content instead of plain text.

## 0.1.7 - 2026-05-31

### Added

- UI Kit exports the shared Gateway browser-session sign-in card used by Gateway Console and thin clients.

### Changed

- Synchronized all AbstractUIC workspace package versions and updated `@abstractframework/panel-chat` to depend on `@abstractframework/ui-kit@^0.1.7`.

## 0.1.6 - 2026-05-26

### Added

- UI Kit exports `GatewaySessionSignInCard`, a shared Gateway user-token browser-session sign-in card for React thin clients.
- UI Kit `AfSelect` supports disabled options, disabled custom values with reason text, and custom option labels for dense editor selectors.

### Fixed

- UI Kit select popovers stop wheel-event propagation and style disabled options plus inline custom-value validation messages.

## 0.1.5 - 2026-05-12

### Fixed

- Correct `/monitor-flow` package exports so published consumers can resolve the bundled `agent_cycles.css` from `dist`.
- Use Node 24 in CI/release workflows for npm trusted publishing compatibility.

## 0.1.4 - 2026-05-12

### Fixed

- React package dist output is now usable as published ESM: relative runtime imports emit `.js` specifiers, and `@abstractframework/monitor-flow` copies `agent_cycles.css` into `dist`.
- `@abstractframework/panel-chat` now targets `@abstractframework/ui-kit@^0.1.4`.

### Added

- GitHub Actions CI for install, build, tests, and package dry-runs.
- GitHub Actions npm release workflow using trusted publishing/provenance, publishing packages in dependency order.

## 0.1.3 - 2026-02-05

### Fixed

- `@abstractframework/panel-chat` Markdown renderer now supports headings up to level 5 (`#####`) (see `panel-chat/src/markdown.tsx` + `panel-chat/src/panel_chat.css`).

## 0.1.2 - 2026-02-05

### Changed

- Documentation polish pass for public release (clearer entrypoints, tighter cross-links, and more actionable install guidance).
- Version bump to reflect the documentation release across packages.

## 0.1.1 - 2026-02-04

### Added

- User-facing documentation set and navigation:
  - `docs/getting-started.md` (entrypoint after `README.md`)
  - `docs/architecture.md` (includes Mermaid diagrams)
  - `docs/api.md` (package API map)
  - `docs/faq.md`
  - `docs/development.md`, `docs/publishing.md`, `docs/README.md`
- LLM-oriented docs: `llms.txt` and generated `llms-full.txt` (`scripts/generate-llms-full.py`).

### Changed

- React packages publish **compiled ESM + type declarations** from `dist/` (see `main` / `types` / `exports` in each package’s `package.json`).
- CSS is shipped as explicit package exports and must be imported by the host app:
  - `@abstractframework/ui-kit/theme.css`
  - `@abstractframework/panel-chat/panel_chat.css`
  - `@abstractframework/monitor-flow/agent_cycles.css`
  - `@abstractframework/monitor-active-memory/styles.css`
- `@abstractframework/monitor-gpu` custom element supports `mode: "full" | "icon"` (runtime + types).
- Docs are polished for first-time users (clear entrypoints, cross-links, and npm install examples).

## 0.1.0

- Initial repository snapshot (packages + baseline docs).

## Related docs

- Docs index: [`docs/README.md`](./docs/README.md)
- Publishing (maintainers): [`docs/publishing.md`](./docs/publishing.md)
