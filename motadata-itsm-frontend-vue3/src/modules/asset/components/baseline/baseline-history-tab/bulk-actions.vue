<template>
  <BulkActionMenu :actions="actions" :disabled="selectedItems && selectedItems.length !== 2">
    <template v-slot:compare="{ hide }">
      <FlotoAnchorLink :aria-label="tc('compare')" @click="() => handleUpdateTrigger(hide)">
        <MIcon name="check" class="action-menu-icon" />
        <span class="mx-1 action-menu-text">
          {{ tc('compare') }}
        </span>
      </FlotoAnchorLink>
    </template>
  </BulkActionMenu>
  <Compare ref="drawerRef" :selected-items="selectedItems" @trigger="hide" />
</template>

<script setup>
import { computed, ref } from 'vue'
import BulkActionMenu from '@components/bulk-action-menu.vue'
import Compare from './action-menu-items/compare.vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  items: { type: Array, required: true },
  selectedItemIds: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
})

const { tc } = useI18n()
const drawerRef = ref(null)
const actions = ['compare']

const selectedItems = computed(() => {
  return props.selectedItemIds.map((id) => (props.items || []).find((i) => i.id === id))
})

const openUpdateDrawer = () => {
  drawerRef.value?.open?.()
}

const handleUpdateTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    openUpdateDrawer()
  }, 400)
}

const unselectAll = () => {
  props.toggleSelectAll()
}
</script>
