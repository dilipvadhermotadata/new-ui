<template>
  <FlotoAnchorLink :aria-label="t('restore')" @click="triggerAction">
    <MIcon name="trash-undo-alt" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('restore') }}
    </span>
    <FlotoConfirmModal
      v-model:open="showModal"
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
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref } from 'vue'

// Props definition
const props = defineProps({
  moduleName: { type: String, required: true },
  handleRestoreItems: { type: Function, default: undefined },
})

// Emits definition
const emit = defineEmits(['done', 'trigger'])

// i18n setup
const { t, tc } = useI18n()

// Reactive data
const showModal = ref(false)
const processing = ref(false)

// Methods
const handleConfirmAction = () => {
  emit('done')
  if (props.handleRestoreItems) {
    processing.value = true
    props
      .handleRestoreItems()
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        showModal.value = false
        processing.value = false
      })
  } else {
    showModal.value = false
  }
}

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
