<template>
  <FlotoAnchorLink :aria-label="t('reboot')" @click="triggerAction">
    <MIcon name="undo" class="action-menu-icon" />
    <span class="ml-1 action-menu-text"> {{ t('reboot') }} </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="undo" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{ t('confirm_bulk_reboot') }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'BulkReboot' })

const props = defineProps({
  selectedItemIds: { type: Array, required: true },
  bulkReboot: { type: Function, default: undefined },
  resource: { type: String, default: 'end_points_scope' },
})

const emit = defineEmits(['done', 'trigger'])

const { t } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (!props.bulkReboot) {
    showModal.value = false
    return
  }
  processing.value = true
  props
    .bulkReboot()
    .catch(() => {
      // Error surfaced by the api wrapper; still reset state in finally.
    })
    .finally(() => {
      processing.value = false
      showModal.value = false
    })
}

function triggerAction() {
  emit('trigger')
  // Open modal after the dropdown finishes its hide transition.
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
