<template>
  <div class="flex flex-1 flex-col">
    <div>
      <MCol :size="6">
        <FlotoFormItemReadOnly :label="tc('asset_type')">
          <FlotoDropdownPicker v-model="assetModuleName" as-input :options="assetModuleOptions" />
        </FlotoFormItemReadOnly>
      </MCol>
    </div>
    <MDivider />
    <AssetSelectionList
      v-if="assetModuleName"
      :key="assetModuleName"
      :selectable="selectable"
      :searchable="searchable"
      :module-name="assetModuleName"
      :service-catalog-id="serviceCatalogId"
      :fetch-fn="fetchAssetFn"
      :exclude-items-by-id="excludeItemsById"
      :hidden-columns="hiddenColumns"
      @selection-change="handleSelectionChange"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeMount } from 'vue'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import { searchAssetsApi } from '@/modules/asset/asset-api'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'

defineOptions({
  name: 'AssetSelectionContainer',
})

const { tc } = useI18n()
const preference = usePreferenceComputed()

const props = defineProps({
  sourceModuleName: { type: String, required: true },
  serviceCatalogId: { type: Number, default: undefined },
  fetchFn: { type: Function, default: undefined },
  selectable: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  hiddenColumns: {
    type: Array,
    default: () => [],
  },
  excludeItemsById: {
    type: Array,
    default: () => [],
  },
  defaultSelectedItemIds: {
    type: Array,
    default: () => [],
  },
  isConsumableAssetSupported: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['selection-change', 'asset-sub-module-change'])

const assetModuleName = ref(Constants.ASSET_HARDWARE)

const assetModuleOptions = computed(() => [
  ...((preference.myAllowedModules?.value || []).indexOf('asset.hardware_software_asset') >= 0
    ? [
        {
          text: tc(Constants.ASSET_HARDWARE),
          key: Constants.ASSET_HARDWARE,
        },
        {
          text: tc(Constants.ASSET_SOFTWARE),
          key: Constants.ASSET_SOFTWARE,
        },
      ]
    : []),
  ...((preference.myAllowedModules?.value || []).indexOf('asset.non_it_asset') >= 0
    ? [
        {
          text: tc(Constants.ASSET_NON_IT),
          key: Constants.ASSET_NON_IT,
        },
      ]
    : []),
  ...((preference.myAllowedModules?.value || []).indexOf('asset.consumable_asset') >= 0 &&
  props.isConsumableAssetSupported
    ? [
        {
          text: tc(Constants.ASSET_CONSUMABLE),
          key: Constants.ASSET_CONSUMABLE,
        },
      ]
    : []),
])

watch(assetModuleName, (newValue, preValue) => {
  if (newValue !== preValue) {
    emit('selection-change', [])
    emit('asset-sub-module-change', newValue)
  }
})

onBeforeMount(() => {
  emit('asset-sub-module-change', assetModuleName.value)
})

const fetchAssetFn = (module, criterias, limit, offset) => {
  if (props.fetchFn) {
    return props.fetchFn(module, criterias, limit, offset)
  }
  return searchAssetsApi(assetModuleName.value, criterias, limit, offset)
}

const handleSelectionChange = (items) => {
  emit('selection-change', items)
  emit('asset-sub-module-change', assetModuleName.value)
}
</script>
