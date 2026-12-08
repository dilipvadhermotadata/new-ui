<template>
  <span class="inline-flex items-center">
    <MTooltip v-if="iconOnly">
      <template #trigger>
        <MButton
          variant="transparent"
          :shadow="false"
          class="small-icon-button cursor-pointer"
          @click="triggerAction"
        >
          <MIcon name="archive" size="lg" />
        </MButton>
      </template>
      {{ t('archive') }}
    </MTooltip>
    <FlotoAnchorLink v-else :aria-label="t('archive')" @click="triggerAction">
      <MIcon name="archive" class="action-menu-icon" />
      <span class="!mx-1 action-menu-text">
        {{ t('archive') }}
      </span>
    </FlotoAnchorLink>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="archive" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_archive', {
            resource: t(resourceName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </span>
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
  resourceName: { type: String, default: '' },
  bindShortcut: { type: Boolean, default: false },
  handleArchiveRequests: { type: Function, default: undefined },
  iconOnly: { type: Boolean, default: false },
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
  if (props.handleArchiveRequests) {
    processing.value = true
    props
      .handleArchiveRequests()
      .then(() => {
        showModal.value = false
        emit('done')
      })
      .finally(() => {
        showModal.value = false
        processing.value = false
      })
  } else {
    showModal.value = false
    emit('done')
  }
}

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
