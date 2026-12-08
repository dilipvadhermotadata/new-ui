<template>
  <span class="inline-flex items-center">
    <MTooltip v-if="iconOnly">
      <template #trigger>
        <MButton
          variant="transparent"
          :shadow="false"
          class="small-icon-button cursor-pointer text-secondary-red"
          @click="triggerAction"
        >
          <MIcon name="trash-alt" size="lg" />
        </MButton>
      </template>
      {{ t('delete') }}
    </MTooltip>
    <FlotoAnchorLink v-else :aria-label="t('delete')" @click="triggerAction">
      <MIcon name="trash-alt" class="action-menu-icon" />
      <span class="mx-1 action-menu-text">
        {{ t('delete') }}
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
        <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_delete', {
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
  name: 'Delete',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  resourceName: { type: String, default: '' },
  handleDeleteItems: { type: Function, default: undefined },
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
  if (props.handleDeleteItems) {
    processing.value = true
    props
      .handleDeleteItems()
      .then(() => {
        showModal.value = false
        emit('done')
      })
      .finally(() => (processing.value = false))
  } else {
    showModal.value = false
    emit('done')
  }
}
</script>
