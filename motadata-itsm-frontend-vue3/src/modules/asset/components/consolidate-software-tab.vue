<template>
  <AssetSelectionList
    ref="list"
    :disabled="disabled"
    :module-name="moduleName"
    :fetch-fn="fetchAssetFn"
    searchable
    :show-no-data="true"
    :has-actions="!disabled"
    :card-hidden-columns="cardHiddenColumns"
    compact-toolbar
    card-view
    view-mode-storage-key="consolidate-software-view-mode"
  >
    <!-- The reference gives this tab a plain search box, not the saved-search
         selector the standalone asset lists carry. -->
    <template #search-selector><span /></template>
    <template #no-data>
      <DetailEmptyState
        icon="software-asset"
        :title="t('no_consolidated_software_found')"
        :subtitle="t('no_consolidated_software_found_subtitle')"
      />
    </template>
    <template v-if="!disabled" v-slot:action="{ item, stickAction, unstickAction }">
      <FlotoDeleteBtn
        :message="t('confirm_unconsolidate_item', { item: tc(moduleName) })"
        @trigger="stickAction"
        @cancel="unstickAction"
        @confirm="handleUnconsolidate(item)"
      >
        <MTooltip>
          <template v-slot:trigger>
            <MButton
              variant="outline"
              shape="circle"
              :shadow="false"
              :aria-label="t('unconsolidate')"
            >
              <MIcon name="unlink" size="sm" />
            </MButton>
          </template>
          {{ t('unconsolidate') }}
        </MTooltip>
      </FlotoDeleteBtn>
    </template>
  </AssetSelectionList>
</template>

<script setup>
import { ref } from 'vue'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { transformSearchCriteriaForServer } from '@/data/search'
import { searchAssetsApi, updateApi } from '@/modules/asset/asset-api'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

defineOptions({ name: 'ConsolidateSoftwareTab' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

const list = ref(null)
const moduleName = Constants.ASSET_SOFTWARE

// The reference's consolidated CARD carries six facts; Created Date is not one
// of them. The table keeps it.
const cardHiddenColumns = ['createdTime']

const fetchAssetFn = (moduleName, criterias, limit, offset) => {
  const q = transformSearchCriteriaForServer(moduleName, {
    operator: { value: 'equal' },
    paramName: 'parentAssetId',
    value: props.resourceId,
    valueType: 'long',
    paramType: 'db',
  })
  criterias.quals.push(q)
  return searchAssetsApi(moduleName, criterias, limit, offset)
}

const handleUnconsolidate = (item) => {
  updateApi(moduleName, {
    id: item.id,
    parentAssetId: 0,
    type: item.type,
  }).then(() => {
    list.value.refresh()
  })
}
</script>
