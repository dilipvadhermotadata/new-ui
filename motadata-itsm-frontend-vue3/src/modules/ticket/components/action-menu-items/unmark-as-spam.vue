<template>
  <FlotoAnchorLink :aria-label="t('unmark_as_spam')" @click="triggerAction">
    <MIcon name="undo" class="action-menu-icon" />
    <span class="mx-1 action-menu-text">
      {{ t('unmark_as_spam') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="undo" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_unmark_as_spam', {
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
  name: 'UnmarkAsSpam',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  handleUnSpamRequests: { type: Function, default: undefined },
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
  if (props.handleUnSpamRequests) {
    processing.value = true
    props
      .handleUnSpamRequests()
      .then(() => {
        showModal.value = false
      })
      .finally(() => (processing.value = false))
  } else {
    showModal.value = false
  }
}
</script>
