<template>
  <BulkActionMenu :actions="actions">
    <template #enable="{ hide }">
      <Enable :module-name="moduleName" :handle-enable-items="bulkEnable" @trigger="hide" />
    </template>
    <template #delete="{ hide }">
      <Delete :module-name="moduleName" :handle-delete-items="bulkDelete" @trigger="hide" />
    </template>
    <template #disable="{ hide }">
      <Disable :module-name="moduleName" :handle-disable-items="bulkDisable" @trigger="hide" />
    </template>
  </BulkActionMenu>
</template>

<script setup>
import { computed } from 'vue'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import { bulkDeleteApi, bulkEnableOrDisableApi } from '../../api/prohibited-rules-api'
import Enable from './action-menu-items/enable.vue'
import Disable from './action-menu-items/disable.vue'
import Delete from './action-menu-items/delete.vue'

defineOptions({ name: 'BulkActions' })

const props = defineProps({
  moduleName: { type: String, required: true },
  mode: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  items: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
})

const emit = defineEmits(['bulk-update-error'])

const actions = computed(() => {
  return ['delete', 'enable', 'disable']
})

function bulkDelete() {
  return bulkDeleteApi(props.selectedItemIds).then(() => props.refreshList())
}

function bulkEnable() {
  return bulkEnableOrDisableApi(props.selectedItemIds, false).then(() => props.refreshList())
}

function bulkDisable() {
  return bulkEnableOrDisableApi(props.selectedItemIds, true).then(() => props.refreshList())
}
</script>
