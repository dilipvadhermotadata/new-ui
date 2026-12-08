<template>
  <div class="flex h-100 flex-col flex-1">
    <AutoRefreshProvider
      :key="moduleName"
      :module-name="moduleName"
      @timer-count-change="timerCounter = $event"
    >
      <FlotoCrudContainer
        ref="crudContainerRef"
        allow-keyboard-navigation
        :fetch-fn="fetchData"
        :update-fn="updateItem"
        :delete-fn="deleteFn"
        :create-fn="createFn"
        :show-no-data="false"
        :immediate="dashboardModuleName !== null"
        :module-name="moduleName"
        :resource-name="tc('endpoint', 2)"
        :page="currentPage"
        :restore-through-refresh="searchTitle === null"
        class="h-100 resource-list-table-layout"
        default-sort="createdTime"
        @select-item="handleItemSelected"
        @pageChange="bulkUpdateErrors = null"
        @items-received="handleNewItemsReceived"
      >
        <template #add-controls="{ refreshList, items, sortedColumn }">
          <FlotoPageHeader :use-padding="true" :back-link="backLink">
            <template #title>{{ tc('endpoint', 2) }}</template>
            <template #title-append>
              <FlotoSearchSelector
                v-if="searchTitle === null"
                :module-name="moduleName"
                allow-pin
                persist-search
                @change="handleSearchChange($event, refreshList)"
              />
              <div v-else class="inline-block ml-4 text-neutral cursor-pointer md-text-base flex-1">
                {{ searchTitle }}
              </div>
            </template>
            <template #after-title>
              <span v-if="timerCounter" class="flex">
                {{ tc('auto_refresh_timer') }}
                <CallTimer
                  :key="resetTimerCount"
                  class="mx-1"
                  type="decrement"
                  :start-time="timerCounter"
                />
              </span>
              <ExportDrawer
                v-if="
                  items.length > 0 && !isArchivedQualExistFn(currentSelectedSearch.qualifications)
                "
                :module-name="Constants.COMPUTER"
                :title="t('endpoint', 2)"
                :default-selected-columns="defaultSelectedColumns"
                :create-fn="(data) => handleExportSubmit(data, sortedColumn)"
                :supported-data-fn="getSupportedData"
              >
                <template #trigger="{ open }">
                  <MButton
                    shape="circle"
                    variant="neutral-lighter"
                    class="mx-1"
                    :shadow="false"
                    @click="open"
                  >
                    <MTooltip>
                      <template #trigger>
                        <MIcon name="file-export" size="md" />
                      </template>
                      {{ t('export') }}
                    </MTooltip>
                  </MButton>
                </template>
              </ExportDrawer>
              <ExportButton
                v-if="
                  items.length > 0 && !isArchivedQualExistFn(currentSelectedSearch.qualifications)
                "
                :button-text="t('download')"
                :header="`${t('download')}`"
                :file-name="tc(moduleName, 2)"
                :options="[
                  { text: t('excel'), value: 'excel' },
                  { text: t('csv'), value: 'csv' },
                ]"
                :default-data="{ exportFormat: 'excel' }"
                :download-fn="(data) => handleDownload(data, sortedColumn)"
              >
                <template #trigger>
                  <MTooltip>
                    <template #trigger>
                      <MButton
                        shape="circle"
                        variant="neutral-lighter"
                        class="mx-1"
                        :shadow="false"
                      >
                        <MIcon name="download" size="md" />
                      </MButton>
                    </template>
                    {{ tc('download') }}
                  </MTooltip>
                </template>
              </ExportButton>
              <MTooltip>
                <template #trigger>
                  <MButton
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    class="mx-1"
                    @click="refreshList"
                  >
                    <MIcon id="refresh-btn" name="sync" size="md" />
                  </MButton>
                </template>
                {{ t('refresh') }}
              </MTooltip>
              <ColumnSelector
                class="mx-1"
                v-model="columns"
                :column-order="orderedColumns"
                :available-columns="allAvailableColumns"
                @change="($event) => updateColumnPreferences($event, refreshList)"
              />
              <ListPageActionMenu :module-name="moduleName" :items="items" @refresh="refreshList" />
            </template>
          </FlotoPageHeader>
          <MRow>
            <MCol v-if="!dashboardModuleName" class="mb-2 mx-2">
              <FlotoSearchBar
                :module-name="moduleName"
                :allow-keywords="false"
                :persist-criteria="true"
                :prevent-supported-api="true"
                :default-value="currentSelectedSearch.qualifications"
                @change="refreshList"
              />
            </MCol>
          </MRow>
        </template>

        <template #form><span /></template>

        <template #before-list>
          <MRow v-if="bulkUpdateErrors?.length" :gutter="0" class="!mb-4">
            <MCol :size="12">
              <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
                <span class="ml-3 text-secondary-red">
                  {{
                    t('bulk_update_error', { resource: tc('endpoints', bulkUpdateErrors.length) })
                  }}
                </span>
                <BulkUpdateErrorDrawer :module-name="Constants.AGENT" :errors="bulkUpdateErrors">
                  <b
                    class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                    style="text-decoration: underline"
                  >
                    <span>{{ t('view_error_details') }}</span>
                    <MIcon name="chevron-right" class="ml-1" />
                  </b>
                </BulkUpdateErrorDrawer>
                <template #close-btn>
                  <MIcon name="times" @click="bulkUpdateErrors = null" />
                </template>
              </MAlert>
            </MCol>
          </MRow>
        </template>

        <template #bulk-actions="slotData">
          <BulkActions
            v-bind="slotData"
            :module-name="Constants.COMPUTER"
            allow-scan-reboot
            show-note
            @bulk-action-error="handleBulkUpdateErrors"
          />
        </template>

        <template #list-items="listSlotData">
          <div class="w-full flex flex-col flex-1">
            <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
              <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
                <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                  <FlotoScrollView class="h-full">
                    <div
                      class="flex flex-col min-w-0"
                      :class="{ 'flex-1 h-full': listSlotData.items.length === 0 }"
                    >
                      <ListTable
                        v-if="listSlotData.items.length >= 0"
                        :key="`${columns.length}`"
                        :shrink-table="false"
                        :selectable="selectable"
                        :resource-name="tc(moduleName)"
                        :columns="columns"
                        view="list"
                        show-no-data
                        v-bind="listSlotData"
                        @update="listSlotData.update"
                        @item-click="listSlotData.activateItem"
                      >
                        <template #row="rowSlotData">
                          <TableRow
                            v-bind="rowSlotData"
                            :remote-office-list="remoteOfficeList"
                            :poller-list="pollerList"
                            :module-name="moduleName"
                          />
                        </template>
                      </ListTable>
                    </div>
                  </FlotoScrollView>
                </FlotoFixedView>
              </MCol>
            </MRow>
          </div>
        </template>
      </FlotoCrudContainer>
    </AutoRefreshProvider>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { restoredPageFrom } from '@utils/restored-page'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import ColumnSelector from '@components/crud/column-selector.vue'
import ListTable from '@components/table/list-table.vue'
import TableRow from '../components/list-table-row.vue'
import { searchComputerApi } from '@modules/computer/computer-api'
import {
  getAgentSettingApi,
  getDiscoverPollerConfigApi,
} from '@modules/asset-management/api/discovery-agents-api'
import { getRemoteOfficesApi } from '@modules/patch-management/api/remote-office-api'
import { usePageComputed, usePageMethods } from '@state/page/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { transformSearchCriteriasForServer, isArchivedQualExist } from '@data/search'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import ExportDrawer from '@components/export/export-drawer.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import BulkActions from '@modules/patch-management/components/bulk-actions.vue'
import BulkUpdateErrorDrawer from '@modules/remote-deployment/components/bulk-update-error-drawer.vue'
import { exportDataApi, getExportAvailableColumnsApi } from '@modules/ticket/ticket-api'
import { downloadApi } from '@modules/reports/reports-api'
import { getEncryptedPassword } from '@utils/password'
import { useModulesStore } from '@/state/modulesStore'
import { useLicenseComputed } from '@/state/license/helpers'
import AutoRefreshProvider from '@components/providers/auto-refresh-provider.vue'
import CallTimer from '@/components/call-timer.vue'
import ListPageActionMenu from '@/modules/vulnerability/components/list-page-actions-menu.vue'
import Bus from '@/utils/emitter'

defineOptions({ name: 'ComputerListPage' })

const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
  deleteFn: { type: Function, default: undefined },
  createFn: { type: Function, default: undefined },
  selectable: { type: Boolean, default: true },
})

const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()
const { t, tc, __t, __tc } = useI18n()
const crudContainerRef = ref(null)
const parentModuleName = Constants.AGENT
const moduleName = props.dashboardModuleName || route.params.configType
const loading = ref(true)
const columns = ref([])
const orderedColumns = ref([])
const sortableColumnOptions = ref([])
const allAvailableColumns = ref([])
const remoteOfficeList = ref([])
const pollerList = ref([])
const currentPage = ref(1)
const bulkUpdateErrors = ref(null)
const optForMoreSecureCommunication = ref(false)
const currentView = ref('list')
const timerCounter = ref(0)
const resetTimerCount = ref(1)
const { availableModules } = useLicenseComputed()
const disallowedColumns = computed(() => {
  const cols = []
  if (availableModules.value.indexOf(Constants.ASSET) === -1) {
    cols.push('assetId')
  }
  if (availableModules.value.indexOf(Constants.CMDB) === -1) {
    cols.push('ciId')
  }
  return cols
})
// Pinia helpers
const pageComputed = usePageComputed()
const pageMethods = usePageMethods()
const preferenceComputed = usePreferenceComputed()
const preferenceMethods = usePreferenceMethods()

const { defaultListingColumns, preferences, attachmentPassword, defaultLayout } = preferenceComputed

const isArchivedQualExistFn = isArchivedQualExist

const currentSelectedSearch = computed(() => {
  const getter = pageComputed[`${moduleName}SelectedSearch`]
  return getter?.() || {}
})

const searchCriterias = computed(() => {
  const getter = pageComputed[`${moduleName}SearchCriterias`]
  return getter?.() || []
})

const isSearchDirty = computed(() => {
  const getter = pageComputed[`${moduleName}SearchDirty`]
  return !!getter?.()
})

const listSize = computed(() => ({ size: 12 }))
const previewSize = computed(() => ({ size: 0 }))

const agentPageData = computed(() => {
  const getter = pageComputed[`${moduleName}PageData`]
  return getter?.() || {}
})

currentPage.value = restoredPageFrom(agentPageData.value)

const filteredAvailableColumnsForTable = computed(() =>
  getAvailableColumnsForTable(moduleName, disallowedColumns.value)
)
const defaultSelectedColumns = computed(() => columns.value.map((c) => c.key))

const getAgentServerCommunicaionPrefereces = () => {
  return getAgentSettingApi().then((response) => {
    optForMoreSecureCommunication.value = response.optForMoreSecureCommunication
    loading.value = false
  })
}

function updateColumnPreferences(value, refreshFn) {
  const columns = value.map((v) => v.key)
  preferenceMethods.updateModulePreference({ moduleName, columns }).then(() => refreshFn())
}

function changeOrderedColumns() {
  orderedColumns.value = Object.freeze(defaultListingColumns.value(moduleName))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

function prepareAvailableColumns() {
  allAvailableColumns.value = Object.freeze(filteredAvailableColumnsForTable.value)
  sortableColumnOptions.value = Object.freeze(
    allAvailableColumns.value.filter((c) => c.sortable).map((c) => ({ text: c.name, key: c.key }))
  )
}

function handleBulkUpdateErrors(errors) {
  bulkUpdateErrors.value = errors
}

function handleNewItemsReceived(items) {
  setItemIds(items.map(({ id }) => id))
}

function setItemIds(ids) {
  if (pageMethods[`${moduleName}SetListIds`]) {
    pageMethods[`${moduleName}SetListIds`](ids)
  }
}

function handleSearchChange(search, refreshList) {
  refreshList()
}

function handleItemSelected(item) {
  router.push(
    modulesStore.getModuleRoute('agent', 'view', {
      params: { id: item.id, configType: moduleName },
    })
  )
}

function fetchData(limit, offset, sortedColumn) {
  const filters = {}
  const searchCriteriasForServer = transformSearchCriteriasForServer(
    parentModuleName,
    searchCriterias.value
  )
  return searchComputerApi(
    filters,
    props.defaultQualifications || searchCriteriasForServer,
    limit,
    offset,
    sortedColumn
  ).then((data) => {
    const current = offset / limit + 1
    if (pageMethods[`${moduleName}SetPageData`]) {
      pageMethods[`${moduleName}SetPageData`]({ current })
    }
    const remoteOfficeIds = data.items.map((i) => i.remoteOfficeId)
    if (remoteOfficeIds.length) {
      getRemoteOffice(remoteOfficeIds)
    }
    const pollerIds = data.items.map((i) => i.pollerId)
    if (pollerIds.length) {
      getPollers(pollerIds)
    }
    return data
  })
}

function getRemoteOffice(ids) {
  return getRemoteOfficesApi({ ids }, undefined, undefined, {
    archived: true,
  }).then((data) => {
    remoteOfficeList.value = data.items
  })
}

function getPollers(ids) {
  return getDiscoverPollerConfigApi({ ids }).then((data) => {
    pollerList.value = data.items
  })
}

function updateItem() {
  return Promise.resolve()
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

// Export columns come from endpoint_view, so the export must be submitted against the same model
const isEndpointViewExport = [
  Constants.PATCH_COMPUTERS,
  Constants.PACKAGES_COMPUTERS,
  Constants.VULN_ENDPOINT_SCOPE,
].includes(moduleName)

// Same qualification the list fetch uses, so the file honours the current search filters
function getExportQualification() {
  return (
    props.defaultQualifications ||
    transformSearchCriteriasForServer(parentModuleName, searchCriterias.value)
  )
}

function handleExportSubmit(data, sortedColumn) {
  const requestData = {}
  const exportModel = isEndpointViewExport ? Constants.ENDPOINT_VIEW : Constants.PATCH
  requestData.model = exportModel
  // The server takes the export's report model from patchType; without it the model is null
  requestData.reportDetailRest = {
    type: 'PatchReportDetailRest',
    patchType: exportModel,
  }
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = getExportQualification()
  return exportDataApi(requestData, `${__t('endpoint_export_successfully')}`)
}

function handleDownload(data, sortedColumn) {
  const requestData = {}
  requestData.model = isEndpointViewExport ? Constants.ENDPOINT_VIEW : moduleName
  if (isEndpointViewExport) {
    // Without the patchType the server cannot scope the file to in-scope endpoints
    requestData.reportDetailRest = {
      type: 'PatchReportDetailRest',
      patchType: Constants.ENDPOINT_VIEW,
    }
  }
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.value.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.columns = requestedColumns
  requestData.qualification = getExportQualification()
  return downloadApi(moduleName, requestData, sortedColumn)
}

function getSupportedData() {
  return getExportAvailableColumnsApi(Constants.PATCH, {
    patchType: isEndpointViewExport ? Constants.ENDPOINT_VIEW : moduleName,
  })
}

watch(
  () => defaultListingColumns,
  () => {
    prepareAvailableColumns()
  },
  { immediate: true }
)
watch(
  preferences,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)
watch(
  () => optForMoreSecureCommunication.value,
  () => {
    prepareAvailableColumns()
    changeOrderedColumns()
  },
  { immediate: true }
)

onMounted(async () => {
  // fetchPage already runs once at module level (useInitComputerModule via main.vue),
  // which persists across list <-> detail navigation. Re-fetching here would
  // overwrite the user's applied search filter on every back-navigation remount.
  if (route.params.qualification) {
    const searchesGetter = pageComputed[`${moduleName}Searches`]
    const allSearches = searchesGetter?.() || []
    const search = allSearches.find(
      (s) => (s.systemName || '').toLowerCase() === route.params.qualification.toLowerCase()
    )
    if (search) {
      pageMethods[`${moduleName}SelectSearch`](search)
    }
  }
  currentView.value = defaultLayout.value(moduleName)
  await getAgentServerCommunicaionPrefereces()

  // backgroundRefresh, not refresh: a background timer must never move the user
  // off the page they are reading, nor clear the rows they have selected.
  const autoRefresh = () => {
    if (crudContainerRef.value) {
      crudContainerRef.value.backgroundRefresh()
    }
    resetTimerCount.value++
  }
  Bus.on(`app:${moduleName}:list:refresh`, autoRefresh)

  onBeforeUnmount(() => {
    Bus.off(`app:${moduleName}:list:refresh`, autoRefresh)
  })
})
</script>

<style lang="less">
.item-list-header-row {
  color: var(--neutral-regular);
}

.item-list-row {
  padding-top: 1rem;
  padding-bottom: 1rem;
}
.resource-list-table-layout {
  .ant-pagination {
    display: flex;
  }
  .ant-pagination-total-text {
    flex-grow: 1;
  }
}
</style>
