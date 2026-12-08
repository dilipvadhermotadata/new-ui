<template>
  <BulkActionMenu :actions="['delete']">
    <template v-slot:delete="{ hide }">
      <FlotoAnchorLink @click="triggerAction(hide)">
        <MIcon name="trash-alt" class="action-menu-icon" />
        <span class="mx-1 action-menu-text">{{ t('delete') }}</span>
      </FlotoAnchorLink>
    </template>
  </BulkActionMenu>
  <FlotoConfirmModal
    v-model="showModal"
    prevent-auto-close-on-confirm
    :processing="processing"
    @cancel="showModal = false"
    @confirm="handleConfirmDelete"
  >
    <template #icon>
      <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
    </template>
    <template #message>
      <span>
        {{ t('confirm_delete_item', { item: tc('application', 2) }) }}
      </span>
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BulkActionMenu from '@components/bulk-action-menu.vue'

defineOptions({ name: 'ThirdPartyBulkActions' })

const props = defineProps({
  selectedItemIds: { type: Array, required: true },
  refreshList: { type: Function, required: true },
  bulkDeleteFn: { type: Function, required: true },
})

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function triggerAction(hide) {
  hide()
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

function handleConfirmDelete() {
  processing.value = true
  props
    .bulkDeleteFn(props.selectedItemIds)
    .then(() => {
      showModal.value = false
      props.refreshList()
    })
    .finally(() => {
      processing.value = false
      showModal.value = false
    })
}
</script>
