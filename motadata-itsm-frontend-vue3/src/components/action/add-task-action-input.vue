<template>
  <div class="flex flex-col">
    <MRow>
      <MCol :size="12">
        <FlotoFormItem
          :id="`subject-${guid}`"
          v-model="subject"
          :placeholder="t('subject')"
          :label="t('subject')"
          :vid="`${guid}-subject`"
          rules="required|subject"
        />
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="technician-group-picker"
          :label="tc('technician_group')"
          :vid="`${guid}-groupId`"
          :placeholder="tc('technician_group')"
        >
          <div class="flex flex-1">
            <FlotoDropdownPicker
              v-model="groupSetActionType"
              :style="{ flex: '1 1 30%' }"
              as-input
              :allow-clear="false"
              :placeholder="tc('select')"
              :options="fieldActionTypeMap.groupId"
            />
            <FlotoDropdownPicker
              v-if="groupSetActionType === 'from'"
              v-model="groupId"
              :style="{ flex: '1 1 70%' }"
              as-input
              searchable
              :options="fieldDetailsMap.groupId"
            />
            <FlotoTechnicianGroupPicker
              v-else
              v-model="groupId"
              :style="{ flex: '1 1 70%' }"
              as-input
            />
          </div>
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="task-type-picker"
          :label="tc('task_type', 2)"
          :vid="`${guid}-taskTypeId`"
        >
          <FlotoTaskTypePicker v-model="taskTypeId" as-input />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="assigned-to-picker"
          :label="tc('assignee', 2)"
          :vid="`${guid}-technicianId`"
        >
          <div class="flex flex-1">
            <FlotoDropdownPicker
              v-model="technicianSetActionType"
              :style="{ flex: '1 1 30%' }"
              as-input
              :allow-clear="false"
              :placeholder="tc('select')"
              :options="fieldActionTypeMap.technicianId"
            />
            <FlotoDropdownPicker
              v-if="technicianSetActionType === 'from'"
              v-model="technicianId"
              :style="{ flex: '1 1 70%' }"
              as-input
              searchable
              :options="fieldDetailsMap.technicianId"
            />
            <FlotoTechnicianPicker
              v-else
              :key="groupSetActionType"
              v-model="technicianId"
              :style="{ flex: '1 1 70%' }"
              :group-id="groupSetActionType === 'to' ? groupId : undefined"
              change-technician-on-group-change
              as-input
              mandatory-selection
            />
          </div>
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem id="start-date-picker" :vid="`${guid}-startTime`" :label="t('start_date')">
          <FlotoDatePicker v-model="startTime" :max-date="endTime" />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem id="end-date-picker" :vid="`${guid}-endTime`" :label="t('end_date')">
          <FlotoDatePicker v-model="endTime" :min-date="startTime" />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="status-picker"
          v-model="statusId"
          :label="tc('status', 2)"
          rules="required"
          :vid="`${guid}-statusId`"
        >
          <FlotoStatusPicker
            v-model="statusId"
            mandatory
            :allow-clear="false"
            as-input
            :module-name="constants.TASK"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="priority-picker"
          v-model="priorityId"
          :label="tc('priority')"
          rules="required"
          :vid="`${guid}-priorityId`"
        >
          <FlotoPriorityPicker v-model="priorityId" :allow-clear="false" as-input />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="estimated-time-picker"
          v-model="estimatedTime"
          :vid="`${guid}-estimatedTime`"
          :label="t('estimated_time')"
          :rules="estimatedTimeValidations"
        >
          <FlotoEstimatedTimePicker
            v-model="estimatedTime"
            :allowed-units="['hours', 'minutes']"
            v-model:time-unit="estimatedTimeUnit"
            as-input
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="notify-before-picker"
          v-model="notifyBeforeHours"
          :label="t('notify_before')"
          :rules="notifyBeforeHoursValidations"
          :validation-label="tc('notify_before_unit', { unit: tc(notifyBeforeHoursTimeUnit, 2) })"
          :vid="`${guid}-notifyBeforeHours`"
        >
          <FlotoEstimatedTimePicker
            v-model="notifyBeforeHours"
            :allowed-units="['hours', 'minutes', 'days']"
            v-model:time-unit="notifyBeforeHoursTimeUnit"
            as-input
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow v-if="moduleName === constants.SERVICE_CATALOG">
      <MCol :size="6">
        <FlotoFormItem :vid="`${guid}-stage`" :rows="3" :label="tc('task_stage')">
          <FlotoDropdownPicker
            v-model="taskDependencyStage"
            searchable
            as-input
            :options="taskDependencyStageOptions"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="12">
        <FlotoFormItem
          type="textarea"
          :vid="`${guid}-taskDescription`"
          :rows="3"
          :label="t('task_description')"
        >
          <FlotoRichEditor
            id="task-description-input"
            v-model="taskDescription"
            :placeholder="t('task_description')"
            :affix-toolbar="false"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem id="file-attachments-link" :vid="`${guid}-fileAttachements`">
          <FlotoAttachment v-model="fileAttachements" />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <div class="-mx-2">
      <FormConsumer
        v-if="customFields.length"
        v-model="fieldValueDetails"
        :form-fields="customFields"
        :avoid-default-value="true"
        :with-submit="false"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, watch } from 'vue'
import Range from 'lodash/range'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import FormConsumer from '@/components/form-consumer.vue'
import { useFormComputed } from '@/state/form/helpers'
import { generateId } from '@/utils/id'
import { getValidationRulesForEstimatedTime } from '@/components/task/utils.js'

defineOptions({ name: 'AddTaskActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  fieldActionTypeMap: {
    type: Object,
    default() {
      return {}
    },
  },
  fieldDetailsMap: {
    type: Object,
    default() {
      return {}
    },
  },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()

const formComputed = useFormComputed()

const customFields = computed(() => {
  return formComputed.taskFields()
})

const taskDependencyStageOptions = computed(() => {
  const stages = []
  Range(1, 16).forEach((r) => {
    stages.push({ text: t('stage_number', { number: r }), key: r })
  })
  return stages
})

const estimatedTimeUnit = computed({
  get() {
    return (props.modelValue || {}).estimatedTimeUnit || 'hours'
  },
  set(estimatedTimeUnit) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      estimatedTimeUnit,
    })
  },
})

const notifyBeforeHoursTimeUnit = computed({
  get() {
    return (props.modelValue || {}).notifyBeforeHoursTimeUnit || 'hours'
  },
  set(notifyBeforeHoursTimeUnit) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      notifyBeforeHoursTimeUnit,
    })
  },
})

const notifyBeforeHoursValidations = computed(() => {
  const validations = {
    ...getValidationRulesForEstimatedTime(notifyBeforeHoursTimeUnit.value),
  }
  return validations
})

const estimatedTimeValidations = computed(() => {
  const validations = {
    ...getValidationRulesForEstimatedTime(estimatedTimeUnit.value),
  }
  return validations
})

const subject = computed({
  get() {
    return (props.modelValue || {}).subject
  },
  set(subject) {
    emit('update:modelValue', { ...(props.modelValue || {}), subject })
  },
})

const technicianId = computed({
  get() {
    return (props.modelValue || {}).technicianId
  },
  set(technicianId) {
    emit('update:modelValue', { ...(props.modelValue || {}), technicianId })
  },
})

const taskTypeId = computed({
  get() {
    return (props.modelValue || {}).taskTypeId
  },
  set(taskTypeId) {
    emit('update:modelValue', { ...(props.modelValue || {}), taskTypeId })
  },
})

const groupId = computed({
  get() {
    return (props.modelValue || {}).groupId
  },
  set(groupId) {
    emit('update:modelValue', { ...(props.modelValue || {}), groupId })
  },
})

const startTime = computed({
  get() {
    return (props.modelValue || {}).startTime
  },
  set(startTime) {
    emit('update:modelValue', { ...(props.modelValue || {}), startTime })
  },
})

const endTime = computed({
  get() {
    return (props.modelValue || {}).endTime
  },
  set(endTime) {
    emit('update:modelValue', { ...(props.modelValue || {}), endTime })
  },
})

const statusId = computed({
  get() {
    return (props.modelValue || {}).statusId
  },
  set(statusId) {
    emit('update:modelValue', { ...(props.modelValue || {}), statusId })
  },
})

const priorityId = computed({
  get() {
    return (props.modelValue || {}).priorityId
  },
  set(priorityId) {
    emit('update:modelValue', { ...(props.modelValue || {}), priorityId })
  },
})

const estimatedTime = computed({
  get() {
    return (props.modelValue || {}).estimatedTime
  },
  set(estimatedTime) {
    emit('update:modelValue', { ...(props.modelValue || {}), estimatedTime })
  },
})

const notifyBeforeHours = computed({
  get() {
    return (props.modelValue || {}).notifyBeforeHours
  },
  set(notifyBeforeHours) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      notifyBeforeHours,
    })
  },
})

const taskDependencyStage = computed({
  get() {
    return (props.modelValue || {}).taskDependencyStage
  },
  set(taskDependencyStage) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      taskDependencyStage,
    })
  },
})

const taskDescription = computed({
  get() {
    return (props.modelValue || {}).taskDescription
  },
  set(taskDescription) {
    emit('update:modelValue', { ...(props.modelValue || {}), taskDescription })
  },
})

const fileAttachements = computed({
  get() {
    return (props.modelValue || {}).fileAttachements
  },
  set(fileAttachements) {
    emit('update:modelValue', { ...(props.modelValue || {}), fileAttachements })
  },
})

const fieldValueDetails = computed({
  get() {
    return (props.modelValue || {}).fieldValueDetails
  },
  set(fieldValueDetails) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      fieldValueDetails,
    })
  },
})

const groupSetActionType = computed({
  get() {
    return (
      (props.modelValue || {}).groupSetActionType ||
      ((props.fieldActionTypeMap.groupId || [])[0] || {}).key
    )
  },
  set(groupSetActionType) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      groupSetActionType,
    })
  },
})

const technicianSetActionType = computed({
  get() {
    return (
      (props.modelValue || {}).technicianSetActionType ||
      ((props.fieldActionTypeMap.technicianId || [])[0] || {}).key
    )
  },
  set(technicianSetActionType) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      technicianSetActionType,
    })
  },
})

watch(groupSetActionType, (newValue, prevValue) => {
  if (newValue !== prevValue) {
    groupId.value = undefined
  }
})

watch(technicianSetActionType, (newValue, prevValue) => {
  if (newValue !== prevValue) {
    technicianId.value = undefined
  }
})
</script>
