<template>
  <div class="flex flex-col flex-1">
    <MRow>
      <MCol class="flex items-center">
        <h6 class="px-1 font-semibold text-primary mb-0">{{ tc('installation') }}</h6>
      </MCol>
      <MCol class="flex items-center justify-end gap-3">
        <ViewModeToggle v-model="viewMode" storage-key="software-license-installation-view-mode" />
        <MDropdown
          :options="filterOptions"
          :model-value="filterType"
          @change="handleFilterChange($event)"
        >
          <template #trigger>
            <!-- The button itself is inline-block, so the icon/label row is
                 aligned on an inner span. -->
            <MButton id="all-btn" variant="neutral-lighter" :shadow="false">
              <span class="!flex items-center !gap-2">
                <span>{{
                  filterType !== 'none'
                    ? (filterOptions.find((o) => o.key === filterType) || {}).text
                    : t('all')
                }}</span>
                <MIcon name="filter" size="sm" />
              </span>
            </MButton>
          </template>
        </MDropdown>
      </MCol>
    </MRow>
    <AssetSelectionList
      ref="list"
      disabled
      allow-bulk-action
      :selectable="filterType === 'unlicense'"
      :resource-id="resourceId"
      :module-name="constants.ASSET_HARDWARE"
      :fetch-fn="fetchAssetFn"
      searchable
      hide-search-selector
      :show-no-data="true"
      :has-actions="false"
      card-view
      :view-mode="viewMode"
      @refresh="$emit('refresh', ['allocation'])"
    >
      <template #search-selector><span /></template>
      <template #no-data>
        <DetailEmptyState
          icon="hardware-asset"
          :title="t('no_installations_found')"
          :subtitle="t('no_license_installations_found_subtitle')"
        />
      </template>
    </AssetSelectionList>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import ViewModeToggle from '@/components/view-mode-toggle.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { searchSoftwareLicenseInstallationApi } from '../software-license-api'

defineOptions({ name: 'LicenseInstallationTab' })

const props = defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: Number, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh'])
const { t, tc } = useI18n()

const list = ref(null)
const filterOptions = ref([
  { text: t('all'), key: 'none' },
  { text: `${t('asset_enum.licensed')}`, key: 'license' },
  { text: `${t('asset_enum.unlicensed')}`, key: 'unlicense' },
])
const filterType = ref('none')
const viewMode = ref('list')

function fetchAssetFn(_, criterias, limit, offset) {
  return searchSoftwareLicenseInstallationApi(props.resourceId, criterias, limit, offset, {
    filter: filterType.value,
  })
}

function handleFilterChange(option) {
  filterType.value = option.key
  queueMicrotask(() => {
    list.value && list.value.refresh()
  })
}
</script>
