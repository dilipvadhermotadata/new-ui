<template>
  <FlotoContentLoader :loading="loading">
    <div class="flex flex-col flex-1 min-h-0">
      <!-- Same pill switcher as the other detail tabs' sub-filters. -->
      <CustomTabs
        v-if="allTabs.length > 0"
        v-model="currentTab"
        :tabs="allTabs"
        bare
        class="mb-3"
      />

      <PropertyComponentListContainer
        v-if="activeTab"
        :key="currentTab"
        :can-edit="!disabled"
        :can-create="!disabled"
        :type="activeTab.type"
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
import { ref, computed, watch } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import PropertyComponentListContainer from '../propery-component-list/propery-component-list-container.vue'
import { searchNutanixAssetsApi } from '@modules/asset/asset-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'RelatedEntitiesContainer',
})

// Props
const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  assetConfigInfo: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

// Composables
const { __tc } = useI18n()

// Reactive state
const asset = ref(CloneDeep(props.resource))
const loading = ref(false)
const currentTab = ref('virtual_machine')

// Labels live under asset-module.* ("Related VMs", "Related Hosts", ...); the
// root bundle has different or missing strings for the same keys.
const propertyGroupList = ref([
  {
    key: 'virtual_machine',
    title: __tc('virtual_machines'),
    type: 'virtual_machine',
    assetTypeSystemName: 'Nutanix VM',
  },
  {
    key: 'host_tab',
    title: __tc('host_tab'),
    type: 'host_tab',
    assetTypeSystemName: 'Nutanix Host',
  },
  {
    key: 'storage_pool',
    title: __tc('storage_pool'),
    type: 'storage_pool',
    assetTypeSystemName: 'Nutanix Storage Pool',
  },
  {
    key: 'storage_container',
    title: __tc('storage_container'),
    type: 'storage_container',
    assetTypeSystemName: 'Nutanix Storage Container',
  },
])

// Computed properties
const horizontalTabs = computed(() => {
  return props.assetConfigInfo.listOfRelatedEntities
})

const propertyTabs = computed(() => {
  const properties = propertyGroupList.value.filter(
    (g) => horizontalTabs.value.indexOf(g.type) >= 0
  )
  return properties.map((p) => ({
    type: p.type,
    label: p.title,
    key: p.key,
  }))
})

const allTabs = computed(() => {
  return propertyTabs.value
})

const activeTab = computed(() => allTabs.value.find((tab) => tab.key === currentTab.value))

// The asset type may not expose the default entity; fall back to the first one it does.
watch(
  allTabs,
  (tabs) => {
    if (tabs.length && !tabs.some((tab) => tab.key === currentTab.value)) {
      currentTab.value = tabs[0].key
    }
  },
  { immediate: true }
)

// Methods
const fetchData = (filters, limit, offset) => {
  return searchNutanixAssetsApi(
    props.moduleName,
    null,
    props.resourceId,
    limit,
    offset,
    undefined,
    { related_entities_tab: currentTab.value }
  )
}
</script>
