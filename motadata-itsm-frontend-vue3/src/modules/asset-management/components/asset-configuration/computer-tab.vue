<template>
  <div class="flex flex-col flex-1">
    <ComputerSelectionList
      searchable
      :module-name="moduleName"
      :selectable="false"
      :show-no-data="true"
      :fetch-fn="fetchFn"
      :disable-route="true"
      :hidden-columns="['patchEnabled', 'healthType']"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { transformComputerScopeRestsForServer } from '@/data/remote-deployment'
import ComputerSelectionList from '@/components/item-selection-list/computer-list.vue'
import { computerTargetPreviewApi } from '@/modules/computer/computer-api'

defineOptions({ name: 'AssetConfigurationComputerTab' })

const props = defineProps({
  resource: { type: Object, default: () => ({}) },
  moduleName: { type: String, default: undefined },
})

const targetData = computed(() => {
  return {
    preview: false,
    endPointIds: props.resource.endPointIds,
    computerScopeRests: transformComputerScopeRestsForServer(
      props.resource.computerScopeRests || []
    ),
  }
})

const fetchFn = (filters, criterias, limit, offset) => {
  return computerTargetPreviewApi(criterias, limit, offset, targetData.value)
}
</script>
