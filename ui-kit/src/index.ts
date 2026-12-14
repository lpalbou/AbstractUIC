export { THEMES, THEME_SPECS, applyTheme, getThemeSpec, themeClassName, type ThemeOption, type ThemeSpec } from "./theme.js";
export { FONT_SCALES, HEADER_DENSITIES, applyTypography, getFontScaleSpec, getHeaderDensitySpec, type FontScaleOption, type HeaderDensityOption } from "./typography.js";
export { AF_BREAKPOINTS, AF_MEDIA, installViewportVars, useAfMedia, viewportVarsFrom, type AfVisualViewportSample } from "./responsive.js";
export { AfSelect, type AfSelectProps, type AfSelectOption } from "./af_select.js";
export { ProviderModelSelect, type ProviderModelSelectProps, type ProviderOption } from "./provider_model_select.js";
export { ProviderModelPicker, PICKER_DISCOVERY_UNAVAILABLE, PICKER_REASONING_UNAVAILABLE, type ProviderModelPickerProps, type ProviderModelPickerValue } from "./provider_model_picker.js";
export { SpeculationSelect, SPECULATION_UNKNOWN, SPECULATION_UNSUPPORTED } from "./speculation_select.js";
export { normalizeSpeculationValue, speculationCapability, speculationSelection, speculationFromSelection, type SpeculationValue, type SpeculationCapability } from "./speculation_control.js";
export { reasoningFacts, usableSpeculation, usableReasoning, sendableModelOptions, resolveSendableModelOptions, resetModelOptions, clearUnusableModelOptions, type ModelOptions, type ReasoningFacts } from "./model_options.js";
export {
  GatewaySessionSignInCard,
  type GatewaySessionSignInCardProps,
  type GatewaySessionStatusTone,
} from "./gateway_session_signin.js";
export { ThemeSelect, type ThemeSelectProps } from "./theme_select.js";
export { FontScaleSelect, HeaderDensitySelect, type FontScaleSelectProps, type HeaderDensitySelectProps } from "./typography_select.js";
export { Icon, ICON_NAMES, type IconName } from "./icon.js";
export { GATEWAY_API_PATH, GATEWAY_CONNECTION_PATH, gatewayApiPath, gatewayResourcePath, joinBaseUrl } from "./gateway_paths.js";
export {
  ToolPolicyEditor,
  TOOL_POLICY_DEFAULTS,
  type ToolPolicyEditorProps,
  type ToolPolicySelection,
  type ToolPolicyDefaults,
  type ToolSpec,
  type ToolApprovalMode,
  type ToolStateBadge,
} from "./tool_policy_editor.js";
export {
  MATRIX_SCHEMA_VERSION,
  validateMatrixPayload,
  resolveCellView,
  applyCellAction,
  reconcilePatches,
  serializeCellPatches,
  type MatrixPayload,
  type MatrixPhase,
  type MatrixSection,
  type MatrixItem,
  type MatrixCell,
  type MatrixCellView,
  type MatrixCellControl,
  type MatrixCellOp,
  type MatrixCellPatch,
  type MatrixPatchDocument,
  type MatrixAvailability,
  type MatrixProvenance,
  type MatrixTrustState,
  type MatrixValidation,
} from "./phase_capability_matrix_core.js";
export { PhaseCapabilityMatrix, type PhaseCapabilityMatrixProps } from "./phase_capability_matrix.js";
export {
  resolveCriticalActionGate,
  normalizeCriticalActionFacts,
  type CriticalActionFact,
  type CriticalActionFacts,
  type CriticalActionGate,
  type CriticalActionGateInput,
} from "./critical_action_core.js";
export { CriticalActionDialog, type CriticalActionDialogProps } from "./critical_action_dialog.js";
export {
  GatewayConnectModal,
  fetchGatewayConnection,
  signInGateway,
  signOutGateway,
  gatewayStatusBadge,
  normalizeGatewayUrl,
  type GatewayConnectModalProps,
  type GatewayConnectionState,
} from "./gateway_connect_modal.js";
export {
  useGatewayConnection,
  isGatewayConnected,
  type GatewayConnection,
  type GatewayConnectionPhase,
  type UseGatewayConnectionOptions,
} from "./use_gateway_connection.js";
export {
  SteerComposer,
  submitSteer,
  readGatewayCsrfToken,
  readGatewayCsrfTokens,
  type SteerComposerProps,
  type SteerSubmitResult,
} from "./steer_composer.js";
export {
  DisclosureList,
  type DisclosureRow,
  type DisclosureSelection,
  type DisclosureListProps,
  type DisclosureListHandle,
} from "./disclosure_list.js";
export { AfChip, AfChipButton, afChipHue, type AfChipProps, type AfChipButtonProps, type AfChipTone } from "./af_chip.js";
export { AfDrawer, type AfDrawerProps } from "./af_drawer.js";
export { AfModal, type AfModalProps } from "./af_modal.js";
export { bindAfModal, afModalTabTarget, afModalFocusables, AF_MODAL_FOCUSABLE, type BindAfModalOptions } from "./af_modal_core.js";
export { AfMenu, type AfMenuProps, type AfMenuItem } from "./af_menu.js";
export { bindAfMenu, afMenuPlacement, type BindAfMenuOptions, type AfMenuPlacement, type AfMenuRect } from "./af_menu_core.js";
export { AfTopBarActions, type AfTopBarActionsProps } from "./af_top_bar_actions.js";
export {
  frameworkIdentity,
  appIdentity,
  knownAppIds,
  aboutRows,
  gatewayVersionRows,
  type FrameworkIdentity,
  type AppIdentity,
  type AboutRow,
  type GatewayAboutPayload,
} from "./identity.js";
export { AfAbout, AfAboutDialog, aboutLinks, aboutVersionFacts, aboutVersionsFromGateway, type AfAboutDialogProps, type AfAboutProps, type AfAboutVersions } from "./about.js";
export {
  AfAppearanceDialog,
  useAppearanceSettings,
  appearanceStorageKey,
  APPEARANCE_DEFAULTS,
  type AppearanceSettings,
  type AfAppearanceDialogProps,
} from "./appearance.js";
export { useGatewayVoice, streamTtsJsonl, ttsErrorDetail, voiceErrorSentence, MIN_RECORDING_MS, type GatewayVoice, type GatewayVoiceOptions, type TtsPlaybackStatus, type VoiceTranscription } from "./use_gateway_voice.js";
export { AfPhaseRadio, type AfPhaseRadioProps, type AfPhaseSlot } from "./af_phase_radio.js";
export { AfCognitionBloom, type AfCognitionBloomProps } from "./af_cognition_bloom.js";
export { AfConductGauge, type AfConductGaugeProps } from "./af_conduct_gauge.js";
export { AfMemoryHintChip, type AfMemoryHintChipProps } from "./af_memory_hint_chip.js";
export {
  conductAxes,
  isVerifyShaped,
  runningMedian,
  type ConductFacts,
  type ConductToolCall,
  type ConductBaseline,
  type ConductAxis,
  type ConductAxisId,
} from "./cognition_conduct_core.js";
export {
  EMOTION_REGISTERS,
  createBloomState,
  setBloomTargets,
  tickBloom,
  readBloom,
  drawBloomFrame,
  vignetteColor,
  effortRows,
  type EmotionRegister,
  type BloomState,
  type BloomReading,
  type BloomRenderOptions,
  type EffortFacts,
  type EffortRow,
} from "./cognition_bloom_core.js";
export {
  VoiceSettings,
  CreateVoicePanel,
  VOICE_SAMPLE_DEBOUNCE_MS,
  voiceGroup,
  voiceLanguage,
  voiceLanguages,
  voiceSpeaks,
  voiceLanguageLabel,
  voiceNameInCatalog,
  voiceLabel,
  isOpaqueId,
  cloneModelOf,
  voiceChoices,
  voiceChoicePatch,
  useVoiceSample,
  voiceSampleButton,
  type VoiceChoices,
  type VoiceSampleState,
  type VoicePreferences,
  type VoiceCatalog,
  type VoiceCreation,
} from "./voice_settings.js";
export {
  IdentityPanel,
  identityFormOf,
  identityFormChanged,
  identitySaveOf,
  identityDesignOptions,
  identityEngines,
  identityModels,
  identityHistoryRevs,
  identityHistoryRows,
  identityByWhom,
  identityWhenText,
  identityVoiceText,
  type IdentityPanelProps,
  type IdentityClient,
  type IdentityRecord,
  type IdentityLook,
  type IdentityVoice,
  type IdentitySave,
  type IdentitySaveStep,
  type IdentityDownload,
  type IdentityRefusalError,
  type IdentityForm,
  type IdentityHistoryRow,
} from "./identity_panel.js";
export {
  RULED_PHASES,
  PHASE_DESCRIPTORS,
  normalizePhase,
  reconcilePhaseList,
  type AfPhase,
  type PhaseDescriptor,
} from "./phase_radio_core.js";
export type {
  ApiError,
  ApiErrorCode,
  AttentionItem,
  AttentionWait,
  AutomationAttention,
  AutomationChanges,
  AutomationCommandType,
  AutomationDefinition,
  AutomationDetail,
  AutomationPolicyInput,
  AutomationNamedToolPolicy,
  AutomationStatus,
  AutomationNotify,
  EmailEventPayload,
  EmailFilter,
  EmailReceivedConfig,
  MyEmailStatus,
  NotifyChannel,
  AutomationSummary,
  AutomationsPage,
  AutomationTarget,
  CommandReceipt,
  ContextMode,
  CurrentOccurrence,
  AutomationLive,
  AutomationLiveState,
  AutomationSection,
  CreateAutomationRequest,
  CreateAutomationResponse,
  DiscussResponse,
  Duration,
  LastOccurrence,
  LastOccurrenceNotify,
  ManualEventPayload,
  Notify,
  OccurrenceArtifact,
  OccurrenceFailure,
  OccurrenceRow,
  OccurrenceWait,
  Page,
  RetryPolicy,
  ScheduleConfig,
  CalendarDay,
  CalendarScheduleConfig,
  ScheduleV2Config,
  SchedulePreview,
  ScheduleEventPayload,
  Timestamp,
  ToolApprovalPolicy,
  ToolCallToApprove,
  TriggerBinding,
  TriggerEnvelope,
  TriggerSource,
  TriggerSourceEntry,
  TriggerSourceKind,
  TriggerSpec,
  TriggerConnection,
  Mailbox,
  WaitAnswer,
  WaitKind,
} from "./automations/types.js";
export {
  AUTOMATIONS_PATH,
  MY_EMAIL_PATH,
  MY_MAILBOXES_PATH,
  TRIGGER_CONNECTIONS_PATH,
  SCHEDULE_PREVIEW_PATH,
  TRIGGER_SOURCES_PATH,
  AutomationApiError,
  createAutomationsClient,
  parseApiError,
  type AutomationsClient,
  type AutomationsClientOptions,
  type ListAutomationsQuery,
  type PageQuery,
} from "./automations/client.js";
export {
  API_ERROR_TEXT,
  ActionIds,
  SeenAckTracker,
  isDefinitiveError,
  TOOL_APPROVAL_CONSENT,
  WAIT_KIND_LABELS,
  waitToolCalls,
  parseEventPayload,
  eventPayloadFromWords,
  failureReasonWords,
  CONTROL_COMMANDS,
  SCHEDULE_PRESETS,
  STATUS_LABELS,
  apiErrorText,
  attentionAckCursor,
  consumedAttentionCursor,
  attentionLabel,
  automationControls,
  buildCreateRequest,
  contextLabel,
  DEFAULT_EMAIL_RECIPIENTS,
  DEFAULT_EMAIL_TRIGGER_FORM,
  EMAIL_DEFAULT_EVERY_MODEL,
  EMAIL_DEFAULT_EVERY_NO_MODEL,
  EMAIL_DEFAULT_MAX_BATCH,
  EMAIL_MAX_BATCH,
  EMAIL_MIN_EVERY_SECONDS,
  EMAIL_TEXT,
  EMAIL_TRIGGER_SOURCE_ID,
  EMAIL_TRIGGER_SOURCE_VERSION,
  emailAllowedRecipientsFrom,
  emailDefaultEvery,
  emailRecipientsFormFrom,
  emailRecipientsLabel,
  emailTriggerConfigFrom,
  emailTriggerLabel,
  emailUsable,
  isEmailTrigger,
  isPlainAddress,
  isPlainDomain,
  notifyEmails,
  notifyFor,
  notifyLabel,
  parseEntryList,
  type EmailAttachmentFilter,
  type EmailRecipientsForm,
  type EmailTriggerForm,
  currentOccurrenceLabel,
  relativeIn,
  formatUtc,
  intervalLabel,
  isApiError,
  occurrenceViews,
  parseDuration,
  DEFAULT_GROWING_MAX_TOKENS,
  GROWING_CONTEXT_HELP,
  reviseChanges,
  reviseFormFrom,
  automationModelFrom,
  withAutomationModel,
  type AutomationModelValue,
  scheduleLabel,
  triggerSummary,
  activeToggleCommand,
  type ControlId,
  type ControlState,
  type OccurrenceTone,
  type OccurrenceView,
  type ReviseDefinition,
  type ReviseForm,
  type ScheduleForm,
  type ScheduleWhen,
  // Round 16 (R16.1): calendar rules + served schedule facts.
  CALENDAR_DAYS,
  CALENDAR_KINDS,
  SCHEDULE_VERSION,
  SCHEDULE_TEXT,
  WALL_TIME_RE,
  calendarConfigFrom,
  calendarWhenFrom,
  isScheduleV2,
  isServedPreviewWhen,
  formatServedLocal,
  nextRunLabel,
  NEXT_RUN_WORDS,
  WALL_DATETIME_RE,
  isCalendarWhen,
  scheduleTriggerFrom,
  scheduleConfigFrom,
  schedulePreview,
  servedRuleText,
  timeZoneLine,
  type CalendarKind,
  type ScheduleText,
} from "./automations/panel_core.js";
export {
  AfCalendarRuleFields,
  AfServedSchedule,
  AfTimeZoneLine,
  DEFAULT_CALENDAR_AT,
  DEFAULT_CALENDAR_DAYS,
  calendarWhenOf,
  calendarRuleOf,
  calendarStateOf,
  withCalendarRule,
  DEFAULT_CALENDAR_STATE,
  type CalendarRuleState,
  useSchedulePreview,
  type CalendarWhen,
  type PreviewSchedule,
  type PreviewState,
  AfScheduleKind,
  AfEveryFields,
  EVERY_UNITS,
  type ScheduleKindOption,
  type EveryUnit,
} from "./automations/schedule_when.js";
export { editScheduleKinds, automationModelWords, automationEditSections, type AutomationEditSection } from "./automations/AutomationEditForm.js";
export { AutomationHeaderCard, type AutomationHeaderCardProps } from "./automations/automation_header_card.js";
export { VisibleContentMarker } from "./visible_content.js";
export { automationTriggerFrame, automationRunTask, unseenRuns, automationOpening } from "./automations/automation_thread.js";
export {
  automationToolChoice,
  automationToolModes,
  namedToolPolicyOf,
  namedToolPolicyFromModes,
  perToolRevise,
  toolsOnOf,
  type AutomationToolChoice,
} from "./automations/automation_tool_choice.js";
export {
  AutomationPanel,
  AutomationReviseForm,
  type AutomationReviseFormProps,
  type AutomationModelPickerOptions,
  AutomationStateLabel,
  CONTROL_ICONS,
  CONTROL_HINTS,
  CONTROL_LABELS,
  RUN_NOW_GROWING_LINE,
  RUN_NOW_GLYPH,
  ATTENTION_GLYPH,
  ATTENTION_TEXT,
  attentionBadgeTooltip,
  attentionBadgeLabel,
  attentionTarget,
  newestRunRow,
  NEWEST_RUN_SELECTOR,
  openingTarget,
  OpeningOnce,
  scrollParentOf,
  visibleRunAnchor,
  anchoredScrollTop,
  EARLIER_HOLD_MS,
  OPENING_HOLD_MS,
  type AutomationHeaderChip,
  type RunRowPlace,
  automationFailedNote,
  automationPausedNote,
  automationNotice,
  AutomationNoticeLine,
  useAutomationNoticeAction,
  type AutomationNotice,
  type AutomationNoticeAction,
  type AutomationNoticeState,
  TOOL_APPROVAL_HEADING,
  ATTENTION_FOCUS_MS,
  type AttentionText,
  RUN_NOW_NEXT_RUN_LINE,
  RUN_NOW_ONE_LINE,
  controlHint,
  DISCUSS_LABEL,
  RECEIVED_LABEL,
  notifyShown,
  taskOfTurn,
  occurrenceStartWords,
  STATUS_ICONS,
  plainTextRenderer,
  type AutomationPanelProps,
  type AutomationTurn,
  type GatewayResource,
  type RenderText,
  type RenderTurn,
} from "./automations/AutomationPanel.js";
export { AUTOMATION_EDIT_WORDS, type AutomationEditWords } from "./automations/automation_words.js";
export {
  automationGroups,
  automationGroupLabel,
  automationGroupOpenKey,
  readAutomationGroupOpen,
  writeAutomationGroupOpen,
  AUTOMATION_GROUP_DEFAULT_OPEN,
  type AutomationGroup,
  type AutomationGroups,
  type AutomationGroupId,
  type AutomationFoldGroup,
} from "./automations/automation_groups.js";
export { AutomationGroupFold, type AutomationGroupFoldProps } from "./automations/automation_group_fold.js";
export { AfFoldToggle, type AfFoldToggleProps } from "./af_fold_toggle.js";
export { automationLiveWords, liveElapsed, automationRefreshMs, LIVE_REFRESH_MS, type AutomationLiveWords } from "./automations/automation_live.js";
export { AutomationLiveLine, type AutomationLiveLineProps } from "./automations/automation_live_line.js";
export { AfScheduleDialog, dialogPreviewTrigger, dialogShowsZone, type AfScheduleDialogProps } from "./automations/AfScheduleDialog.js";
export {
  AfEmailOptionsFields,
  AfEmailSetupNotice,
  AfEmailTriggerFields,
  type AfEmailOptionsFieldsProps,
  type AfEmailSetupNoticeProps,
  type AfEmailTriggerFieldsProps,
} from "./automations/email_fields.js";
export { AfSwitch, AfSwitchInput, afSwitchIsActionable, afSwitchNextState, type AfSwitchProps } from "./af_switch.js";
export { AfSegmented, afSegmentedMove, afSegmentedTabStop, AF_SEGMENTED_MIN, AF_SEGMENTED_MAX, type AfSegmentedOption, type AfSegmentedProps } from "./af_segmented.js";
export { AfFilterBar, AfFilterFacetRow, type AfFilterBarProps, type AfFilterBarSearch, type AfFilterBarScope } from "./af_filter_bar.js";
export {
  afFilterChipHtml,
  afFilterChipClass,
  afFilterChipName,
  afFilterFacetHtml,
  afFilterFacetClass,
  afFilterFacetsHtml,
  afFilterScopeHtml,
  afFilterScopeButtonsHtml,
  AF_FILTER_FACET_ATTR,
  AF_FILTER_VALUE_ATTR,
  AF_FILTER_SCOPE_ATTR,
  type AfFilterFacet,
  type AfFilterOption,
  type AfFilterScopeOption,
} from "./af_filter_bar_core.js";
export { findVerbToggleLabels, type VerbToggleHit } from "./state_toggle_lint.js";
export { randomId, uuidV4FromBytes, insecureContextReason } from "./random_id.js";
export { checkLabelScale, LABEL_SCALE_SELECTOR, type LabelScaleHit, type LabelScaleOptions, HELPER_SCALE_SELECTOR, HELPER_MIN_PX, HELPER_MIN_TOUCH_PX, HELPER_TOUCH_MEDIA } from "./label_scale.js";
export { AfTabs, afTabsNextIndex, type AfTab, type AfTabsProps } from "./af_tabs.js";
export {
  WorkflowPicker,
  WorkflowPickerListbox,
  useExecutableWorkflows,
  type WorkflowPickerListboxProps,
  type ExecutableWorkflowsState,
  type UseExecutableWorkflowsOptions,
  type WorkflowPickerProps,
  type WorkflowPickerRequest,
} from "./workflow_picker.js";
export {
  WORKFLOW_PICKER_DEFAULT,
  WORKFLOW_PICKER_EMPTY,
  WORKFLOW_PICKER_GROUP_LABELS,
  WorkflowPickerContractError,
  allWorkflowsPath,
  executableWorkflowsPath,
  parseWorkflowListing,
  workflowPickerPath,
  gatewayDefaultDetail,
  parseExecutableWorkflows,
  workflowEntryDetail,
  workflowEntryTitle,
  workflowInterfaceLabel,
  WORKFLOW_INTERFACE_LABELS,
  workflowPickerGroups,
  workflowPickerNextIndex,
  workflowPickerRows,
  type ExecutableWorkflows,
  type WorkflowPickerRow,
  type WorkflowPickerDefault,
  type WorkflowPickerEntry,
  type WorkflowPickerGroup,
  type WorkflowPickerGroupId,
} from "./workflow_picker_core.js";

export { MultiSelect } from "./multi_select.js";
export { automationToolSelection, withAutomationTools } from "./automations/tool_selection.js";
export { AutomationToolsPicker } from "./automations/automation_tools_picker.js";
export { AutomationWorkflowPicker, flowNameOf, type AutomationWorkflowPickerOptions } from "./automations/automation_workflow_picker.js";
export { retargetAutomationInput, automationTargetValue } from "./automations/target_selection.js";
export { prepareAutomationTarget } from "./automations/prepare_target.js";
export {
  TRIGGER_WORDS_TEXT,
  connectionKind,
  connectionOf,
  connectionSentence,
  isEventTrigger,
  mailboxName,
  occurrenceEventCard,
  triggerConnectionId,
  triggerSourceName,
  triggerWords,
  whenWords,
  type OccurrenceEventCard,
} from "./automations/trigger_words.js";
export { automationTiming, compactCadence, compactDuration, lastRunText, nextRunText, type AutomationTiming } from "./automations/timing_line.js";
export { triggerSourceProblem } from "./automations/AutomationPanel.js";
// ui-kit 0.6.0 (round 4): rail drawer, file viewer, code highlighter, settings rows, voice section, relative time.
export { AfRailDrawer, AF_RAIL_WIDTH, railDrawerClampWidth, railDrawerKeyWidth, railDrawerNextIndex, railDrawerToggle, type AfRailDrawerProps, type AfRailItem } from "./af_rail_drawer.js";
export { AfFileViewer, fileViewerKind, fileViewerNeedsText, formatFileSize, type AfFileViewerKind, type AfFileViewerProps } from "./af_file_viewer.js";
export { AfCodeBlock, codeLanguage, highlightCode, type AfCodeBlockProps, type CodeToken, type CodeTokenKind } from "./code_highlight.js";
export { WorkspaceChooser, workspaceRunState, type WorkspaceChooserProps, type WorkspaceChooserStoredProps, type WorkspaceChooserRunProps } from "./workspace_chooser.js";
export {
  WORKSPACE_CHOOSER_TEXT,
  workspacePostureLabel,
  workspacePostureHelp,
  workspaceModeLabel,
  workspaceLevelHelp,
  workspaceModesUnderCap,
  workspaceChooserView,
  workspaceNewRowMode,
  workspaceModePayload,
  workspacePosturePayload,
  workspaceDefaultModePayload,
  workspaceAddPayload,
  workspaceRemovePayload,
  workspaceFollowPayload,
  workspacePolicyPath,
  workspaceDryRunPath,
  workspaceAsPolicy,
  workspaceAsEffective,
  workspaceAsState,
  workspaceChooserClient,
  workspaceDryRun,
  workspaceErrorSentence,
  workspaceRefusal,
  type WorkspaceMode,
  type WorkspaceAccess,
  type WorkspacePosture,
  type WorkspaceLevel,
  type WorkspaceRule,
  type WorkspacePolicy,
  type WorkspaceEffective,
  type WorkspaceEffectiveRow,
  type WorkspaceChooserState,
  type WorkspaceRunValue,
  type WorkspacePayload,
  type WorkspaceChooserView,
  type WorkspaceChooserRow,
  type WorkspaceChooserText,
  type WorkspaceTarget,
  type WorkspaceRequest,
} from "./workspace_chooser_core.js";
export { AfSettingsGroup, AfSettingRow, AfOverrideRow, type AfSettingsGroupProps, type AfSettingRowProps, type AfOverrideRowProps } from "./af_settings_rows.js";
export { IterationLimitField, iterationLimitDefaultFrom, iterationLimitFromInput, iterationLimitProblem, iterationLimitDefaultLabel, iterationLimitAppliedText, type IterationLimitFieldProps, type IterationLimitValue, type IterationLimitDefault, type IterationLimitApplied } from "./iteration_limit_field.js";
export {
  AfVoiceSection,
  VOICE_LATENCY_OPTIONS,
  VOICE_LANGUAGE_OPTIONS,
  voiceTtsRequest,
  voiceSttRequest,
  voiceTtsOverrideSummary,
  voiceSttOverrideSummary,
  type AfVoiceSectionProps,
  type VoiceClientPreferences,
} from "./af_voice_section.js";
export { formatRelativeTime, formatExactTime, formatShortDate, timeValueMs } from "./relative_time.js";
export { audioOutputSelectable } from "./use_gateway_voice.js";
// ui-kit 0.7.0 (round 5): the shared waveform audio player (AfFileViewer plays audio with it).
export { AfAudioPlayer, AUDIO_WAVEFORM_BARS, audioPeaks, audioSeekTime, formatAudioTime, type AfAudioPlayerProps } from "./af_audio_player.js";
// ui-kit 0.7.1 (round 6): the gateway's voice routes + devices, tests, level meter.
export {
  voiceDefaultSummary,
  voiceRouteText,
  sttRouteText,
  transcribingLine,
  elapsedSeconds,
  microphoneErrorSentence,
  listVoiceDevices,
  unlockDeviceLabels,
  openMicrophone,
  watchLevel,
  recordSample,
  playOnDevice,
  playTestTone,
  inputGainSupported,
  clampVolume,
  SILENT_LEVEL,
  type VoiceDefaults,
  type VoiceRouteDefault,
  type VoiceDevice,
} from "./voice_devices.js";
export { AfTooltip, useAfTooltips, type AfTooltipProps } from "./af_tooltip.js";
export { bindAfTooltips, acquireAfTooltips, afTooltipPlacement, afTooltipText, afTooltipAttributes, AF_TOOLTIP_DELAY_MS, AF_TOOLTIP_ATTR, AF_TOOLTIP_CONTENT_ATTR, type AfTooltipContent, type BindAfTooltipsOptions, type AfTooltipPlacement, type AfTooltipRect } from "./af_tooltip_core.js";
// ui-kit 0.8.7 (round 16, R16.1 A2): the account time-zone picker (preferences).
export { AfTimeZonePicker, TIME_ZONE_GATEWAY_DEFAULT, timeZoneOptions, type AfTimeZonePickerProps, type TimeZonePreference } from "./time_zone_picker.js";
// --- ui-primitives (voice) ---
// 0035: voice IN / voice OUT as standalone composables, the one microphone button, the
// preference and defaults hooks, the voice library, the gateway's voice routes.
export { AfVoiceOutput, SAFARI_OUTPUT_NOTE, SYSTEM_OUTPUT_NOTE, OUTPUT_ACTION_REOPEN, OUTPUT_ACTION_NAMES, OUTPUT_DEFAULT_LABEL, type AfVoiceOutputProps, type AfVoiceOutputLabels, type VoiceOutputValue, type VoiceDeviceLister } from "./af_voice_output.js";
export { AfVoiceInput, clampInputGain, type AfVoiceInputProps, type AfVoiceInputLabels, type VoiceInputValue } from "./af_voice_input.js";
export { AfVoiceMicButton, VOICE_MIC_TEXT, type AfVoiceMicButtonProps } from "./af_voice_mic_button.js";
export { useVoiceDefaults, type VoiceDefaultsState } from "./use_voice_defaults.js";
export { useVoicePreferences, loadVoicePreferences, saveVoicePreferences } from "./use_voice_preferences.js";
export { VOICE_CAPTURE_OPTIONS, gatewayVoiceOptions, type AfVoiceSectionRows } from "./af_voice_section.js";
export {
  VoiceLibraryPanel,
  VOICE_LANGUAGE_LABELS,
  VOICE_RECORDING_MAX_MS,
  voiceLanguagesFromAnswer,
  voiceRecordId,
  type VoiceLibrary,
  voiceReferenceSeconds,
  voiceReferenceLabel,
  type VoiceRecord,
  type VoiceRecordFrom,
  type VoicePlayOn,
} from "./voice_settings.js";
export { voiceCaptureMode, ttsVoiceKey, type VoiceCaptureMode } from "./use_gateway_voice.js";
export { recordingAbortError } from "./voice_devices.js";
// ui-kit 0.9.21: rebuild long-lived audio graphs on the current system output (Re-open audio, devicechange).
export { reopenAudioOutput, onAudioOutputEvent, closeAudioContext, CHIME_FAILED, CHIME_FAILED_SYSTEM, type AudioOutputEvent } from "./voice_devices.js";
export { AfVoiceLevelMeter, useVoiceLevel, type AfVoiceLevelMeterProps, type VoiceLevelSource } from "./af_voice_level_meter.js";
export { GATEWAY_VOICE_ROUTES, voiceClonePath, voiceCloneDeployPath, runVoiceTtsPath, runTranscribePath, entityVoicePath } from "./gateway_paths.js";
// --- ui-primitives (tools-models) ---
// Backlog 0033 (tool selection) + 0034 (provider/model/reasoning/MTP picker), ADR 0001.
export {
  TOOL_MODES,
  normalizeToolMode,
  toolModeInDialect,
  normalizeToolCatalog,
  toolCatalogWarnings,
  effectiveToolLayers,
  resolveToolModes,
  inheritedToolModes,
  setToolMode,
  setGroupToolMode,
  BULK_AUTO_MAX_RANK,
  bulkAutoReaches,
  hasToolChoices,
  planRunTools,
  withRunTools,
  toWorkflowApprovalPolicy,
  trustAfterApproveAll,
  approvalCovered,
  type ToolMode,
  type ToolModeDialect,
  type ToolCatalogItem,
  type ToolModeLayer,
  type ToolLayers,
  type ToolModeSource,
  type ResolvedToolMode,
  type RunToolPolicy,
  type RunToolPlan,
  type WorkflowToolApprovalPolicyShape,
} from "./tool_plan.js";
export {
  ToolModeEditor,
  ToolModeEditorForPayload,
  type ToolModeEditorForPayloadProps,
  TOOL_MODE_LABELS,
  TOOL_LAYER_RESET,
  TOOL_LAYER_OWNER,
  BULK_AUTO_CAP_SENTENCE,
  type ToolModeEditorProps,
  type ToolModeLabels,
} from "./tool_mode_editor.js";
export {
  createToolLayerStore,
  toolIdentityKey,
  TOOL_LAYER_STORE_WHERE,
  TOOL_SESSION_LAYERS_MAX,
  type ToolLayerStore,
} from "./tool_layer_store.js";
export { describeToolMode, toolPolicySelectionToLayer } from "./tool_policy_editor.js";
export {
  gatewayTextDefault,
  gatewayDefaultSummary,
  gatewayDefaultLabel,
  reasoningLadderFrom,
  createGatewayModelTransport,
  withRunModel,
  type GatewayModelDefault,
  type GatewayRequest,
  type GatewayModelTransport,
  type RunModelValue,
} from "./gateway_models.js";
export {
  GATEWAY_TOOLS_ROUTE,
  GATEWAY_PROVIDERS_ROUTE,
  GATEWAY_MODEL_CAPABILITIES_ROUTE,
  GATEWAY_CAPABILITY_DEFAULTS_ROUTE,
  GATEWAY_CAPABILITIES_ROUTE,
  gatewayProviderModelsRoute,
} from "./gateway_paths.js";
export { PINNED_FIELD_TEXT } from "./provider_model_select.js";
export { PICKER_REASONING_UNKNOWN, PICKER_REASONING_OVERRIDE } from "./provider_model_picker.js";
// --- ui-primitives (shell) ---
// Backlog 0036 (ADR 0001): the app shell — identity in the top-right cluster, the drawer
// system (AfRailDrawer is now a wrapper over it), AfAppShell, the kit-owned About fetch.
export { AfAppShell, type AfAppShellProps, type AfAppShellTopBar, type AfAppShellNav } from "./af_app_shell.js";
export {
  AfDrawerSystem,
  AfPanelHeaderActions,
  AfPanelErrorBoundary,
  railDrawerDragWidth,
  railDrawerSide,
  railDrawerActiveFor,
  railDrawerSetActive,
  railDrawerParseRequest,
  railDrawerMounted,
  railDrawerReadStored,
  railDrawerWriteStored,
  railDrawerPanelWidth,
  railDrawerStoredActive,
  railDrawerTopOffset,
  type AfDrawerSystemProps,
  type AfDrawerPanel,
  type AfDrawerActive,
  type AfDrawerSide,
  type AfDrawerStored,
} from "./af_drawer_system.js";
export { drawerTop, drawerFocusTarget } from "./af_drawer.js";
export { topBarPillText, topBarConnection, identityTitle, accountTitle, useAfTopBarHeight, AF_TOPBAR_HEIGHT_VAR, type AfTopBarConnection } from "./af_top_bar_actions.js";
export { principalFromConnection, principalLabel, gatewayHostLabel, AF_DEFAULT_TENANT, type AfPrincipal } from "./principal.js";
export { fetchAboutVersions, ABOUT_VERSIONS_CHECKING, type AfGatewayFetch } from "./about.js";
export type { GatewayPrincipalPayload } from "./gateway_connect_modal.js";
// --- ui-primitives (session-policy-kit) ---
// A conversation's tool policy on the gateway (session tool policy contract v1) and its bridge to
// the tool layers (backlog 0033).
export {
  sessionToolPolicyCapability,
  createSessionToolPolicyClient,
  asSessionToolPolicy,
  sessionPolicyFromLayer,
  layerFromSessionPolicy,
  sessionPolicyClampedLines,
  SESSION_TOOL_POLICY_UNSUPPORTED,
  SessionToolPolicyUnsupportedError,
  SessionToolPolicyConflictError,
  SessionToolPolicyRevisionError,
  SESSION_TOOL_POLICY_NO_REVISION,
  sessionPolicyBodyIsEmpty,
  sessionToolPolicyScope,
  type SessionToolPolicyScope,
  type SessionToolPolicyRevisionedClient,
  type SessionToolPolicyBody,
  type SessionToolPolicy,
  type SessionToolPolicyClient,
  type SessionToolPolicyCapability,
  type SessionToolPolicyRequest,
} from "./session_tool_policy.js";
export {
  TOOL_LAYER_GATEWAY_WHERE,
  TOOL_LAYER_BROWSER_FALLBACK,
  type ToolLayerStorage,
  type SessionLayerState,
  type ToolLayerStoreOptions,
} from "./tool_layer_store.js";
export { policySetLine, TOOL_SESSION_OFF_HELP, TOOL_POLICY_SCOPE_UNSAID } from "./tool_mode_editor.js";
export { SESSION_ID_PATTERN, sessionToolPolicyRoute } from "./gateway_paths.js";

// Tool calls in words (operator QA 2026-10-29): approval cards never print raw JSON.
export { describeToolCall, describeToolResult, groupToolCalls, prettyQuotes, readableKey, shortUrl, type ToolCallInput, type ToolCallWords, type ToolResultInput, type ToolResultWords } from "./tool_call_words.js";
export { ToolCallWordsList, ToolResultWords as ToolResultWordsView, toolCallLine, type ToolCallWordsListProps, type ToolResultWordsProps } from "./tool_call_words_view.js";
// Cloud provider cards and brand marks (operator finding 2026-10-29): one card per cloud provider
// AbstractCore supports (key check before any save, never an overwrite), engines' and providers'
// official marks inlined with their source, licence and date.
export { CloudProviderCards, type CloudProviderCardsProps } from "./cloud_provider_cards.js";
export {
  CLOUD_PROVIDER_TEXT,
  cloudProvidersClient,
  cloudProvidersFromDiscovery,
  connectionsFromProfiles,
  connectionsFor,
  connectionStatus,
  connectionCreateBody,
  connectionName,
  freshConnectionId,
  keyCheckResult,
  savedSentence,
  connectedSentence,
  cloudCardsFromDiscovery,
  cardConnections,
  cardStatus,
  cardEditTarget,
  freshIdFromStem,
  slugId,
  normalizeBaseUrl,
  validBaseUrl,
  OPENAI_COMPATIBLE_PRESETS,
  GENERIC_COMPATIBLE_CARD,
  NATIVE_ENDPOINT_RULES,
  type CloudCard,
  type ConnectResult,
  type CheckedKey,
  type CloudConnection,
  type CloudProvider,
  type CloudProvidersClient,
  type CloudRequest,
  type KeyCheckAnswer,
  type KeyCheckResult,
  type SaveScope,
  type SavedConnection,
} from "./cloud_providers_core.js";
export {
  BRAND_ICONS,
  BRAND_FALLBACKS,
  BRAND_LOGO_PERMITTED,
  BRAND_CARD_IDS,
  BrandMark,
  brandIconSvg,
  brandMarkHtml,
  brandMarkInfo,
  type BrandIcon,
  type BrandFallback,
  type BrandMarkInfo,
} from "./brand_icons.js";
export { ActivityAvatar, type ActivityAvatarProps, type AvatarQuality } from "./activity_avatar.js";
export { SessionCard, type SessionCardProps } from "./session_card.js";
// An entity at a glance (gateway backlog 1012: `GET /entities/{name}/tile`): one card for every app.
export { EntityCard, type EntityCardProps, type EntityCardStatus, type EntityCardDensity, type EntityCardAttention, type EntityCardNotice } from "./entity_card.js";
export {
  ENTITY_CARD_ACT_WORDS,
  entityAgeWords,
  entityCardActName,
  entityCardActs,
  entityCardSummary,
  entityFailuresWords,
  entityCountsWords,
  entityDurationWords,
  entityMomentWords,
  entityNowWords,
  entityTroubleWords,
  entityWhenWords,
  type EntityCardAct,
  type EntityCardActsView,
  type EntityCardLife,
  type EntityCardLoop,
  type EntityTile,
  type EntityTilePhase,
} from "./entity_card_words.js";
export { AutomationCard, automationCardSchedule, automationCardNext, type AutomationCardProps } from "./automation_card.js";
export { sessionContentRevision, sessionReadTarget, sessionOpeningReceipts, isConversationTurn, sessionNeedsAttention, sessionActivityFromRuns, sessionReadScope, SessionReadStore, type SessionActivity, type SessionReceipt } from "./session_activity.js";
export { createSessionReadClient, sessionReadIdentity, sessionReadEventReceipt, type SessionReadClient, type SessionReadEvent } from "./session_read_client.js";
export { useSessionReads, SessionReadMarker } from "./session_reads.js";
export { AppleActivityAvatar } from "./apple_avatars.js";
export { AppleAvatarEngine, APPLE_AVATARS, isAppleAvatar, type AppleAvatarDesign } from "./apple_avatar_engine.js";
export { AvatarRenderer, avatarDesigns, avatarGazeTarget, avatarPaletteFromCss, parseAvatarFrame, type AvatarFrameDescriptor, type AvatarPalette, type AvatarColor, type AvatarDesign, type AvatarPose, type AvatarSource } from "./avatar_renderer.js";
