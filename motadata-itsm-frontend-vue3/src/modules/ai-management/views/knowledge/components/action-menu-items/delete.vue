<template>
  <FlotoAnchorLink :aria-label="t('delete')" @click="triggerAction">
    <MIcon name="trash-alt" class="action-menu-icon" />
    <span class="mx-1 action-menu-text">
      {{ t('delete') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="trash-alt" class="w-full text-secondary-red" size="2xl" />
      </template>
      <template #message>
        {{
          t('confirm_delete', {
            resource: resourceName ? t(resourceName) : t(moduleName),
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
  name: 'Delete',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  resourceName: { type: String, default: '' },
  handleDeleteItems: { type: Function, default: undefined },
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
      .finally(() => {
        processing.value = false
        showModal.value = false
      })
  } else {
    showModal.value = false
    emit('done')
  }
}
</script>
