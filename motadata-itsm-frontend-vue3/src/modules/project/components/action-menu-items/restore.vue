<template>
  <div @click="triggerAction" class="cursor-pointer">
    <MIcon name="undo" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('restore') }}
    </span>
  </div>

  <FlotoConfirmModal
    :open="showModal"
    prevent-auto-close-on-confirm
    :processing="processing"
    @cancel="showModal = false"
    @confirm="handleConfirmAction"
  >
    <template v-slot:icon>
      <MIcon name="undo" class="w-full text-primary" size="2x" />
    </template>
    <template v-slot:message>
      <span>
        {{
          t('confirm_restore', {
            resource: tc(moduleName, count),
          })
        }}
      </span>
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
/**
 * Project Restore Action Component
 * Handles restoration of archived project items
 */
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ProjectRestoreAction',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  handleRestoreItems: { type: Function, required: true },
  count: { type: Number, default: 1 },
})

// Emits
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
    await props.handleRestoreItems()
    showModal.value = false
  } catch (error) {
    // TODO: will handle error in future if needed
  } finally {
    processing.value = false
  }
}
</script>
