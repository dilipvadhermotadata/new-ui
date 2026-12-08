<template>
  <BulkActionMenu :actions="['remove']">
    <template #remove="{ hide }">
      <FlotoAnchorLink :aria-label="t('remove')" @click="triggerRemove(hide)">
        <MIcon name="trash-alt" class="action-menu-icon" />
        <span class="mx-1 action-menu-text">{{ t('remove') }}</span>
        <FlotoConfirmModal
          :open="showModal"
          prevent-auto-close-on-confirm
          :processing="processing"
          @cancel="showModal = false"
          @confirm="confirmRemove"
        >
          <template #icon>
            <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
          </template>
          <template #message>{{ t('confirm_remove_item', { item: tc(itemType, 2) }) }}</template>
        </FlotoConfirmModal>
      </FlotoAnchorLink>
    </template>
  </BulkActionMenu>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BulkActionMenu from '@/components/bulk-action-menu.vue'

defineOptions({ name: 'AccessScopeBulkActions' })

// The same shape as every other list's bulk-actions.vue: the crud container hands over the
// ticked ids and the unselect callback; the owner hands over what "remove" means here.
const props = defineProps({
  selectedItemIds: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  itemType: { type: String, required: true },
  removeItems: { type: Function, required: true },
})

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

// The menu closes first; opening the modal in the same tick leaves it under the dropdown.
function triggerRemove(hideMenu) {
  hideMenu()
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

function confirmRemove() {
  processing.value = true
  props
    .removeItems([...props.selectedItemIds])
    .then(() => {
      showModal.value = false
      props.toggleSelectAll(false, true)
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
