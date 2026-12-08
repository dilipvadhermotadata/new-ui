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
          rules="required"
        />
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="12">
        <FlotoFormItem
          id="`taskDescription-${guid}`"
          :vid="`${guid}-taskDescription`"
          :label="t('task_description')"
        >
          <FlotoRichEditor
            v-model="taskDescription"
            :affix-toolbar="false"
            :placeholder="t('task_description')"
            :max-height="200"
            :affixed-toolbar="false"
          />
        </FlotoFormItem>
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
          <FlotoTechnicianGroupPicker v-model="groupId" as-input />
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
          :vid="`${guid}-estimatedTime`"
          :label="t('estimated_time')"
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
          id="notify-before-hours-picker"
          v-model="notifyBeforeHours"
          :label="t('notify_before')"
          :vid="`${guid}-notifyBeforeHours`"
          :rules="notifyBeforeHoursValidations"
        >
          <FlotoEstimatedTimePicker
            v-model="notifyBeforeHours"
            :allowed-units="['hours', 'minutes', 'days']"
            v-model:time-unit="notifyBeforeHoursTimeUnit"
            as-input
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="assigned-to-picker"
          v-model="technicianId"
          :rules="{
            required: !associateParentEntity ? true : false,
            nonzero: !associateParentEntity ? true : false,
          }"
          :label="tc('assignee')"
          :vid="`${guid}-technicianId`"
        >
          <FlotoTechnicianPicker
            v-model="technicianId"
            :group-id="groupId"
            change-technician-on-group-change
            as-input
            mandatory-selection
          />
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
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="associate-parent-entity-checkbox"
          :vid="`${guid}-associateParentEntity`"
          class="my-2"
        >
          <MCheckbox v-model:checked="associateParentEntity">
            {{ tc('associate_parent_entity') }}
          </MCheckbox>
        </FlotoFormItem>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import FormConsumer from '@/components/form-consumer.vue'
import { useFormComputed } from '@/state/form/helpers'
import { getValidationRulesForEstimatedTime } from '@/components/task/utils.js'
import { generateId } from '@/utils/id'

defineOptions({ name: 'CreateTaskActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()

const formComputed = useFormComputed()

const customFields = computed(() => {
  return formComputed.taskFields()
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

const groupId = computed({
  get() {
    return (props.modelValue || {}).groupId
  },
  set(groupId) {
    emit('update:modelValue', { ...(props.modelValue || {}), groupId })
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

const estimatedTime = computed({
  get() {
    return (props.modelValue || {}).estimatedTime
  },
  set(estimatedTime) {
    emit('update:modelValue', { ...(props.modelValue || {}), estimatedTime })
  },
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

const taskDescription = computed({
  get() {
    return (props.modelValue || {}).taskDescription
  },
  set(taskDescription) {
    emit('update:modelValue', { ...(props.modelValue || {}), taskDescription })
  },
})

const associateParentEntity = computed({
  get() {
    return (props.modelValue || {}).associateParentEntity
  },
  set(associateParentEntity) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      associateParentEntity,
    })
  },
})

const notifyBeforeHoursValidations = computed(() => {
  const validations = {
    ...getValidationRulesForEstimatedTime(notifyBeforeHoursTimeUnit.value),
  }
  return validations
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
</script>
