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
          :model-value="taskDescription"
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
          :model-value="groupId"
        >
          <div class="flex flex-1">
            <SelectorCombo
              v-model="groupId"
              :value-origin-type="groupIdValueOriginType"
              :hidden-types="['expression']"
              class="w-full"
              @update:valueOriginType="setGroupIdValueOriginType"
            >
              <template v-slot:direct>
                <FlotoTechnicianGroupPicker v-model="groupId" class="group-picker" as-input />
              </template>
              <template v-slot:reference>
                <ReferenceFieldSelector
                  v-model="groupId"
                  :placeholder="tc('select')"
                  value-type="long"
                  input-type="technician_group"
                  :drawer-title="t('select_technician_group')"
                />
              </template>
            </SelectorCombo>
          </div>
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="task-type-picker"
          :label="tc('task_type', 2)"
          :vid="`${guid}-taskTypeId`"
          :model-value="taskTypeId"
        >
          <FlotoTaskTypePicker v-model="taskTypeId" as-input />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="status-picker"
          :label="tc('status', 2)"
          rules="required"
          :vid="`${guid}-statusId`"
          :model-value="statusId"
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
          :label="tc('priority')"
          rules="required"
          :vid="`${guid}-priorityId`"
          :model-value="priorityId"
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
          :model-value="estimatedTime"
        >
          <FlotoEstimatedTimePicker
            v-model="estimatedTime"
            :allowed-units="['hours', 'minutes']"
            :time-unit="estimatedTimeUnit"
            as-input
            @update:timeUnit="(v) => (estimatedTimeUnit = v)"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="notify-before-hours-picker"
          :label="t('notify_before')"
          :vid="`${guid}-notifyBeforeHours`"
          :rules="notifyBeforeHoursValidations"
          :model-value="notifyBeforeHours"
        >
          <FlotoEstimatedTimePicker
            v-model="notifyBeforeHours"
            :allowed-units="['hours', 'minutes', 'days']"
            :time-unit="notifyBeforeHoursTimeUnit"
            as-input
            @update:timeUnit="(v) => (notifyBeforeHoursTimeUnit = v)"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="assigned-to-picker"
          :rules="{
            required: !associateParentEntity ? true : false,
            nonzero: !associateParentEntity ? true : false,
          }"
          :label="tc('assignee')"
          :vid="`${guid}-technicianId`"
          :model-value="technicianId"
        >
          <div class="flex flex-1">
            <SelectorCombo
              v-model="technicianId"
              :value-origin-type="technicianIdValueOriginType"
              :hidden-types="['expression']"
              class="w-full"
              @update:valueOriginType="setTechnicianIdValueOriginType"
            >
              <template v-slot:direct>
                <FlotoTechnicianPicker
                  v-model="technicianId"
                  :group-id="groupId"
                  change-technician-on-group-change
                  as-input
                  mandatory-selection
                />
              </template>
              <template v-slot:reference>
                <ReferenceFieldSelector
                  v-model="technicianId"
                  :placeholder="tc('select')"
                  value-type="long"
                  input-type="technician"
                  :drawer-title="tc('select_assignee', 2)"
                />
              </template>
            </SelectorCombo>
          </div>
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
          :model-value="associateParentEntity"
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
import { useModelFields } from '../../../composables/useModelField'
import { computed, inject, onMounted } from 'vue'
import constants from '@/constants'
import { getValidationRulesForEstimatedTime } from '@components/task/utils.js'
import FormConsumer from '@components/form-consumer.vue'
import ReferenceFieldSelector from '../../reference-field-selector.vue'
import SelectorCombo from '../../selector-combo.vue'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form'
import { generateId } from '@/utils/id'
import { inferReferenceOrigin } from '../../../helpers/value-origin'

defineOptions({ name: 'CreateTaskActionInput' })

const canvasContext = inject('canvasContext')

// On-demand: load picker data needed by this form
onMounted(() => {
  if (canvasContext?.ensurePickerData) {
    canvasContext.ensurePickerData(['taskStatus', 'priority', 'technicianGroup', 'technician'])
  }
})

const props = defineProps({
  modelValue: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
const formState = useFormComputed()

const guid = generateId()

const customFields = computed(() => {
  return formState.taskFields()
})

const groupIdValueOriginType = computed(() => {
  const valueData = props.modelValue || {}
  return inferReferenceOrigin(valueData.groupId, valueData.groupIdValueOriginType)
})

function setGroupIdValueOriginType(type) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    groupIdValueOriginType: type,
  })
}

const technicianIdValueOriginType = computed(() => {
  const valueData = props.modelValue || {}
  return inferReferenceOrigin(valueData.technicianId, valueData.technicianIdValueOriginType)
})

function setTechnicianIdValueOriginType(type) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    technicianIdValueOriginType: type,
  })
}

const {
  subject,
  technicianId,
  groupId,
  taskTypeId,
  statusId,
  priorityId,
  notifyBeforeHours,
  notifyBeforeHoursTimeUnit,
  estimatedTime,
  estimatedTimeUnit,
  taskDescription,
  associateParentEntity,
  fieldValueDetails,
} = useModelFields(props, emit, [
  'subject',
  'technicianId',
  'groupId',
  'taskTypeId',
  'statusId',
  'priorityId',
  'notifyBeforeHours',
  ['notifyBeforeHoursTimeUnit', { fallback: 'hours' }],
  'estimatedTime',
  ['estimatedTimeUnit', { fallback: 'hours' }],
  'taskDescription',
  'associateParentEntity',
  'fieldValueDetails',
])

const notifyBeforeHoursValidations = computed(() => {
  const validations = {
    ...getValidationRulesForEstimatedTime(notifyBeforeHoursTimeUnit.value),
  }
  return validations
})
</script>
