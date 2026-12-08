<template>
  <div @click="triggerAction" class="cursor-pointer text-red-600">
    <MIcon name="trash" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('delete') }}
    </span>
  </div>

  <FlotoConfirmModal
    :open="showModal"
    prevent-auto-close-on-confirm
    :processing="processing"
    danger
    @cancel="showModal = false"
    @confirm="handleConfirmAction"
  >
    <template v-slot:icon>
      <MIcon name="trash" class="w-full text-red-600" size="2x" />
    </template>
    <template v-slot:message>
      <span>
        {{
          t('confirm_delete', {
            resource: tc(moduleName, count),
          })
        }}
      </span>
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
/**
 * Project Delete Action Component
 * Handles permanent deletion of selected project items
 */
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ProjectDeleteAction',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  handleDeleteItems: { type: Function, required: true },
  count: { type: Number, default: 1 },
})

const emit = defineEmits(['trigger'])
const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

const triggerAction = () => {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

const handleConfirmAction = async () => {
  try {
    processing.value = true
    await props.handleDeleteItems()
    showModal.value = false
  } catch (error) {
    // TODO: will handle error in future if needed
  } finally {
    processing.value = false
  }
}
</script>
