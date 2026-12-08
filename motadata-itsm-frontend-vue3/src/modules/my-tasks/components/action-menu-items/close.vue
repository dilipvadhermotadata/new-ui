<template>
  <FlotoAnchorLink :aria-label="t('close')" @click="triggerAction">
    <MIcon name="times-circle" class="action-menu-icon" />
    <span class="mx-1 action-menu-text">
      {{ t('close') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="times-circle" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_close', {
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
  name: 'Close',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  handleCloseItems: { type: Function, default: undefined },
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
  if (props.handleCloseItems) {
    processing.value = true
    props
      .handleCloseItems()
      .then(() => {
        showModal.value = false
      })
      .finally(() => (processing.value = false))
  } else {
    showModal.value = false
  }
}
</script>
