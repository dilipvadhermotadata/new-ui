<template>
  <FlotoAnchorLink :aria-label="t('delete')" @click="triggerAction">
    <MIcon name="trash-alt" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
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
        <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_delete', {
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

defineOptions({ name: 'DeleteAction' })

const props = defineProps({
  moduleName: { type: String, required: true },
  handleDeleteItems: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])
const { t } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleDeleteItems) {
    processing.value = true
    props
      .handleDeleteItems()
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        processing.value = false
        showModal.value = false
      })
  } else {
    showModal.value = false
  }
}

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
