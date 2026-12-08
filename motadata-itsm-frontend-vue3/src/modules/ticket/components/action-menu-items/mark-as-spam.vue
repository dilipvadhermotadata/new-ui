<template>
  <FlotoAnchorLink :aria-label="t('mark_as_spam')" @click="triggerAction">
    <MIcon name="ban" class="action-menu-icon" />
    <span class="mx-1 action-menu-text">
      {{ t('mark_as_spam') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <SpamIcon class="w-full" />
      </template>
      <template #message>
        <span>{{ t('confirm_mark_as_spam', { resource: t(moduleName) }) }}</span>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SpamIcon from '@assets/icons/custom/modal/spam.svg'
import emitter from '@/utils/emitter'

defineOptions({
  name: 'MarkAsSpam',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleSpamRequests: { type: Function, default: undefined },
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
  if (props.handleSpamRequests) {
    processing.value = true
    props
      .handleSpamRequests()
      .then(() => {
        showModal.value = false
      })
      .finally(() => (processing.value = false))
  } else {
    showModal.value = false
  }
}

// Event bus handling for Vue 3
onMounted(() => {
  if (props.bindShortcut) {
    const spamHandler = () => {
      triggerAction()
    }
    emitter.on('mark-spam', spamHandler)

    onBeforeUnmount(() => {
      emitter.off('mark-spam', spamHandler)
    })
  }
})
</script>
