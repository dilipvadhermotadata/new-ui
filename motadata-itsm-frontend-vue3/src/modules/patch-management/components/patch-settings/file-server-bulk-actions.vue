<template>
  <BulkActionMenu :actions="actions">
    <template v-slot:delete="{ hide }">
      <Delete :handle-delete-items="bulkDelete" @trigger="hide" />
    </template>
    <template v-slot:upgrade="{ hide }">
      <Upgrade :handle-upgrade-items="upgradeItems" @trigger="hide" />
    </template>
  </BulkActionMenu>
</template>

<script setup>
import BulkActionMenu from '@components/bulk-action-menu.vue'
import { deleteFileServerApi, upgradeFileServerApi } from '../../patch-management-api'
import Delete from './action-menu-items/delete.vue'
import Upgrade from './action-menu-items/upgrade.vue'

defineOptions({ name: 'FileServerBulkActions' })

const props = defineProps({
  selectedItemIds: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  selectedItemFullDetails: { type: Array, default: () => [] },
})

const emit = defineEmits(['bulk-update-error'])

const actions = ['delete', 'upgrade']

function unselectAll() {
  props.toggleSelectAll()
}

function bulkDelete() {
  return deleteFileServerApi(props.selectedItemIds, true).then((response) => {
    failedResponse(response)
  })
}

function upgradeItems() {
  return upgradeFileServerApi(props.selectedItemIds).then((response) => {
    failedResponse(response)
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

function failedResponse(response) {
  // Report even an empty failure list, so a fully successful run clears any stale error banner.
  handleFailedResponse(response.failed || [])
  return props.refreshList()
}
</script>
