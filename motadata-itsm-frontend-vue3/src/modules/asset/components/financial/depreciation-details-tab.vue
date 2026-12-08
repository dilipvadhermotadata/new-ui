<template>
  <FlotoContentLoader :loading="loading">
    <MRow v-if="!disabled && !tableOnly">
      <MCol class="flex justify-end mb-2">
        <AssetDepreciationDrawer
          :module-name="moduleName"
          :resource="resource"
          :resource-id="resourceId"
          :default-data="assetDepreciationInfo"
          use-icon
          @refresh="refresh"
        />
      </MCol>
    </MRow>
    <AssetDepreciationDetails
      v-if="!tableOnly"
      :asset-depreciation-info="assetDepreciationInfo"
      :cost-info="costInfo"
    />
    <div class="flex flex-col flex-1 mt-2">
      <MRow>
        <MCol class="flex justify-end mt-2 mb-2">
          <MDropdown
            :options="filterOptions"
            :model-value="filterType"
            @change="handleFilterChange($event)"
          >
            <template v-slot:trigger>
              <MButton variant="neutral-lighter" class="flex items-center pr-0">
                {{ filterType ? (filterOptions.find((o) => o.key === filterType) || {}).text : '' }}
                <MIcon name="filter" size="lg" />
              </MButton>
            </template>
          </MDropdown>
          <ExportButton
            v-if="showDownloadButton"
            :button-text="$t('download')"
            class="mx-1"
            :header="`${$t('download')}`"
            :file-name="tc(exportModuleName, 2)"
            allow-pdf
            :options="[
              { text: $t('pdf'), value: 'pdf' },
              { text: $t('excel'), value: 'excel' },
              { text: $t('csv'), value: 'csv' },
            ]"
            :default-data="{ exportFormat: 'pdf' }"
            :download-fn="handleDownloadAssetDepreciationDetails"
          />
        </MCol>
      </MRow>
      <PaginatedCrud
        :key="renderCount"
        ref="list"
        as-table
        prepend-new-item
        :scrollable="false"
        :fetch-fn="fetchFnTableList"
        :columns="tableColumns"
        :show-no-data="true"
      >
        <template v-slot:add-controls>
          <span />
        </template>
        <template v-slot:form>
          <span />
        </template>
        <template v-slot:amount="{ item }">
          <td class="text-ellipsis">
            <div v-if="item.amount" class="flex">
              {{ formatCurrency(item.amount, item.currencyId, 'code') }}
            </div>
            <div v-else>---</div>
          </td>
        </template>
        <template v-slot:accumulatedAmount="{ item }">
          <td class="text-ellipsis">
            <div v-if="item.accumulatedAmount" class="flex">
              {{ formatCurrency(item.accumulatedAmount, item.currencyId, 'code') }}
            </div>
            <div v-else>---</div>
          </td>
        </template>
        <template v-slot:bookValue="{ item }">
          <td class="text-ellipsis">
            <div v-if="item.bookValue" class="flex">
              {{ formatCurrency(item.bookValue, item.currencyId, 'code') }}
            </div>
            <div v-else>---</div>
          </td>
        </template>
      </PaginatedCrud>
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PaginatedCrud from '@components/paginated-crud.vue'
import { useOrganizationComputed } from '@/state/organization/helpers'
import {
  getAssetDepreciationInfoApi,
  assetDepreciationTableApi,
  downloadDepreciationApi,
} from '../../asset-api'
import AssetDepreciationDetails from './asset-depreciation-details.vue'
import AssetDepreciationDrawer from './asset-depreciation-drawer.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import { getEncryptedPassword } from '@utils/password'
import { transformSearchCriteriasForServer } from '@data/search'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
defineOptions({ name: 'DepreciationDetailsTab' })
const { t, tc } = useI18n()

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  costInfo: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
  // Embedded in the Financials "Log" drawer, where the summary and the
  // configure action already live on the tab behind it.
  tableOnly: { type: Boolean, default: false },
})

const { formatCurrency } = useCurrencyFormatter()
const { organization } = useOrganizationComputed()

const exportModuleName = ref('asset_depreciation')
const filterOptions = ref([
  { text: `${t('monthly')}`, key: 'month' },
  { text: `${t('annually')}`, key: 'year' },
])

const loading = ref(false)
const assetDepreciationInfo = ref({})
const filterType = ref('month')
const renderCount = ref(1)
const showDownloadButton = ref(false)

const tableColumns = computed(() => [
  {
    name: filterType.value === 'month' ? `${tc('months')}/${tc('years')}` : `${tc('years')}`,
    key: 'depreciationDate',
  },
  { name: `${tc('depreciation')}`, key: 'amount' },
  { name: `${t('accumulated_depreciation')}`, key: 'accumulatedAmount' },
  { name: `${t('book_value')}`, key: 'bookValue' },
  { name: `${t('remaining_life')}`, key: 'remainingLife' },
])

const defaultSelectedColumns = computed(() => tableColumns.value.map((c) => c.key))

function getAssetDepreciationInfo() {
  return getAssetDepreciationInfoApi(props.moduleName, props.resourceId, {
    archived: props.resource.archived,
  })
    .then((data) => {
      assetDepreciationInfo.value = {
        depreciationDerivation: 'product_level',
        depreciationMethod: null,
        depreciationType: 'useful_life',
        ...data,
        id: data.id,
        acquitionTime: props.resource.acquitionTime,
      }
      loading.value = false
    })
    .catch(() => {
      assetDepreciationInfo.value = {
        depreciationDerivation: 'product_level',
        acquitionTime: props.resource.acquitionTime,
      }
      loading.value = false
    })
}

function handleFilterChange(option) {
  filterType.value = option.key
  nextTick(() => {
    renderCount.value += 1
  })
}

function fetchFnTableList(limit, offset) {
  return assetDepreciationTableApi(props.moduleName, props.resourceId, {
    scheduleType: filterType.value,
    archived: props.resource.archived,
  }).then((data) => {
    showDownloadButton.value = (data || []).length > 0
    return data
  })
}

function refresh() {
  getAssetDepreciationInfo()
  nextTick(() => {
    renderCount.value += 1
  })
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(organization.value?.attachmentPassword)
  return data.enabled ? availableAttachmentPassword : ''
}

function handleDownloadAssetDepreciationDetails(data) {
  const requestData = {}
  requestData.model = props.moduleName
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.value.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.qualification = transformSearchCriteriasForServer(props.moduleName, [
    { operator: { value: 'in' }, paramName: 'id', value: [props.resourceId], valueType: 'long' },
    ...(props.resource.archived
      ? [
          { operator: { value: 'equal' }, paramName: 'removed', value: true, valueType: 'boolean' },
          {
            operator: { value: 'equal' },
            paramName: 'removed',
            value: false,
            valueType: 'boolean',
          },
        ]
      : []),
  ])
  requestData.columns = requestedColumns
  requestData.type = 'AssetDepreciationDownloadDataRest'
  requestData.assetDepreciationScheduleType = filterType.value
  return downloadDepreciationApi(exportModuleName.value, requestData).catch((e) => e)
}

onMounted(() => {
  getAssetDepreciationInfo()
})
</script>
