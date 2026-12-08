<template>
  <BulkActionMenu :actions="actions">
    <template v-slot:restore="{ hide }">
      <Restore :module-name="moduleName" :handle-restore-items="restoreItems" @trigger="hide" />
    </template>
    <template v-slot:delete="{ hide }">
      <Delete :module-name="moduleName" :handle-delete-items="deleteItems" @trigger="hide" />
    </template>
    <template v-slot:archive="{ hide }">
      <Archive :module-name="moduleName" :handle-archive-items="bulkDelete" @trigger="hide" />
    </template>
  </BulkActionMenu>
</template>

<script setup>
import { computed } from 'vue'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import { bulkDeleteApi, bulkUnarchiveApi, bulkPermanentDeleteApi } from '../contracts-api'
import Archive from './action-menu-items/archive.vue'
import Restore from './action-menu-items/restore.vue'
import Delete from './action-menu-items/delete.vue'

defineOptions({ name: 'BulkActions' })

const props = defineProps({
  moduleName: { type: String, required: true },
  mode: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, required: true },
  items: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
})

const emit = defineEmits(['bulk-update-error'])

const actions = computed(() => {
  let list = ['archive']
  if (props.mode === 'archive') {
    list = ['restore', 'delete']
  }
  return list
})

function deleteItems() {
  return bulkPermanentDeleteApi(props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function unselectAll() {
  props.toggleSelectAll()
}

function handleActionDone() {
  props.refreshList()
}

function restoreItems() {
  return bulkUnarchiveApi(props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function handleFailedResponse(failed) {
  const items = failed
    .map((f) => {
      const i = props.selectedItemFullDetails.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.displayName,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}

function bulkDelete() {
  return bulkDeleteApi(props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}
</script>
