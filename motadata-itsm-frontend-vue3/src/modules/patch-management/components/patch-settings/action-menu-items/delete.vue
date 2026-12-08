<template>
  <FlotoAnchorLink :aria-label="t('delete')" @click="triggerAction">
    <MIcon name="trash-alt" class="action-menu-icon" />
    <span class="mx-1 action-menu-text">{{ t('delete') }}</span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon
        ><MIcon name="trash-alt" class="w-full text-secondary-red" size="2x"
      /></template>
      <template v-slot:message>{{ t('confirm_delete_item', { item: tc(itemType, 2) }) }}</template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'DeleteAction' })

const props = defineProps({
  handleDeleteItems: { type: Function, default: undefined },
  itemType: { type: String, default: 'server_list' },
})
const emit = defineEmits(['done', 'trigger'])
const { t, tc } = useI18n()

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
      .finally(() => (processing.value = false))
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
</script>
