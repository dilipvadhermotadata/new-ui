<template>
  <FlotoAnchorLink :aria-label="t('delete')" @click="triggerAction">
    <MIcon name="file-archive" class="action-menu-icon" />
    <span class="!ml-2 action-menu-text">
      {{ t('delete') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="file-archive" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_delete_item', {
            item: tc(moduleName),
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

defineOptions({ name: 'Archive' })

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleArchiveItems: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['done', 'trigger'])

// Composables
const { t, tc } = useI18n()

// State
const showModal = ref(false)
const processing = ref(false)

// Methods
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
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

onMounted(() => {
  if (props.bindShortcut) {
    const archiveHandler = (e) => {
      triggerAction()
    }
    Bus.on('archive', archiveHandler)
    onBeforeUnmount(() => {
      Bus.off('archive', archiveHandler)
    })
  }
})
</script>
