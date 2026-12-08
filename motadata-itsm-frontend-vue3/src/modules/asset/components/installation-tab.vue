<template>
  <AssetSelectionList
    ref="list"
    :disabled="disabled"
    :module-name="constants.ASSET_HARDWARE"
    :fetch-fn="fetchAssetFn"
    searchable
    :show-no-data="true"
    :has-actions="false"
    :no-height="false"
    :card-hidden-columns="cardHiddenColumns"
    compact-toolbar
    card-view
    view-mode-storage-key="asset-installation-view-mode"
  >
    <template #search-selector>
      <MRow v-if="hasRows" class="items-center">
        <MCol class="flex justify-end">
          <DetailTabDownloadButton
            :parent-model="constants.ASSET_SOFTWARE"
            :detail-tab="DETAIL_TAB_DOWNLOAD.SW_ASSET_INSTALLATION"
            :resource="resource"
            :tab-label="tc('installation')"
          />
        </MCol>
      </MRow>
      <span v-else />
    </template>
    <template #no-data>
      <DetailEmptyState
        icon="hardware-asset"
        :title="t('no_installations_found')"
        :subtitle="t('no_installations_found_subtitle')"
      />
    </template>
  </AssetSelectionList>
</template>

<script setup>
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import DetailTabDownloadButton from '@/components/export/detail-tab-download-button.vue'
import { DETAIL_TAB_DOWNLOAD } from '@/components/export/detail-tab-download-types'
import { useDetailTabRows, hasSearchCriteria } from '@/components/export/use-detail-tab-rows'
import { searchAssetInstallationApi } from '@/modules/asset/asset-api'
import { useI18n } from '@/composables/useI18n'
import constants from '@constants'

defineOptions({ name: 'InstallationTab', inheritAttrs: false })

const { t, tc } = useI18n()

const props = defineProps({
  resourceId: { type: Number, required: true },
  // The parent software asset — the download qualifies on this record, not on the listed assets.
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const { hasRows, trackRows } = useDetailTabRows()

// The reference's installation CARD carries six facts; Host Name duplicates the
// card title and Created Date is not one of them. The table keeps both.
const cardHiddenColumns = ['hostName', 'createdTime']

const fetchAssetFn = (_, criterias, limit, offset) => {
  // asset-list.vue:1116 cloneDeeps its criteria per fetch, and nothing here mutates it, so the
  // search-bar quals are the only ones that can show up.
  const filtered = hasSearchCriteria(criterias)
  return searchAssetInstallationApi(props.resourceId, criterias, limit, offset).then((data) =>
    trackRows(data, { filtered })
  )
}
</script>
