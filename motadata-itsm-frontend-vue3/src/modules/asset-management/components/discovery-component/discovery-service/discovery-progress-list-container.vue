<template>
  <FlotoCrudContainer as-table :fetch-fn="getDiscoveryProgress" :columns="tableColumns" class="h-full">
    <template v-slot:add-controls="{ refreshList }">
      <MRow class="mb-4" :gutter="0">
        <MCol class="flex justify-start">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search')"
            @enterKey="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form> </template>
    <template v-slot:name="{ item }">
      <td class="text-ellipsis">
        {{ item.name }}
      </td>
    </template>
    <template v-slot:networkScanType="{ item }">
      <td class="text-ellipsis">
        {{ __tc(item.networkScanType) }}
      </td>
    </template>
    <template v-slot:networkScanSubmittedBy="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.networkScanSubmittedBy" disabled />
      </td>
    </template>
    <template v-slot:networkScanStartDate="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.networkScanStartDate, undefined, true) }}
      </td>
    </template>
    <template v-slot:networkScanEndDate="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.networkScanEndDate, undefined, true) }}
      </td>
    </template>
    <template v-slot:status="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.status) }}
      </td>
    </template>
    <template v-slot:scanPurpose="{ item }">
      <td class="text-ellipsis">
        {{ __tc(item.scanPurpose) }}
      </td>
    </template>
    <template v-slot:actions="{ item }">
      <td>
        <div class="flex justify-left items-center">
          <FlotoDrawer
            :open="currentSelectedItemId === item.id"
            class="flex"
            width="75%"
            @hide="currentSelectedItemId = null"
          >
            <template v-slot:title>
              {{ t('history_of_name', { name: item.networkName }) }}
            </template>
            <template v-slot:trigger>
              <MButton
                variant="default"
                size="small"
                class="mr-2"
                @click="currentSelectedItemId = item.id"
              >
                {{ t('view_history') }}
              </MButton>
            </template>
            <ProgressHistory :item="item" :asset-ci-title="assetCiTitleValue" />
            <template v-slot:actions="{ hide }">
              <HistoryDownloadButton
                :attachments="item.report"
                :discovery-process-data-id="item.id"
              />

              <MButton variant="default" @click="hide">
                {{ t('done') }}
              </MButton>
            </template>
          </FlotoDrawer>
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { getDiscoveryProgressApi } from '@/modules/asset-management/api/discovery-progress-api'
import ProgressHistory from './progress-history.vue'
import HistoryDownloadButton from './history-download-button.vue'
import { assetCiTitle } from '../../../helpers/asset-ci-label'
import datetime from '@/filters/datetime.js'

defineOptions({ name: 'DiscoveryProgressListContainer' })

const { t, tc, __tc } = useI18n()
const { availableModules } = useLicenseComputed()

const props = defineProps({
  status: { type: String, required: true },
  parentId: { type: Number, default: undefined },
})

const currentSelectedItemId = ref(null)
const searchTerm = ref('')

const hasAssetModule = computed(() => {
  return availableModules.value.indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return availableModules.value.indexOf(Constants.CMDB) >= 0
})

const assetCiTitleValue = computed(() => {
  return assetCiTitle(hasAssetModule.value, hasCmdbModule.value)
})

const tableColumns = computed(() => {
  return [
    {
      name: t('scan_name'),
      key: 'networkName',
    },
    {
      name: t('scan_type'),
      key: 'networkScanType',
    },
    {
      name: t('start_date'),
      key: 'networkScanStartDate',
    },
    {
      name: t('end_date'),
      key: 'networkScanEndDate',
    },
    {
      name: t('submitted_by'),
      key: 'networkScanSubmittedBy',
    },
    {
      name: `${tc('status')}`,
      key: 'status',
    },
    {
      name: `${t('total_title', { title: assetCiTitleValue.value })}`,
      key: 'totalAssets',
    },
    {
      name: `${t('pingable_title', { title: assetCiTitleValue.value })}`,
      key: 'pingableAssets',
    },
    {
      name: `${t('discovered_title', { title: assetCiTitleValue.value })}`,
      key: 'discoveredAssets',
    },
    {
      name: `${tc('not_discovered_title', { title: assetCiTitleValue.value })}`,
      key: 'notDiscoveredAssets',
    },
    {
      name: `${tc('type')}`,
      key: 'scanPurpose',
    },
    {
      name: `${tc('action', 2)}`,
      key: 'actions',
      width: '150px',
    },
  ]
})

function getDiscoveryProgress(limit, offset) {
  const filters = {}
  if (searchTerm.value) {
    filters.name = searchTerm.value
  }
  let statuses = []
  if (props.status === 'running') {
    statuses = ['running']
  }
  if (props.status === 'pending') {
    statuses = ['pending']
  }
  if (props.status === 'completed') {
    statuses = ['scheduled', 'completed', 'stopped', 'failed']
  }
  return getDiscoveryProgressApi(
    {
      ...filters,
      statuses,
      pollerId: props.parentId > 0 ? [props.parentId] : [0],
    },
    limit,
    offset
  )
}
</script>
