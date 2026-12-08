import { computed, h } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { matchesFieldFilter } from '@/composables/useFieldFilter'
import { useLicenseComputed } from '@/state/license/helpers'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import projectStatus from '@/modules/project/helpers/status'
import { ProjectSourceOptions } from '@/components/data-picker/project-source-options'
import ProjectRiskTypePicker from '@/components/data-picker/project-risk-type-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import ProgressViewer from '@/components/numeric-slider/progress-viewver.vue'

// Project Type's picker carries a "None" (0) row the server reads as unset —
// the legacy primary row shipped the same extra option.
const NONE_PROJECT_TYPE_OPTION = (label) => [
  { key: 0, id: 0, value: 0, label, text: label, archived: false },
]

// Key Information shows `key` fields and folds `more` behind "View more"; `system`
// is the bookkeeping card. Order follows the legacy primary row, then sidebar.vue.
const FIELD_SECTIONS = {
  key: [
    'status',
    'priorityId',
    'projectTypeId',
    'technicianId',
    'milestones',
    'tasks',
    'completion',
    'endDate',
    'tags',
  ],
  more: [
    'riskTypeId',
    'locationId',
    'vendorId',
    'projectSource',
    'startDate',
    'planningStartDate',
    'implementationStartDate',
  ],
  system: ['closedTime', 'updatedTime', 'createdAt', 'createdBy', 'lastUpdatedBy'],
}

// Same FIELD_DEFS shape as usePurchaseFields.js. `availableFields`/`disabledFields`
// carry the form's field visibility and the portal's requester-access gating, exactly
// as the legacy primary-row/sidebar read them.
export function useProjectFields(
  props,
  { emit, searchQuery, fieldFilter, isPinned, isRequiredFn, availableFields, disabledFields }
) {
  const { t, tc } = useI18n()
  const { hasProjectRequesterLicense } = useLicenseComputed()

  const STATUS = Object.fromEntries(projectStatus().map((s) => [s.key, s]))
  const SOURCE_LABEL = Object.fromEntries(ProjectSourceOptions().map((o) => [o.key, o.text]))

  const isAvailable = (key) => (availableFields?.value || []).indexOf(key) >= 0
  const isFieldDisabled = (key) => props.disabled || (disabledFields?.value || []).indexOf(key) >= 0

  const status = computed(() => STATUS[props.resource.projectStatus] || {})

  const dateText = (ts, withTime = true) => (ts ? datetime(ts, undefined, withTime) : '---')

  function handleFieldChange(patch) {
    emit('update:modelValue', patch)
  }

  // Borderless picker, as ticket's and asset's v2 sidebars draw their editable
  // values (`asInput: false` — the input mode needs a #trigger slot VendorPicker
  // cannot receive through componentProps).
  function pickerProps(valueKey, extra = {}) {
    return {
      modelValue: props.resource[valueKey],
      asInput: false,
      inputClasses: 'material-input-no-border',
      getPopupContainer,
      disabled: isFieldDisabled(valueKey),
      placeholder: isFieldDisabled(valueKey) ? '---' : undefined,
      'onUpdate:modelValue': (val) => handleFieldChange({ [valueKey]: val }),
      ...extra,
    }
  }

  const FIELD_DEFS = {
    // Status only moves through the header's Start Planning / Start
    // Implementation / Close actions — the legacy picker was always disabled.
    status: {
      label: () => tc('status'),
      component: ReadonlyDotValue,
      props: () => ({ text: status.value.text || '---', color: status.value.color }),
    },
    priorityId: {
      when: () => isAvailable('priorityId'),
      label: () => tc('priority'),
      component: 'FlotoPriorityPicker',
      props: () => ({
        modelValue: props.resource.priorityId,
        disabled: isFieldDisabled('priorityId'),
        placeholder: '---',
        'onUpdate:modelValue': (val) => handleFieldChange({ priorityId: val }),
      }),
    },
    projectTypeId: {
      when: () => isAvailable('projectTypeId'),
      label: () => tc('project_type'),
      component: 'FlotoProjectTypePicker',
      props: () =>
        pickerProps('projectTypeId', {
          // The dropdown reads this one off $attrs, so it has to be kebab-case.
          'additional-options': NONE_PROJECT_TYPE_OPTION(tc('none')),
        }),
    },
    technicianId: {
      when: () => isAvailable('technicianId'),
      label: () => tc('project_owner'),
      // A requester-licensed install lets requesters own projects, so the
      // picker swaps to the requester list — as the legacy primary row did.
      get component() {
        return hasProjectRequesterLicense.value ? 'FlotoRequesterPicker' : 'FlotoTechnicianPicker'
      },
      props: () =>
        pickerProps('technicianId', {
          keepUnassigned: true,
          groupId: props.resource.groupId,
          showLoadIndicator: true,
        }),
    },
    milestones: {
      label: () => tc('milestone', 2),
      component: ReadonlyFieldValue,
      props: () => ({ text: String(props.resource.completedMilestone || 0) }),
    },
    tasks: {
      label: () => tc('task', 2),
      component: ReadonlyFieldValue,
      props: () => ({ text: String(props.resource.completedTask || 0) }),
    },
    // The prototype's 96×4 bar, then the percentage. A string width: Ant 4.2.6 drops a
    // numeric one, and reserves 2em + 8px inside it for the label (show-info).
    completion: {
      label: () => tc('completion', 2),
      component: ProgressViewer,
      props: () => ({
        modelValue: props.resource.completedProject || 0,
        type: 'line',
        size: ['calc(96px + 2em + 8px)', 4],
        strokeColor: 'var(--primary)',
        trailColor: 'var(--detail-tag-neutral-bg)',
        format: (percent) =>
          h('span', { class: 'text-body font-500 tabular-nums text-detail' }, `${percent}%`),
        class: '!m-0',
      }),
    },
    // The legacy sidebar ran the SLA counter against the end date; the v2 row
    // keeps the same "due in …" reading via the timeago sub-text.
    endDate: {
      when: () => isAvailable('endDate'),
      label: () => t('project_end_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: dateText(props.resource.endDate),
        subText: props.resource.endDate ? timeago(props.resource.endDate) : undefined,
      }),
    },
    tags: {
      when: () => isAvailable('tags'),
      label: () => t('tags'),
      component: 'FlotoTagsPicker',
      props: () => ({
        modelValue: props.resource.tags,
        confirmBeforeRemove: true,
        variant: 'neutral-lighter',
        // Read-only with nothing set renders '---', like the other value rows.
        showEmpty: true,
        disabled: isFieldDisabled('tags'),
        linkAddButton: true,
        // Tags wrap in the narrow sidebar column and the picker only spaces them
        // horizontally, so wrapped rows touch without this.
        useYMargin: true,
        'onUpdate:modelValue': (val) => handleFieldChange({ tags: val }),
      }),
    },
    riskTypeId: {
      when: () => isAvailable('riskTypeId'),
      label: () => tc('project_risk'),
      component: ProjectRiskTypePicker,
      props: () => pickerProps('riskTypeId'),
    },
    locationId: {
      when: () => isAvailable('locationId'),
      label: () => tc('location'),
      component: 'FlotoLocationPicker',
      props: () => pickerProps('locationId', { fullPath: true }),
    },
    vendorId: {
      when: () => isAvailable('vendorId'),
      label: () => tc('vendor'),
      component: VendorPicker,
      props: () => pickerProps('vendorId'),
    },
    projectSource: {
      label: () => tc('source'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: SOURCE_LABEL[props.resource.projectSource] || props.resource.projectSource || '---',
      }),
    },
    startDate: {
      when: () => isAvailable('startDate'),
      label: () => t('project_start_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: dateText(props.resource.startDate) }),
    },
    planningStartDate: {
      label: () => t('planning_start_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: dateText(props.resource.planningStartDate) }),
    },
    implementationStartDate: {
      label: () => t('implementation_start_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: dateText(props.resource.implementationStartDate) }),
    },
    closedTime: {
      when: () => props.resource.closedTime > 0,
      label: () => tc('closed_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: dateText(props.resource.closedTime) }),
    },
    updatedTime: {
      when: () => props.resource.updatedTime > 0,
      label: () => tc('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: dateText(props.resource.updatedTime),
        subText: props.resource.updatedTime ? timeago(props.resource.updatedTime) : undefined,
      }),
    },
    createdAt: {
      label: () => tc('created_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: dateText(props.resource.createdAt),
        subText: props.resource.createdAt ? timeago(props.resource.createdAt) : undefined,
      }),
    },
    createdBy: {
      label: () => tc('created_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        userId: props.resource.createdBy,
        showAvatar: true,
        size: 16,
        // Requesters on the portal must not open a technician's profile drawer.
        disabled: props.isPortal,
      }),
    },
    lastUpdatedBy: {
      label: () => tc('last_updated_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        user: props.resource.lastUpdatedByData,
        showAvatar: true,
        size: 16,
        disabled: props.isPortal,
      }),
    },
  }

  const FIELD_ORDER = Object.keys(FIELD_DEFS)

  function fieldLabel(key) {
    return FIELD_DEFS[key]?.label()
  }
  function fieldComponent(key) {
    return FIELD_DEFS[key]?.component
  }
  function fieldProps(key) {
    return FIELD_DEFS[key]?.props() ?? {}
  }

  // Read-only counters/dates render '---' or 0 when unset, so "filled" has to
  // look at the record, not the rendered text.
  const FIELD_VALUE_KEY = {
    status: 'projectStatus',
    milestones: 'completedMilestone',
    tasks: 'completedTask',
    completion: 'completedProject',
    lastUpdatedBy: 'lastUpdatedByData',
  }
  function isVisible(key) {
    if (searchQuery.value) {
      if (!fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())) return false
    }
    return matchesFieldFilter(fieldFilter?.value || 'all', {
      value: props.resource?.[FIELD_VALUE_KEY[key] || key],
      required: isRequiredFn?.(FIELD_VALUE_KEY[key] || key),
    })
  }

  const isDefined = (key) => {
    const def = FIELD_DEFS[key]
    return def && (!def.when || def.when())
  }

  const visibleFieldKeys = computed(() =>
    FIELD_ORDER.filter((key) => isDefined(key) && isVisible(key))
  )
  const pinnedFieldKeys = computed(() => visibleFieldKeys.value.filter((key) => isPinned(key)))
  const unpinnedFieldKeys = computed(() => visibleFieldKeys.value.filter((key) => !isPinned(key)))

  const unpinnedFieldKeysBySection = computed(() =>
    Object.fromEntries(
      Object.entries(FIELD_SECTIONS).map(([section, keys]) => [
        section,
        keys.filter((key) => isDefined(key) && isVisible(key) && !isPinned(key)),
      ])
    )
  )

  return {
    pinnedFieldKeys,
    unpinnedFieldKeys,
    unpinnedFieldKeysBySection,
    fieldLabel,
    fieldComponent,
    fieldProps,
  }
}
