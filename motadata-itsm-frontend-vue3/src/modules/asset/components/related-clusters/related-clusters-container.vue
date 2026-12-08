<template>
  <FlotoContentLoader :loading="loading">
    <div class="flex flex-col flex-1">
      <PropertyComponentListContainer
        :key="type"
        :can-edit="!disabled"
        :can-create="!disabled"
        :type="type"
        :fetch-fn="fetchData"
        :resource-id="resourceId"
        :resource="resource"
        :module-name="moduleName"
        as-table
        :has-actions="false"
      />
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import PropertyComponentListContainer from '../propery-component-list/propery-component-list-container.vue'
import { searchNutanixAssetsApi } from '@modules/asset/asset-api'

defineOptions({
  name: 'RelatedClustersContainer',
})

// Props
const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  assetConfigInfo: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

// Reactive state
const asset = ref(CloneDeep(props.resource))
const loading = ref(false)
const type = ref('clusters_tab')

// Methods
const fetchData = (filters, limit, offset) => {
  return searchNutanixAssetsApi(
    props.moduleName,
    null,
    props.resourceId,
    limit,
    offset,
    undefined,
    { related_entities_tab: type.value }
  )
}
</script>
