<template>
  <FlotoAnchorLink :aria-label="t('archive')" @click="triggerAction">
    <MIcon name="file-archive" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('archive') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="file-archive" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_archive', {
            resource: t(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import emitter from '@/utils/emitter'

defineOptions({
  name: 'Archive',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleArchiveItems: { type: Function, default: undefined },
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
  if (props.handleArchiveItems) {
    processing.value = true
    props
      .handleArchiveItems()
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

// Event handling
onMounted(() => {
  if (props.bindShortcut) {
    const archiveHandler = () => {
      triggerAction()
    }
    emitter.on('archive', archiveHandler)
    onBeforeUnmount(() => {
      emitter.off('archive', archiveHandler)
    })
  }
})
</script>
