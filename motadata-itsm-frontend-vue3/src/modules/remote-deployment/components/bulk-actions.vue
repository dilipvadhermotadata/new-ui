<template>
  <BulkActionMenu :actions="actions">
    <template v-slot:archive="{ hide }">
      <Archive :module-name="moduleName" :handle-archive-items="bulkDelete" @trigger="hide" />
    </template>
    <template v-slot:delete="{ hide }">
      <Delete
        :module-name="moduleName"
        :handle-delete-items="() => bulkDelete(true)"
        @trigger="hide"
      />
    </template>
    <template v-slot:cancel="{ hide }">
      <CancelRemoteDeployment :module-name="moduleName" :update-api="bulkCancel" @trigger="hide" />
    </template>
  </BulkActionMenu>
</template>

<script setup>
import { computed } from 'vue'
import BulkActionMenu from '@components/bulk-action-menu.vue'
import Archive from './action-menu-items/archive.vue'
import Delete from './action-menu-items/delete.vue'
import CancelRemoteDeployment from './action-menu-items/cancel-remote-deployment.vue'
import { bulkDeleteApi, bulkUpdateApi } from '../remote-deployment-api'
import { remoteDeploymentConfigMap } from '../helpers/options-map'

defineOptions({ name: 'BulkActions' })

const props = defineProps({
  mode: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, required: true },
  items: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['bulk-update-error'])

const actions = computed(() => {
  let list = ['archive', 'cancel']
  if (props.mode === 'archive') {
    list = ['delete']
  }
  return list
})

function handleFailedResponse(failed) {
  const items = failed
    .map((f) => {
      const i = props.selectedItemFullDetails.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.subject,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}

function bulkDelete(forceDelete = false) {
  const configType = remoteDeploymentConfigMap()[props.moduleName]
  return bulkDeleteApi(props.moduleName, props.selectedItemIds, {
    configType,
    forceDelete,
  }).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function bulkCancel() {
  const configType = remoteDeploymentConfigMap()[props.moduleName]
  return bulkUpdateApi(
    props.moduleName,
    props.selectedItemIds,
    { remoteDeployStage: 'cancelled' },
    { configType }
  ).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function unselectAll() {
  props.toggleSelectAll()
}
</script>
