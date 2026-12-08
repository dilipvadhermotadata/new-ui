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
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import emitter from '@utils/emitter'
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleArchiveItems: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger', 'done'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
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

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

function archiveShortcutHandler() {
  triggerAction()
}

onMounted(() => {
  if (props.bindShortcut) {
    emitter.on('archive', archiveShortcutHandler)
  }
})

onBeforeUnmount(() => {
  if (props.bindShortcut) {
    emitter.off('archive', archiveShortcutHandler)
  }
})
</script>
