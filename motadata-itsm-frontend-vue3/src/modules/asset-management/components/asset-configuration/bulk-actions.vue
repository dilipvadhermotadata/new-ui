<template>
  <BulkActionMenu :actions="actions">
    <template #archive="{ hide }">
      <AssetConfigurationArchiveAction
        :module-name="moduleName"
        :handle-archive-items="bulkDelete"
        @trigger="hide"
      />
    </template>
  </BulkActionMenu>
</template>

<script setup>
import { computed } from 'vue'
import Constants from '@constants'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import AssetConfigurationArchiveAction from './archieve-action.vue'
import { bulkDeleteApi } from '@/modules/remote-deployment/remote-deployment-api'

defineOptions({ name: 'AssetConfiguartionBulkActions' })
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
  return ['archive']
})

const bulkDelete = () => {
  const configType = Constants.ASSET_CONFIGURATION
  return bulkDeleteApi(props.moduleName, props.selectedItemIds, {
    configType,
  }).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

const handleFailedResponse = (failed) => {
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
</script>
