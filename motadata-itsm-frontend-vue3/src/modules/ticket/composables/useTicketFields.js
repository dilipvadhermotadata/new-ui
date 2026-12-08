import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useMspConfigComputed } from '@/state/msp-config'
import constants from '@/constants'
import { stageConstants, ticketStageLabel } from '@/utils/status'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import duration from '@/filters/duration'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import SlaName from '@/components/sla-name.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import ReleaseRiskTypePicker from '@/components/data-picker/release-risk-type-picker.vue'
import ReleaseReasonTypePicker from '@/components/data-picker/release-reason-type-picker.vue'
import ReleaseTypePicker from '@/components/data-picker/release-type-picker.vue'
import MessengerAppConfigPicker from '@/components/data-picker/messenger-app-config-picker.vue'
import { matchesFieldFilter } from '@/composables/useFieldFilter'

// Field dispatch for the "Ticket Fields" section (business + system/audit
// fields) — extracted out of panel-properties.vue so that file isn't also
// where SLA/Calendar/Requester/Additional Fields logic lives.
//
// FIELD_DEFS is plain declarative data, one entry per field — ported
// field-by-field from the legacy sidebar.vue. Every entry has a `valueKey`
// (its key in modelValue/resource), a `label`, and a `component`. Most
// business fields also set `dropdown: true` plus a small `flags` object —
// those go through ONE shared prop-builder (dropdownProps) instead of each
// writing out modelValue/disabled/allowClear/onUpdate by hand, so the only
// thing that varies field-to-field is data (which flags are set), not code.
// The handful of fields with genuinely bespoke behavior (status, assignee,
// tags, currentStage, knownError, ...) set `props` directly — an escape
// hatch, not the default path. `type: 'system'` marks the read-only
// audit-metadata fields, gated separately by systemFieldGateOk.
export function useTicketFields(
  props,
  { emit, searchQuery, fieldFilter, isPinned, suggestedCategoryId }
) {
  const { t, tc } = useI18n()
  const { enableMsp } = useMspConfigComputed()

  const isChangeOrRelease =
    props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE

  // Resolved through ticketStageLabel rather than a local stages lookup: the
  // stage lists feed PICKERS and stop at Review, so a ticket sitting in the
  // closing stage rendered its raw key ("close") here.
  const currentStageLabel = computed(
    () => ticketStageLabel(props.moduleName, props.changeStage) || '---'
  )

  // Mirrors sidebar.vue's getClosedTimeDurationDiffFn.
  const closedTimeDurationText = computed(() => {
    const r = props.resource
    if (!r.lastClosedTime || !r.createdAt || r.lastClosedTime <= r.createdAt) {
      return `0 ${tc('seconds')}`
    }
    return duration(Math.abs(r.lastClosedTime - r.createdAt))
  })

  function handleFieldChange(patch) {
    emit('update:modelValue', patch)
  }

  function fieldRules(valueKey) {
    return props.singleFieldRulesStateFn(valueKey) || {}
  }

  // Stage-aware read-only rules ported verbatim from the legacy sidebar.vue.
  // Reviewer fields invert the usual gate — editable in the REVIEW stage even
  // when the ticket is otherwise disabled — so they are handled separately.
  function computeFieldDisabled(key, rules) {
    const stage = props.changeStage
    const referredBack = props.resource.approvalStatus === 'referred_back'
    if (key === 'changeReviewer' || key === 'releaseReviewer') {
      return stage === stageConstants.REVIEW ? false : !!(props.disabled || rules.disable)
    }
    let disabled = !!(props.disabled || rules.disable)
    if (
      (key === 'changeType' || key === 'releaseType') &&
      stage === stageConstants.APPROVAL &&
      !referredBack
    ) {
      disabled = true
    }
    if (key === 'releaseEngineer' && stage === stageConstants.TESTING) {
      disabled = true
    }
    if (
      key === 'releaseManager' &&
      [stageConstants.BUILD, stageConstants.TESTING, stageConstants.DEPLOYMENT].includes(stage)
    ) {
      disabled = true
    }
    return disabled
  }

  // ── ONE prop-builder for every `dropdown: true` field. What varies between
  // fields is only which `flags` are set — no per-field functions. ──
  function dropdownProps(key, def) {
    const valueKey = def.valueKey
    const rules = fieldRules(valueKey)
    const flags = def.flags || {}
    const built = {
      modelValue: props.modelValue?.[valueKey],
      asInput: false,
      allowClear: flags.noAllowClear ? false : !props.isRequiredFn(valueKey),
      hiddenOptionsKeys: rules.hiddenOptionsKeys || [],
      visibleOptionsKeys: rules.visibleOptionsKeys || [],
      disabled: computeFieldDisabled(key, rules),
      'onUpdate:modelValue': (val) => handleFieldChange({ [valueKey]: val }),
    }
    if (flags.fullPath) {
      built.fullPath = true
      built.moduleName = props.moduleName
    }
    if (flags.suggestedValue) {
      built.suggestedValue = suggestedCategoryId.value
    }
    if (flags.technician) {
      built.moduleName = props.moduleName
      built['filter-data'] = rules.filterData || {}
      // The technician picker ignores allowClear for its "Unassigned" option; only
      // mandatorySelection stops a required role being cleared through it.
      built.mandatorySelection = props.isRequiredFn(valueKey)
    }
    if (flags.multiple) {
      built.multiple = true
    }
    return built
  }

  // ── FIELD_DEFS — one entry per field. Plain data wherever possible;
  // `props` is only set for fields that don't fit the dropdown/readonly
  // shapes. ──
  const FIELD_DEFS = {
    // `section` marks primary (always-visible) vs. secondary (behind "View
    // more") business fields — see businessFieldKeys below, which derives
    // PRIMARY/SECONDARY_FIELD_KEYS from this instead of maintaining a
    // separate key list per section. `when` gates module-conditional fields;
    // absent = always included for its section.
    currentStage: {
      section: 'primary',
      when: () => isChangeOrRelease,
      label: () => t('current_stage'),
      component: 'FlotoPill',
      props: () => ({
        label: currentStageLabel.value,
        accent: true,
        dot: true,
        truncate: true,
        color: 'var(--detail-pill-text)',
      }),
    },
    status: {
      section: 'primary',
      valueKey: 'statusId',
      label: () => t('status'),
      component: 'FlotoStatusPicker',
      props: () => {
        const rules = fieldRules('statusId')
        // `props.disabled` folds in detail.vue's isChangeDisabled, true for the
        // approval and review stages (stageTabMap's 'field_update'). That flag
        // locks the record's FIELDS in those stages; the pre-v2 stage strip was
        // rendered with no `disabled` binding at all, so the stage status stayed
        // changeable there. Honouring it here parked a Change in "Review: Failed"
        // with no way out. Change/Release keep only v1's gates: closed ticket,
        // a rejected stage status, and the statusId form rule.
        // Approval stage included: v1's stage strip showed that stage's status
        // as read-only coloured text, since approvals drive it, not the picker.
        const stageLocked =
          isChangeOrRelease &&
          (!!props.resource?.prevStatusId || props.changeStage === stageConstants.APPROVAL)
        const statusDisabled = isChangeOrRelease
          ? props.isTicketClosed || stageLocked || !!rules.disable
          : props.disabled || props.isTicketClosed || !!rules.disable
        return {
          modelValue: props.modelValue?.statusId,
          moduleName: props.moduleName,
          // Change/Release: scope the picker to only the current stage's statuses.
          // Without this, all stages' statuses (Planning/Approval/Review/etc.) are
          // shown at once — the old stage-action-info.vue and header-v2.vue both
          // already pass :stage; the sidebar was the missing piece.
          stage: isChangeOrRelease ? props.changeStage : undefined,
          hiddenOptionsKeys: rules.hiddenOptionsKeys || [],
          visibleOptionsKeys: rules.visibleOptionsKeys || [],
          disabled: statusDisabled,
          // Locked by the workflow rather than by permissions, so it reads as
          // the value it is — coloured text, as the pre-v2 stage strip showed a
          // rejected stage — instead of a greyed-out input.
          ...(stageLocked ? { coloredText: true } : {}),
          'onUpdate:modelValue': (val) => handleFieldChange({ statusId: val }),
        }
      },
    },
    priority: {
      section: 'primary',
      valueKey: 'priorityId',
      label: () => t('priority'),
      component: 'FlotoPriorityPicker',
      // Not `dropdown: true`: the priority picker has no allowClear. The rule
      // props mirror the pre-v2 primary-row.vue bindings.
      props: () => {
        const rules = fieldRules('priorityId')
        return {
          modelValue: props.modelValue?.priorityId,
          disabled: !!(props.disabled || rules.disable),
          hiddenOptionsKeys: rules.hiddenOptionsKeys || [],
          visibleOptionsKeys: rules.visibleOptionsKeys || [],
          'onUpdate:modelValue': (val) => handleFieldChange({ priorityId: val }),
        }
      },
    },
    assignee: {
      section: 'primary',
      valueKey: 'technicianId',
      label: () => t('assignee'),
      component: 'FlotoTechnicianPicker',
      props: () => {
        const rules = fieldRules('technicianId')
        return {
          modelValue: props.modelValue?.technicianId,
          disabled: !!(props.disabled || rules.disable),
          moduleName: props.moduleName,
          groupId: props.modelValue?.groupId,
          changeTechnicianOnGroupChange: true,
          mandatorySelection: props.isRequiredFn('technicianId'),
          hiddenOptionsKeys: rules.hiddenOptionsKeys || [],
          visibleOptionsKeys: rules.visibleOptionsKeys || [],
          'filter-data': rules.filterData || {},
          'onUpdate:modelValue': (val) => handleFieldChange({ technicianId: val }),
        }
      },
    },
    group: {
      section: 'primary',
      valueKey: 'groupId',
      label: () => t('technician_group'),
      component: 'FlotoTechnicianGroupPicker',
      props: () => {
        const rules = fieldRules('groupId')
        return {
          modelValue: props.modelValue?.groupId,
          disabled: !!(props.disabled || rules.disable),
          asInput: false,
          mandatorySelection: props.isRequiredFn('groupId'),
          hiddenOptionsKeys: rules.hiddenOptionsKeys || [],
          visibleOptionsKeys: rules.visibleOptionsKeys || [],
          'onUpdate:modelValue': (val) => handleFieldChange({ groupId: val }),
        }
      },
    },
    urgency: {
      section: 'primary',
      valueKey: 'urgencyId',
      label: () => t('urgency'),
      component: 'FlotoUrgencyPicker',
      dropdown: true,
    },
    impact: {
      section: 'primary',
      valueKey: 'impactId',
      label: () => t('impact'),
      component: 'FlotoImpactPicker',
      dropdown: true,
    },
    tags: {
      section: 'primary',
      valueKey: 'tags',
      label: () => t('tags'),
      component: 'FlotoTagsPicker',
      props: () => ({
        modelValue: props.modelValue?.tags,
        disabled: props.disabled || fieldRules('tags').disable,
        required: props.isRequiredFn('tags'),
        confirmBeforeRemove: true,
        variant: 'neutral-lighter',
        // Read-only with nothing set renders '---', like the other value rows.
        showEmpty: true,
        linkAddButton: true,
        // The sidebar's value column is narrow enough that the tags wrap; the
        // picker only spaces them horizontally, so wrapped rows touch without
        // this.
        useYMargin: true,
        'onUpdate:modelValue': (val) => handleFieldChange({ tags: val }),
      }),
    },
    category: {
      section: 'secondary',
      valueKey: 'categoryId',
      label: () => tc('category'),
      component: 'FlotoCategoryPicker',
      dropdown: true,
      flags: { fullPath: true, suggestedValue: true },
    },
    department: {
      section: 'secondary',
      valueKey: 'departmentId',
      label: () => tc('department'),
      component: 'FlotoDepartmentPicker',
      dropdown: true,
      flags: { fullPath: true },
    },
    company: {
      section: 'secondary',
      when: () => enableMsp.value,
      valueKey: 'companyId',
      label: () => tc('company'),
      component: CompanyPicker,
      dropdown: true,
    },
    source: {
      section: 'secondary',
      when: () => props.moduleName === constants.REQUEST,
      valueKey: 'sourceId',
      label: () => t('source'),
      component: 'FlotoSourcePicker',
      dropdown: true,
      flags: { noAllowClear: true },
    },
    location: {
      section: 'secondary',
      valueKey: 'locationId',
      label: () => tc('location'),
      component: 'FlotoLocationPicker',
      dropdown: true,
      flags: { fullPath: true },
    },
    vendor: {
      section: 'secondary',
      valueKey: 'vendorId',
      label: () => tc('vendor'),
      component: VendorPicker,
      dropdown: true,
    },
    supportLevel: {
      section: 'secondary',
      when: () => props.moduleName === constants.REQUEST,
      valueKey: 'supportLevel',
      label: () => t('support_level'),
      component: 'FlotoSupportLevelPicker',
      dropdown: true,
    },
    // Problem
    businessService: {
      section: 'secondary',
      when: () => props.moduleName === constants.PROBLEM,
      valueKey: 'businessServiceId',
      label: () => t('business_service'),
      component: 'FlotoBusinessServicePicker',
      dropdown: true,
    },
    natureOfProblem: {
      section: 'secondary',
      when: () => props.moduleName === constants.PROBLEM,
      valueKey: 'natureOfProblem',
      label: () => t('nature_of_problem'),
      component: 'FlotoDropdownPicker',
      props: () => ({
        modelValue: props.modelValue?.natureOfProblem,
        disabled: computeFieldDisabled('natureOfProblem', fieldRules('natureOfProblem')),
        asInput: false,
        allowClear: !props.isRequiredFn('natureOfProblem'),
        hiddenOptionsKeys: fieldRules('natureOfProblem').hiddenOptionsKeys || [],
        visibleOptionsKeys: fieldRules('natureOfProblem').visibleOptionsKeys || [],
        options: [
          { text: t('proactive'), key: 'proactive' },
          { text: t('reactive'), key: 'reactive' },
        ],
        'onUpdate:modelValue': (val) => handleFieldChange({ natureOfProblem: val || null }),
      }),
    },
    knownError: {
      section: 'secondary',
      when: () => props.moduleName === constants.PROBLEM,
      valueKey: 'knownError',
      label: () => t('known_error'),
      component: 'FlotoDropdownPicker',
      props: () => {
        const kv = props.modelValue?.knownError
        return {
          modelValue: kv === undefined || kv === null ? undefined : String(kv),
          disabled: computeFieldDisabled('knownError', fieldRules('knownError')),
          asInput: false,
          allowClear: !props.isRequiredFn('knownError'),
          options: [
            { text: t('yes'), key: 'true' },
            { text: t('no'), key: 'false' },
          ],
          'onUpdate:modelValue': (val) => handleFieldChange({ knownError: val === 'true' }),
        }
      },
    },
    // Change
    changeRisk: {
      section: 'secondary',
      when: () => props.moduleName === constants.CHANGE,
      valueKey: 'riskTypeId',
      label: () => t('change_risk'),
      component: 'FlotoRiskTypePicker',
      dropdown: true,
    },
    changeReason: {
      section: 'secondary',
      when: () => props.moduleName === constants.CHANGE,
      valueKey: 'reasonType',
      label: () => t('change_reason'),
      component: 'FlotoReasonTypePicker',
      dropdown: true,
    },
    changeType: {
      section: 'secondary',
      when: () => props.moduleName === constants.CHANGE,
      valueKey: 'changeTypeId',
      label: () => tc('change_type'),
      component: 'FlotoChangeTypePicker',
      dropdown: true,
    },
    targetEnvironment: {
      section: 'secondary',
      when: () => props.moduleName === constants.CHANGE,
      valueKey: 'targetEnvironment',
      label: () => t('target_environment'),
      component: 'FlotoTargetEnvironmentPicker',
      dropdown: true,
    },
    changeImplementor: {
      section: 'secondary',
      when: () => props.moduleName === constants.CHANGE,
      valueKey: 'changeImplementor',
      label: () => t('change_implementer'),
      component: 'FlotoTechnicianPicker',
      dropdown: true,
      flags: { technician: true },
    },
    changeManager: {
      section: 'secondary',
      when: () => props.moduleName === constants.CHANGE,
      valueKey: 'changeManager',
      label: () => t('change_manager'),
      component: 'FlotoTechnicianPicker',
      dropdown: true,
      flags: { technician: true },
    },
    changeReviewer: {
      section: 'secondary',
      when: () => props.moduleName === constants.CHANGE,
      valueKey: 'changeReviewer',
      label: () => t('change_reviewer'),
      component: 'FlotoTechnicianPicker',
      dropdown: true,
      flags: { technician: true },
    },
    // Release (riskTypeId/reasonType shared with change — only one module renders)
    releaseRisk: {
      section: 'secondary',
      when: () => props.moduleName === constants.RELEASE,
      valueKey: 'riskTypeId',
      label: () => t('release_risk'),
      component: ReleaseRiskTypePicker,
      dropdown: true,
    },
    releaseReason: {
      section: 'secondary',
      when: () => props.moduleName === constants.RELEASE,
      valueKey: 'reasonType',
      label: () => t('release_reason'),
      component: ReleaseReasonTypePicker,
      dropdown: true,
    },
    releaseType: {
      section: 'secondary',
      when: () => props.moduleName === constants.RELEASE,
      valueKey: 'releaseTypeId',
      label: () => tc('release_type'),
      component: ReleaseTypePicker,
      dropdown: true,
    },
    affectedServices: {
      section: 'secondary',
      when: () => props.moduleName === constants.RELEASE,
      valueKey: 'affectedServices',
      label: () => t('business_service'),
      component: 'FlotoBusinessServicePicker',
      dropdown: true,
      flags: { multiple: true },
    },
    releaseEngineer: {
      section: 'secondary',
      when: () => props.moduleName === constants.RELEASE,
      valueKey: 'releaseEngineer',
      label: () => t('release_engineer'),
      component: 'FlotoTechnicianPicker',
      dropdown: true,
      flags: { technician: true },
    },
    releaseManager: {
      section: 'secondary',
      when: () => props.moduleName === constants.RELEASE,
      valueKey: 'releaseManager',
      label: () => t('release_manager'),
      component: 'FlotoTechnicianPicker',
      dropdown: true,
      flags: { technician: true },
    },
    qaManager: {
      section: 'secondary',
      when: () => props.moduleName === constants.RELEASE,
      valueKey: 'qaManager',
      label: () => t('qa_manager'),
      component: 'FlotoTechnicianPicker',
      dropdown: true,
      flags: { technician: true },
    },
    releaseReviewer: {
      section: 'secondary',
      when: () => props.moduleName === constants.RELEASE,
      valueKey: 'releaseReviewer',
      label: () => t('release_reviewer'),
      component: 'FlotoTechnicianPicker',
      dropdown: true,
      flags: { technician: true },
    },
    // Always last in the Ticket Fields list, regardless of module.
    ccEmailSet: {
      section: 'secondary',
      valueKey: 'ccEmailSet',
      label: () => tc('cc_email', 2),
      component: 'FlotoTagsPicker',
      props: () => ({
        modelValue: props.modelValue?.ccEmailSet,
        type: 'email',
        disabled: props.disabled || fieldRules('ccEmailSet').disable,
        required: props.isRequiredFn('ccEmailSet'),
        confirmBeforeRemove: true,
        showEmpty: true,
        variant: 'neutral-lighter',
        'onUpdate:modelValue': (val) => handleFieldChange({ ccEmailSet: val }),
      }),
    },

    // ── System / audit fields — read-only, gated by systemFieldGateOk. ──
    currentSla: {
      type: 'system',
      label: () => t('current_sla'),
      component: SlaName,
      props: () => ({ slaId: props.resource.violatedSlaId, moduleName: props.moduleName }),
    },
    transitionModel: {
      type: 'system',
      label: () => t('transition_model'),
      component: 'FlotoTransitionModelPicker',
      props: () => ({
        modelValue: props.resource.transitionModelId,
        moduleName: props.resource.serviceCatalogId ? constants.SERVICE_CATALOG : props.moduleName,
        serviceCatalogId: props.resource.serviceCatalogId,
        disabled: true,
        textOnly: true,
        placeholder: '---',
      }),
    },
    resolutionEscalation: {
      type: 'system',
      label: () => t('resolution_escalation_level'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.escalationLevel || '---' }),
    },
    responseEscalation: {
      type: 'system',
      label: () => t('response_escalation_level'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.escalationResponseLevel || '---' }),
    },
    firstResponseDueBy: {
      type: 'system',
      label: () => tc('first_response_due_by'),
      component: ReadonlyFieldValue,
      props: () => {
        const r = props.resource
        return { text: datetime(r.responseDue >= 0 ? r.responseDue : r.oldResponseDue) }
      },
    },
    firstResponseDate: {
      type: 'system',
      label: () => tc('first_response_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: !props.resource.firstResponseTime
          ? '---'
          : datetime(props.resource.firstResponseTime),
      }),
    },
    incomingMailbox: {
      type: 'system',
      label: () => t('incoming_mail_box'),
      component: 'FlotoTagsPicker',
      props: () => ({
        modelValue: [props.resource.incomingMailbox],
        type: 'email',
        disabled: true,
      }),
    },
    template: {
      type: 'system',
      label: () => tc('template'),
      component: 'FlotoTemplatePicker',
      props: () => ({
        modelValue: props.resource.templateId,
        moduleName: props.moduleName,
        disabled: true,
        textOnly: true,
        placeholder: '---',
      }),
    },
    requestType: {
      type: 'system',
      label: () => tc('request_type'),
      component: ReadonlyFieldValue,
      props: () => ({ text: tc(props.resource.requestType) }),
    },
    requestAge: {
      type: 'system',
      label: () => t('module_age', { module: tc(props.moduleName) }),
      component: 'FlotoDueDatePicker',
      props: () => ({
        modelValue: props.resource.ticketAge,
        disabled: true,
        moduleName: props.moduleName,
        statusId: props.resource.statusId,
        isShowAge: true,
      }),
    },
    createdDate: {
      type: 'system',
      label: () => tc('created_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: datetime(props.resource.createdAt) }),
    },
    lastUpdatedDate: {
      type: 'system',
      label: () => t('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: datetime(props.resource.updatedAt),
        subText: timeago(props.resource.updatedAt),
      }),
    },
    lastResolvedTime: {
      type: 'system',
      label: () => t('last_resolved_time'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: datetime(props.resource.resolvedAt),
        subText: timeago(props.resource.resolvedAt),
      }),
    },
    lastApprovedDate: {
      type: 'system',
      label: () => t('last_approved_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: !props.resource.approvedAt ? '---' : datetime(props.resource.approvedAt),
      }),
    },
    lastSignedDate: {
      type: 'system',
      label: () => t('last_signed_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: !props.resource.lastDigitalSignatureApprovedDate
          ? '---'
          : datetime(props.resource.lastDigitalSignatureApprovedDate),
      }),
    },
    lastClosedTime: {
      type: 'system',
      label: () => t('last_closed_time'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: datetime(props.resource.closedAt),
        subText: timeago(props.resource.closedAt),
      }),
    },
    resolutionTime: {
      type: 'system',
      label: () => t('slaModule.resolution_time'),
      component: ReadonlyFieldValue,
      props: () => ({
        text:
          props.resource.resolutionTime === 0
            ? `0 ${tc('seconds')}`
            : duration(props.resource.resolutionTime),
      }),
    },
    closedTimeDuration: {
      type: 'system',
      label: () => t('closed_time_duration'),
      component: ReadonlyFieldValue,
      props: () => ({ text: closedTimeDurationText.value }),
    },
    messengerConfig: {
      type: 'system',
      label: () => t('facebook_messenger_account'),
      component: MessengerAppConfigPicker,
      props: () => ({
        modelValue: props.resource.messengerConfigId,
        asInput: true,
        disabled: true,
        placeholder: '---',
      }),
    },
    createdBy: {
      type: 'system',
      label: () => tc('created_by'),
      component: 'FlotoUserDrawer',
      props: () => ({ userId: props.resource.createdBy, showAvatar: true }),
    },
    lastUpdatedBy: {
      type: 'system',
      label: () => tc('last_updated_by'),
      component: 'FlotoUserDrawer',
      props: () => ({ user: props.resource.lastUpdatedByData, showAvatar: true }),
    },
  }

  function fieldLabel(key) {
    return FIELD_DEFS[key]?.label()
  }
  function fieldComponent(key) {
    return FIELD_DEFS[key]?.component
  }
  function fieldProps(key) {
    const def = FIELD_DEFS[key]
    if (!def) return {}
    return def.dropdown ? dropdownProps(key, def) : def.props()
  }

  // Label asterisk, as the legacy sidebar's field-lable-required.
  // Status, priority, urgency and impact are never flagged required by the form
  // definition, so isRequiredFn marks them only when a form rule mandates them.
  function isFieldRequired(key) {
    const valueKey = FIELD_DEFS[key]?.valueKey
    if (!valueKey) return false
    return props.isRequiredFn(valueKey)
  }

  const fieldValueKeyMap = Object.fromEntries(
    Object.entries(FIELD_DEFS)
      .filter(([, def]) => def.valueKey)
      .map(([key, def]) => [key, def.valueKey])
  )

  const SYSTEM_FIELD_ORDER = Object.keys(FIELD_DEFS).filter(
    (key) => FIELD_DEFS[key].type === 'system'
  )

  // Mirrors sidebar.vue's own v-if gates verbatim, minus every `!isPortalLogin`
  // branch — sidebar-v2 is the technician/agent detail view only, never the
  // portal-login one, so those branches always evaluated true here anyway.
  function systemFieldGateOk(key) {
    const r = props.resource
    const m = props.moduleName
    switch (key) {
      case 'transitionModel':
        return !!r.transitionModelId && !props.hiddenFields.includes('transitionModelId')
      case 'template':
        return !!r.templateId && !props.hiddenFields.includes('templateId')
      case 'responseEscalation':
      case 'firstResponseDueBy':
      case 'firstResponseDate':
        return m === constants.REQUEST
      case 'incomingMailbox':
        return m === constants.REQUEST && !!r.incomingMailbox
      case 'messengerConfig':
        return m === constants.REQUEST && !!r.messengerConfigId
      case 'requestType':
        return m === constants.REQUEST && !!r.requestType
      case 'requestAge':
        return [constants.REQUEST, constants.PROBLEM, constants.CHANGE].includes(m) && !!r.ticketAge
      case 'lastResolvedTime':
        return r.resolvedAt > 0
      case 'lastSignedDate':
        return [constants.REQUEST, constants.CHANGE].includes(m)
      case 'lastClosedTime':
        return r.closedAt > 0
      case 'resolutionTime':
        return (
          [constants.REQUEST, constants.PROBLEM].includes(m) &&
          (props.isTicketClosed || props.isTicketResolve)
        )
      case 'closedTimeDuration':
        return [constants.REQUEST, constants.PROBLEM].includes(m) && props.isTicketClosed
      default:
        return true
    }
  }

  const systemFieldKeys = computed(() => SYSTEM_FIELD_ORDER.filter(systemFieldGateOk))

  // Kept as named aliases — system fields go through the same FIELD_DEFS
  // table as business fields, so these simply forward.
  const systemFieldLabel = fieldLabel
  const systemFieldComponent = fieldComponent
  const systemFieldProps = fieldProps
  const resolveLabel = fieldLabel
  const resolveComponent = fieldComponent
  const resolveProps = fieldProps

  // Portal allow-list gate — business fields only (system read-only fields are
  // metadata and aren't scoped by the requester field-access list).
  function isFieldAllowed(key) {
    if (!props.allowedFields) return true
    return props.allowedFields.includes(fieldValueKeyMap[key])
  }

  const BUSINESS_FIELD_ORDER = Object.keys(FIELD_DEFS).filter((key) => FIELD_DEFS[key].section)

  // One pass over FIELD_DEFS drives both sections — `section` picks primary
  // vs. secondary, `when` (module/MSP gating) and the allow-list/hidden-field
  // checks are the only filters, instead of two independently maintained key
  // lists that both need `isFieldAllowed`/`when` reapplied by hand.
  function sectionKeys(section) {
    return BUSINESS_FIELD_ORDER.filter((key) => {
      const def = FIELD_DEFS[key]
      if (def.section !== section) return false
      if (def.when && !def.when()) return false
      if (props.hiddenFields.includes(def.valueKey)) return false
      return isFieldAllowed(key)
    })
  }

  const PRIMARY_FIELD_KEYS = computed(() => sectionKeys('primary'))
  const SECONDARY_FIELD_KEYS = computed(() => sectionKeys('secondary'))
  const visiblePrimaryKeys = PRIMARY_FIELD_KEYS
  const ticketFieldKeys = computed(() => [
    ...PRIMARY_FIELD_KEYS.value,
    ...SECONDARY_FIELD_KEYS.value,
  ])

  function isVisible(fieldKey) {
    if (searchQuery.value) {
      if (!fieldLabel(fieldKey).toLowerCase().includes(searchQuery.value.toLowerCase())) {
        return false
      }
    }
    // isRequiredFn is keyed by paramName (`technicianId`), not by the FIELD_DEFS
    // key (`assignee`) — passing the latter never matched anything. currentStage
    // has no stored value of its own; its resolved label stands in.
    return matchesFieldFilter(fieldFilter.value, {
      value:
        fieldKey === 'currentStage'
          ? currentStageLabel.value
          : props.modelValue?.[fieldValueKeyMap[fieldKey]],
      required: props.isRequiredFn(fieldValueKeyMap[fieldKey] || fieldKey),
    })
  }

  function isFieldVisible(key) {
    if (SYSTEM_FIELD_ORDER.includes(key)) {
      if (!systemFieldKeys.value.includes(key)) return false
      if (
        searchQuery.value &&
        !fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())
      ) {
        return false
      }
      // Audit fields are never required, so the "required" filter empties the card.
      return matchesFieldFilter(fieldFilter.value, {
        value: props.modelValue?.[fieldValueKeyMap[key]],
        required: false,
      })
    }
    return isVisible(key)
  }

  const pinnedTicketFieldKeys = computed(() =>
    [...ticketFieldKeys.value, ...systemFieldKeys.value].filter(
      (key) => isPinned(key) && isFieldVisible(key)
    )
  )
  const unpinnedPrimaryKeys = computed(() =>
    visiblePrimaryKeys.value.filter((key) => !isPinned(key))
  )
  const unpinnedSecondaryKeys = computed(() =>
    SECONDARY_FIELD_KEYS.value.filter((key) => !isPinned(key))
  )
  const unpinnedSystemKeys = computed(() => systemFieldKeys.value.filter((key) => !isPinned(key)))

  return {
    isFieldRequired,
    currentStageLabel,
    PRIMARY_FIELD_KEYS,
    SECONDARY_FIELD_KEYS,
    fieldValueKeyMap,
    isFieldAllowed,
    ticketFieldKeys,
    systemFieldKeys,
    pinnedTicketFieldKeys,
    unpinnedPrimaryKeys,
    unpinnedSecondaryKeys,
    unpinnedSystemKeys,
    resolveLabel,
    resolveComponent,
    resolveProps,
    fieldLabel,
    fieldComponent,
    fieldProps,
    systemFieldLabel,
    systemFieldComponent,
    systemFieldProps,
    isFieldVisible,
    isVisible,
    handleFieldChange,
  }
}
