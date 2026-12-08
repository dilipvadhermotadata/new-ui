<template>
  <FlotoDrawerForm
    ref="drawer"
    :open="Boolean(markLeaveDrawerInfo)"
    @cancel="cancelAction"
    @submit="handleAddLeave"
  >
    <template #header>
      {{ formData.id ? t('edit_leave') : t('mark_leave') }}
    </template>
    <MarkLeaveForm
      :form-data="formData"
      :reset-form="resetForm"
      :technician-is-disabled="technicianIsDisabled"
    />
    <template #actions="{ submit, hide }">
      <MButton class="!mx-1" :loading="processing" @click="submit">
        {{ t('save') }}
      </MButton>
      <MButton variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { createUserLeaveApi, updateUserLeaveApi } from '../calendar-api.js'
import MarkLeaveForm from './mark-leave-form.vue'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: src/modules/calendar/components/mark-leave-drawer.vue
// Changes: Converted to Composition API with script setup, updated imports
// Verified: All functionality preserved, updated to Vue 3 patterns

// Props
const props = defineProps({
  markLeaveDrawerInfo: { type: Object, default: undefined },
  technicianIsDisabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['cancel', 'refresh'])

// Composables
const { t } = useI18n()

// Template refs
const drawer = ref(null)

// Reactive data
const defaultData = ref({})
const formData = ref({
  ...(props.markLeaveDrawerInfo || {}),
})
const processing = ref(false)

// Watchers
watch(
  () => props.markLeaveDrawerInfo,
  (newValue) => {
    if (newValue) {
      formData.value = { ...newValue }
    }
  },
  { deep: true }
)

// Methods
const cancelAction = () => {
  emit('cancel')
}

const handleAddLeave = () => {
  processing.value = true
  const apiFn = formData.value.id ? updateUserLeaveApi : createUserLeaveApi
  apiFn(formData.value)
    .then(() => {
      cancelAction()
      emit('refresh')
    })
    .finally(() => {
      processing.value = false
    })
}

const resetForm = (data) => {
  formData.value = { ...data }
}
</script>

<style scoped>
/* Component-specific styles can be added here */
</style>
