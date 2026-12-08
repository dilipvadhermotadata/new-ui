<template>
  <FlotoAnchorLink :aria-label="t('restore')" @click="triggerAction">
    <MIcon name="trash-undo-alt" class="action-menu-icon" />
    <span class="mx-1 action-menu-text">
      {{ t('restore') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="trash-undo-alt" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_restore', {
            resource: t(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'Restore',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  handleRestoreItems: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['trigger', 'done'])

// I18n
const { t } = useI18n()

// Data
const showModal = ref(false)
const processing = ref(false)

// Methods
const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

const handleConfirmAction = () => {
  emit('done')
  if (props.handleRestoreItems) {
    processing.value = true
    props
      .handleRestoreItems()
      .then(() => {
        showModal.value = false
      })
      .finally(() => ((processing.value = false), (showModal.value = false)))
  } else {
    showModal.value = false
  }
}
</script>
