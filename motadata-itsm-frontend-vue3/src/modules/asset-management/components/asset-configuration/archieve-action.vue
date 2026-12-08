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
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Bus from '@/utils/emitter'

defineOptions({ name: 'AssetConfigurationArchiveAction' })

const { t, tc } = useI18n()

const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleArchiveItems: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)

let archiveHandler
if (props.bindShortcut) {
  archiveHandler = () => {
    triggerAction()
  }
  onMounted(() => {
    Bus.on('archive', archiveHandler)
  })
  onBeforeUnmount(() => {
    Bus.off('archive', archiveHandler)
  })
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

const triggerAction = () => {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
