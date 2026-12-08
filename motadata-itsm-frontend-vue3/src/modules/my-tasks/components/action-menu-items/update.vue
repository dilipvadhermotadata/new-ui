<template>
  <FlotoDrawerForm :open="showForm" @submit="handleFormSubmit" @cancel="showForm = false">
    <template #header>
      {{ t('edit') }}
      <template v-if="selectedIds.length > 1">
        {{ t('task', 2) }}
      </template>
      <template v-else>{{ t('task') }}</template>
    </template>
    <MRow>
      <MCol :size="4">
        <FlotoFormItem id="group-id-picker" :label="t('user_group')">
          <FlotoTechnicianGroupPicker
            :model-value="formData.groupId"
            as-input
            @update:model-value="toggleField($event, 'groupId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem id="task-type-id-picker" :label="t('task_type')">
          <FlotoTaskTypePicker
            :model-value="formData.taskTypeId"
            as-input
            @update:model-value="toggleField($event || undefined, 'taskTypeId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem id="status-id-picker" :label="t('status')">
          <FlotoStatusPicker
            :model-value="formData.statusId"
            :module-name="moduleName"
            as-input
            @update:model-value="toggleField($event || undefined, 'statusId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem id="priority-id-picker" :label="t('priority')">
          <FlotoPriorityPicker
            :model-value="formData.priorityId"
            as-input
            @update:model-value="toggleField($event || undefined, 'priorityId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem id="notify-before-picker" :label="t('notify_before')">
          <FlotoEstimatedTimePicker
            :model-value="formData.notifyBeforeHours"
            :allowed-units="['hours', 'minutes', 'days']"
            :time-unit="formData.notifyBeforeHoursTimeUnit || 'hours'"
            as-input
            @update:model-value="toggleField($event || undefined, 'notifyBeforeHours')"
            @update:time-unit="toggleField($event, 'notifyBeforeHoursTimeUnit')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem id="file-attachments-input" :label="t('attachment', 2)">
          <FlotoAttachment
            :model-value="formData.fileAttachments"
            @update:model-value="toggleField($event.length ? $event : undefined, 'fileAttachments')"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <template #actions="{ hide, submit }">
      <MButton id="update-btn" :loading="processing" @click="submit">
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { bulkUpdateTasksApi } from '../../my-tasks-api'
import constants from '@/constants'

defineOptions({
  name: 'BulkUpdateTasks',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  selectedIds: { type: Array, required: true },
})

// Emits
const emit = defineEmits(['trigger', 'done', 'bulk-update-error'])

// Composables
const { t } = useI18n()

// Data
const showForm = ref(false)
const processing = ref(false)
const formData = ref({})

// Methods
// The drawer stays mounted between bulk edits, so each open must start clean
// or values from the previous batch get resubmitted.
const openForm = () => {
  formData.value = {}
  processing.value = false
  showForm.value = true
}

const triggerAction = () => {
  emit('trigger')
  setTimeout(openForm, 400)
}

const toggleField = ($event, fieldName) => {
  let data
  if ($event !== 0 && typeof $event !== 'boolean' && !$event) {
    const { [fieldName]: removed, ...rest } = formData.value
    data = rest
  } else {
    data = {
      ...formData.value,
      [fieldName]: $event,
    }
  }
  formData.value = data
}

const handleFormSubmit = () => {
  processing.value = true
  const data = {
    ...formData.value,
    ...(formData.value.notifyBeforeHours && !formData.value.notifyBeforeHoursTimeUnit
      ? {
          notifyBeforeHoursTimeUnit: 'hours',
        }
      : {}),
  }

  bulkUpdateTasksApi(props.selectedIds, data)
    .then((response) => {
      // Emit even when nothing failed, so a fully successful run clears any stale error banner.
      emit('bulk-update-error', response.failed || [])
      showForm.value = false
      emit('done')
    })
    .catch(() => {
      processing.value = false
    })
}

// Expose programmatic API so parents can open the drawer without relying on internal clicks
defineExpose({
  open: openForm,
})
</script>
