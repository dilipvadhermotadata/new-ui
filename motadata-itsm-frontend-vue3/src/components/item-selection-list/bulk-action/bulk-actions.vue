<template>
  <BulkActionMenu :actions="actions">
    <template v-slot:allocate="{ hide }">
      <Allocate
        :module-name="moduleName"
        @handle-allocate-action="handleAllocateAction"
        @trigger="hide"
      />
    </template>
  </BulkActionMenu>
</template>

<script setup>
import { computed } from 'vue'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import { updateSoftwareLicenseApi } from '@/modules/software-license/software-license-api'
import Allocate from './allocate.vue'

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, default: undefined },
  mode: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  items: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
})

const emit = defineEmits(['refresh'])

const selectedItems = computed(() => {
  return props.selectedItemIds.map((id) => (props.items || []).find((i) => i.id === id))
})

const actions = computed(() => {
  let actions = []
  if (props.mode === 'license_installation') {
    actions = ['allocate']
  }
  return actions
})

const unselectAll = () => {
  props.toggleSelectAll()
}

const handleAllocateAction = () => {
  return updateSoftwareLicenseApi({
    id: props.resourceId,
    allocatedAssetIds: props.selectedItemIds,
    appendAllocatedAssetIds: true,
  }).then(() => {
    emit('refresh')
    props.refreshList()
  })
}
</script>
