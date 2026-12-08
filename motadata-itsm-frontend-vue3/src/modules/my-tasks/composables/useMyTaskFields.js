import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useTaskComputed } from '@/state/task/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import Constants from '@/constants'
import datetime from '@/filters/datetime'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'

// Key Information fields, in usePatchFields' FIELD_DEFS shape. Most stay live
// pickers — the old task detail edited them in place.
export function useMyTaskFields(props, { emit, searchQuery }) {
  const { t, tc } = useI18n()
  const { taskTypeOptions } = useTaskComputed()
  const { hasProjectRequesterLicense } = useLicenseComputed()
  const { canAssignTask, canUpdateTask, canUpdateTaskPriority, canUpdateTaskStatus } =
    useTaskPermissions()

  const isProjectMilestoneTask = computed(() => {
    const milestone = (taskTypeOptions.value || []).find(
      (type) => (type.systemName || '').toLowerCase() === 'milestone'
    )
    return (
      props.resource.moduleName === Constants.PROJECT &&
      props.resource.taskTypeId === (milestone || {}).id
    )
  })

  const isProjectWithRequesterLicense = computed(
    () => props.resource.moduleName === Constants.PROJECT && hasProjectRequesterLicense.value
  )

  function handleFieldChange(patch) {
    emit('update:modelValue', patch)
  }

  function allowed(field) {
    return (props.allowedSystemFields || []).indexOf(field) >= 0
  }
  function ruleDisabled(field) {
    return !!props.singleFieldRulesStateFn(field).disable
  }

  const FIELD_DEFS = {
    statusId: {
      when: () => allowed('statusId'),
      label: () => t('status'),
      component: 'FlotoStatusPicker',
      props: () => ({
        moduleName: 'task',
        disabled:
          props.disabled ||
          !canUpdateTaskStatus(props.resource.moduleName) ||
          ruleDisabled('statusId'),
        modelValue: props.resource.statusId,
        allowedStatus: isProjectMilestoneTask.value ? ['open', 'closed', 'cancelled'] : [],
        'onUpdate:modelValue': (val) => handleFieldChange({ statusId: val }),
      }),
    },
    priorityId: {
      when: () => allowed('priorityId'),
      label: () => t('priority'),
      component: 'FlotoPriorityPicker',
      props: () => ({
        disabled:
          props.disabled ||
          !canUpdateTaskPriority(props.resource.moduleName) ||
          ruleDisabled('priorityId'),
        modelValue: props.resource.priorityId,
        'onUpdate:modelValue': (val) => handleFieldChange({ priorityId: val }),
      }),
    },
    taskTypeId: {
      when: () => allowed('taskTypeId'),
      label: () => tc('task_type'),
      component: 'FlotoTaskTypePicker',
      props: () => ({
        disabled:
          props.disabled ||
          isProjectMilestoneTask.value ||
          !canUpdateTask(props.resource.moduleName) ||
          ruleDisabled('taskTypeId'),
        modelValue: props.resource.taskTypeId,
        'onUpdate:modelValue': (val) => handleFieldChange({ taskTypeId: val }),
      }),
    },
    groupId: {
      when: () => allowed('groupId'),
      label: () => t('user_group'),
      component: () =>
        isProjectWithRequesterLicense.value ? 'FlotoUserGroupPicker' : 'FlotoTechnicianGroupPicker',
      props: () => ({
        inputClasses: 'material-input-no-border',
        disabled:
          props.disabled ||
          isProjectMilestoneTask.value ||
          !canUpdateTask(props.resource.moduleName) ||
          ruleDisabled('groupId'),
        modelValue: props.resource.groupId,
        'onUpdate:modelValue': (val) => handleFieldChange({ groupId: val }),
      }),
    },
    technicianId: {
      when: () => allowed('technicianId'),
      label: () => tc('assignee'),
      component: () =>
        isProjectWithRequesterLicense.value ? 'FlotoRequesterPicker' : 'FlotoTechnicianPicker',
      props: () => ({
        disabled:
          props.disabled ||
          !canAssignTask(props.resource.moduleName) ||
          ruleDisabled('technicianId'),
        modelValue: props.resource.technicianId,
        keepUnassigned: true,
        groupId: props.resource.groupId,
        changeTechnicianOnGroupChange: true,
        'onUpdate:modelValue': (val) => handleFieldChange({ technicianId: val }),
      }),
    },
    // Project tasks only, read-only as in the old detail.
    completion: {
      when: () => props.resource.moduleName === Constants.PROJECT && allowed('completion'),
      label: () => tc('completion', 2),
      component: ReadonlyFieldValue,
      props: () => ({ text: `${props.resource.completion || 0} %` }),
    },
    duration: {
      when: () => props.resource.moduleName === Constants.PROJECT && allowed('duration'),
      label: () => tc('duration', 2),
      component: ReadonlyFieldValue,
      props: () => ({
        text: tc('count_days', props.resource.duration, { count: props.resource.duration || 0 }),
      }),
    },
    estimatedTime: {
      when: () => props.resource.moduleName === Constants.PROJECT && allowed('estimatedTime'),
      label: () => t('estimated_time'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: `${props.resource.estimatedTime || 0} ${tc(props.resource.estimatedTimeUnit, 2)}`,
      }),
    },
    // Read-only: the old detail never had a picker for the range.
    startEndDate: {
      when: () => allowed('startTime') || allowed('endTime'),
      label: () => t('start_date_end_date'),
      component: ReadonlyFieldValue,
      props: () => {
        const range = props.resource.timeRange || {}
        if (!range.startTime && !range.endTime) return { text: '---' }
        const start = allowed('startTime') && range.startTime ? datetime(range.startTime) : ''
        const end = allowed('endTime') && range.endTime ? datetime(range.endTime) : ''
        return { text: [start, end].filter(Boolean).join(' - ') || '---' }
      },
    },
  }

  const FIELD_ORDER = Object.keys(FIELD_DEFS)

  function fieldLabel(key) {
    return FIELD_DEFS[key]?.label()
  }
  function fieldComponent(key) {
    const def = FIELD_DEFS[key]
    if (!def) return undefined
    return typeof def.component === 'function' ? def.component() : def.component
  }
  function fieldProps(key) {
    return FIELD_DEFS[key]?.props() ?? {}
  }

  function isVisible(key) {
    if (!searchQuery.value) return true
    return fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())
  }

  const visibleFieldKeys = computed(() =>
    FIELD_ORDER.filter((key) => {
      const def = FIELD_DEFS[key]
      if (def.when && !def.when()) return false
      return isVisible(key)
    })
  )

  return {
    fieldKeys: visibleFieldKeys,
    fieldLabel,
    fieldComponent,
    fieldProps,
  }
}
