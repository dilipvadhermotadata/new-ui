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
          <MIcon name="trash-undo-alt" size="lg" />
        </MButton>
      </template>
      {{ t('restore') }}
    </MTooltip>
    <FlotoAnchorLink v-else :aria-label="t('restore')" @click="triggerAction">
      <MIcon name="trash-undo-alt" class="action-menu-icon" />
      <span class="mx-1 action-menu-text">
        {{ t('restore') }}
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
        <MIcon name="trash-undo-alt" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_restore', {
            resource: resourceName ? t(resourceName) : t(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </span>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref } from 'vue'

defineOptions({
  name: 'Restore',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  resourceName: { type: String, default: '' },
  handleRestoreItems: { type: Function, default: undefined },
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
  if (props.handleRestoreItems) {
    processing.value = true
    props
      .handleRestoreItems()
      .then(() => {
        showModal.value = false
        emit('done')
      })
      .finally(() => ((processing.value = false), (showModal.value = false)))
  } else {
    showModal.value = false
    emit('done')
  }
}
</script>
