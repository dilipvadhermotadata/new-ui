<template>
  <div class="flex flex-col flex-1">
    <MRow>
      <MCol class="flex items-center">
        <h6 class="px-1 font-semibold text-primary mb-0">
          {{ tc('allocation') }}
        </h6>
      </MCol>
      <MCol class="flex items-center justify-end gap-3">
        <ViewModeToggle v-model="viewMode" storage-key="software-license-allocation-view-mode" />
        <DetailTabDownloadButton
          v-if="hasRows"
          class="mr-2"
          :parent-model="constants.SOFTWARE_LICENSE"
          :detail-tab="DETAIL_TAB_DOWNLOAD.LICENSE_ASSET_ALLOCATION"
          :resource="resource"
          :tab-label="tc('allocation')"
        />
        <MButton variant="primary" @click="isAddDrawerOpen = true">{{ t('allocate') }}</MButton>
      </MCol>
    </MRow>
    <AssetSelectionList
      ref="list"
      :disabled="disabled"
      :fetch-fn="fetchAllocatedAssetFn"
      :module-name="moduleName"
      searchable
      hide-search-selector
      :show-no-data="true"
      :has-actions="!disabled"
      card-view
      :view-mode="viewMode"
    >
      <template #search-selector><span /></template>
      <template #no-data>
        <DetailEmptyState
          icon="hardware-asset"
          :title="t('no_allocations_found')"
          :subtitle="t('no_allocations_found_subtitle')"
        />
      </template>
      <template v-if="!disabled" #action="{ item, stickAction, unstickAction }">
        <FlotoDeleteBtn
          :message="t('confirm_deallocate_item', { item: tc(moduleName) })"
          @trigger="stickAction"
          @cancel="unstickAction"
          @confirm="handleDeallocate(item)"
        >
          <MTooltip>
            <template #trigger>
              <MIcon name="unlink" size="lg" />
            </template>
            {{ t('deallocate') }}
          </MTooltip>
        </FlotoDeleteBtn>
      </template>
    </AssetSelectionList>

    <FlotoDrawer width="55%" :open="isAddDrawerOpen" class="flex" @hide="handleAddDrawerHide">
      <template #title>{{ t('allocate') }}</template>
      <template #trigger><span /></template>
      <AssetSelectionList
        ref="assetList"
        :module-name="moduleName"
        searchable
        selectable
        hide-search-selector
        :fetch-fn="getAgentBasedAssets"
        :has-actions="false"
        :exclude-items-by-id="resource.allocatedAssetIds || []"
        @selection-change="selectionChange"
      >
        <template #search-selector>
          <MRow class="items-center">
            <MCol class="flex items-center">
              <h4 class="font-normal inline-block mb-0 mr-2">
                {{ tc(moduleName, 2) }}
              </h4>
              <FlotoScrollDropdown
                v-model="selectedSearch"
                avoid-keyboard-navigation
                class="header-selector search-selector"
                :options="selectorOptions"
                @update:model-value="refresh"
              >
                <template #trigger="{ toggle }">
                  <div
                    class="inline-block text-neutral cursor-pointer md-text-base font-normal"
                    @click="toggle"
                  >
                    {{ (selectorOptions.find((o) => o.key === selectedSearch) || {}).text }}
                    <MIcon name="chevron-down" class="ml-1" />
                  </div>
                </template>
                <template #menu-item="{ item, selectItem }">
                  <a href="javascript:;" class="item-link flex-1" @click.stop="selectItem(item)">{{
                    item.text
                  }}</a>
                </template>
              </FlotoScrollDropdown>
            </MCol>
          </MRow>
        </template>
      </AssetSelectionList>
      <template #actions="{ hide }">
        <MButton
          :loading="processing"
          :disabled="!selectedItems.length"
          variant="primary"
          class="mr-2"
          @click="handleAddAction"
          >{{ t('add') }}</MButton
        >
        <MButton variant="default" @click="hide">{{ t('cancel') }}</MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import ViewModeToggle from '@/components/view-mode-toggle.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import DetailTabDownloadButton from '@/components/export/detail-tab-download-button.vue'
import { DETAIL_TAB_DOWNLOAD } from '@/components/export/detail-tab-download-types'
import { useDetailTabRows, hasSearchCriteria } from '@/components/export/use-detail-tab-rows'
import { transformSearchCriteriaForServer } from '@/data/search'
import { searchAssetsApi } from '@/modules/asset/asset-api'
import { getAgentBasedAssetsApi } from '../software-license-api'
import constants from '@/constants'

defineOptions({ name: 'AllocatedAssetTab' })

const props = defineProps({
  resource: { type: Object, required: true },
  updateApi: { type: Function, required: true },
  resourceId: { type: Number, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc, __t } = useI18n()

const list = ref(null)
const assetList = ref(null)
const moduleName = constants.ASSET_HARDWARE
const selectedItems = ref([])
const isAddDrawerOpen = ref(false)
const viewMode = ref('list')

// The detail header's Allocate button opens this drawer through the tab ref.
defineExpose({ openAllocate: () => (isAddDrawerOpen.value = true) })
const { hasRows, trackRows } = useDetailTabRows()
const processing = ref(false)
const selectorOptions = ref([
  { text: __t('all_assets'), key: 'all_assets' },
  {
    text: __t('assets_with_software_installed'),
    key: 'assets_with_software_installed',
  },
])
const selectedSearch = ref((selectorOptions.value[0] || {}).key)

function refresh() {
  assetList.value && assetList.value.refresh()
}

function getAgentBasedAssets(moduleNameArg, criterias, limit, offset) {
  return getAgentBasedAssetsApi(
    props.resourceId,
    criterias,
    limit,
    offset,
    selectedSearch.value ? { isGetAllAssets: selectedSearch.value === 'all_assets' } : {}
  )
}

function fetchAllocatedAssetFn(_, criterias, limit, offset) {
  // Trustworthy only because asset-list.vue:1116 cloneDeeps its criteria per fetch, so the id
  // qual pushed below never comes back as a phantom search term.
  const filtered = hasSearchCriteria(criterias)
  const q = transformSearchCriteriaForServer(moduleName, {
    operator: { value: 'in' },
    paramName: 'id',
    value: props.resource.allocatedAssetIds || [],
    valueType: 'long',
    paramType: 'db',
  })
  criterias.quals.push(q)
  return searchAssetsApi(moduleName, criterias, limit, offset).then((data) =>
    trackRows(data, { filtered })
  )
}

function handleDeallocate(item) {
  const reqestData = {
    allocatedAssetIds: (props.resource.allocatedAssetIds || []).filter((i) => i !== item.id),
  }
  props.updateApi(reqestData).then(() => {
    list.value && list.value.refresh()
  })
}

function selectionChange(items) {
  selectedItems.value = items
}

function handleAddDrawerHide() {
  setTimeout(() => {
    isAddDrawerOpen.value = false
    selectedSearch.value = (selectorOptions.value[0] || {}).key
  }, 400)
}

function handleAddAction() {
  if (processing.value) {
    return Promise.resolve({})
  }
  processing.value = true
  const selectedItemIds = selectedItems.value.map((i) => i.id)
  const reqestData = {
    allocatedAssetIds: [...(props.resource.allocatedAssetIds || []), ...(selectedItemIds || [])],
  }
  return props
    .updateApi(reqestData)
    .then(() => {
      handleAddDrawerHide()
      list.value && list.value.refresh()
    })
    .finally(() => {
      setTimeout(() => {
        processing.value = false
      }, 450)
    })
}
</script>
