<template>
  <div class="flex h-100 flex-col flex-1">
    <AutoRefreshProvider
      :key="moduleName"
      :module-name="moduleName"
      @timer-count-change="timerCounter = $event"
    >
      <FlotoCrudContainer
        ref="crudContainerRef"
        :allow-keyboard-navigation="false"
        :fetch-fn="fetchData"
        :update-fn="updateItem"
        :delete-fn="deleteFn"
        :create-fn="createFn"
        :show-no-data="false"
        :immediate="dashboardModuleName !== null"
        :module-name="moduleName"
        :resource-name="tc(moduleName)"
        :page="currentPage"
        :restore-through-refresh="searchTitle === null"
        class="h-100 resource-list-table-layout"
        @select-item="handleItemSelected"
        @pageChange="bulkUpdateErrors = null"
        @items-received="handleNewItemsReceived"
      >
        <template
          v-slot:add-controls="{
            refreshList,
            create,
            activeItem,
            activateItem,
            items,
            sortedColumn,
          }"
        >
          <FlotoPageHeader :use-padding="true" :back-link="backLink">
            <template v-slot:title>
              {{ isCi && ciType.id ? ciType.name : tc(moduleName, 2) }}
            </template>
            <template v-slot:title-append>
              <FlotoSearchSelector
                v-if="searchTitle === null"
                :module-name="moduleName"
                allow-pin
                persist-search
                v-bind="
                  isCi
                    ? {
                        'filter-fn': searchSelectorFilterFn,
                      }
                    : {}
                "
                @change="handleSearchChange($event, refreshList)"
              />
              <div v-else class="inline-block ml-4 text-neutral cursor-pointer md-text-base flex-1">
                {{ searchTitle }}
              </div>
            </template>
            <template v-slot:after-title>
              <span v-if="timerCounter" class="flex">
                {{ tc('auto_refresh_timer') }}
                <CallTimer
                  :key="resetTimerCount"
                  class="mx-1"
                  type="decrement"
                  :start-time="timerCounter"
                />
              </span>
              <GenerateBarcodeBtn
                v-if="!isCi && moduleName !== Constants.ASSET_CONSUMABLE"
                :module-name="moduleName"
                class="mx-1"
              />
              <ScanBarcodeBtn
                v-if="!isCi && moduleName !== Constants.ASSET_CONSUMABLE"
                class="mx-1"
                :module-name="moduleName"
                @submit="handleScanBarcode"
              />
              <ScanQrcodeBtn
                v-if="
                  !isCi &&
                  moduleName !== Constants.ASSET_CONSUMABLE &&
                  tenantPreferences.qrCodeSupport
                "
                class="mx-1"
                :module-name="moduleName"
                @submit="handleScanBarcode"
              />
              <ExportDrawer
                v-if="(items || []).length > 0"
                collapsible-column-selection
                :module-name="moduleName"
                :default-selected-columns="defaultSelectedColumns"
                :additional-params="{
                  childModel: moduleName,
                }"
                :create-fn="(data) => handleExportSubmit(data, sortedColumn)"
              >
                <template v-slot:trigger="{ open }">
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        variant="neutral-lighter"
                        class="text-neutral mx-1"
                        :shadow="false"
                        shape="circle"
                        :aria-label="t('export')"
                        @click="open"
                      >
                        <MIcon name="file-export" size="md" />
                      </MButton>
                    </template>
                    {{ t('export') }}
                  </MTooltip>
                </template>
              </ExportDrawer>
              <ExportButton
                v-if="(items || []).length > 0"
                :button-text="t('download')"
                class="mx-1"
                :header="`${t('download')}`"
                :file-name="moduleName === Constants.CMDB ? tc('ci') : tc(moduleName, 2)"
                :options="[
                  { text: t('excel'), value: 'excel' },
                  { text: t('csv'), value: 'csv' },
                ]"
                :default-data="{ exportFormat: 'excel' }"
                :download-fn="(data) => handleDownload(data, sortedColumn)"
              >
                <template v-slot:trigger>
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        shape="circle"
                        variant="neutral-lighter"
                        :shadow="false"
                        :aria-label="tc('download')"
                      >
                        <MIcon name="download" size="md" />
                      </MButton>
                    </template>
                    {{ tc('download') }}
                  </MTooltip>
                </template>
              </ExportButton>
              <MTooltip>
                <template v-slot:trigger>
                  <MButton
                    class="mx-1"
                    variant="neutral-lighter"
                    shape="circle"
                    :shadow="false"
                    :aria-label="t('refresh')"
                    @click="refreshList"
                  >
                    <MIcon name="sync" size="md" />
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
              <ListPageActionMenu
                :module-name="moduleName"
                :items="items"
                @refresh="refreshList"
                @bulk-update-error="handleBulkUpdateErrors"
              />
            </template>
          </FlotoPageHeader>
          <MRow>
            <MCol v-if="!dashboardModuleName" class="mb-2 mx-2">
              <FlotoSearchBar
                :module-name="moduleName"
                :persist-criteria="true"
                :default-value="currentSelectedSearch.qualifications"
                :search-attributes="ciType.id ? { ciTypeId: ciType.id } : {}"
                :available-ci-type="ciType.id"
                @change="refreshList"
              />
            </MCol>
          </MRow>
        </template>
        <template v-slot:form>
          <span />
        </template>
        <template v-slot:before-list>
          <MRow v-if="bulkUpdateErrors?.length" class="px-2">
            <MCol>
              <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
                <span class="ml-2 text-secondary-red">
                  {{
                    t('bulk_update_error', {
                      resource: tc(
                        moduleName === Constants.CMDB ? 'ci' : moduleName,
                        bulkUpdateErrors.length
                      ),
                    })
                  }}
                </span>
                <BulkUpdateErrorDrawer :module-name="moduleName" :errors="bulkUpdateErrors">
                  <b
                    class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                    style="text-decoration: underline"
                  >
                    <span>{{ t('view_error_details') }}</span>
                    <MIcon name="chevron-right" class="ml-1" />
                  </b>
                </BulkUpdateErrorDrawer>
                <template v-slot:close-btn>
                  <MIcon name="times" @click="bulkUpdateErrors = null" />
                </template>
              </MAlert>
            </MCol>
          </MRow>
        </template>
        <template v-slot:bulk-actions="slotData">
          <BulkActions
            v-bind="slotData"
            :module-name="moduleName"
            :mode="
              isSpamQualExist(currentSelectedSearch.qualifications)
                ? 'spam'
                : isArchivedQualExist(currentSelectedSearch.qualifications)
                  ? 'archive'
                  : undefined
            "
            :is-hardware-ci-type="isHardwareCiType"
            @bulk-update-error="handleBulkUpdateErrors"
          />
        </template>
        <template v-slot:list-items="listSlotData">
          <div class="w-full flex flex-col flex-1">
            <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
              <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
                <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                  <FlotoScrollView class="h-full">
                    <div
                      class="flex flex-col min-w-0"
                      :class="{
                        'flex-1 h-full': listSlotData.items.length === 0,
                      }"
                    >
                      <ActiveTechniciansProvider>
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
                          <template v-slot:row="rowSlotData">
                            <TableRow
                              v-bind="rowSlotData"
                              :module-name="moduleName"
                              :disabled="isFormRuleQualifiedForEditOnLoad"
                            />
                          </template>
                        </ListTable>
                      </ActiveTechniciansProvider>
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
import { ref, computed, watch, onMounted, onBeforeUnmount, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { restoredPageFrom } from '@utils/restored-page'
import Constants from '@constants'
import { pick } from 'lodash-es'
import Bus from '@utils/emitter'
import { flattenFields } from '@data/form'
import { exportDataApi } from '@modules/ticket/ticket-api'
import { searchAssetsApi, updateApi } from '../asset-api'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import {
  transformSearchCriteriasForServer,
  isArchivedQualExist,
  isSpamQualExist,
} from '@data/search'
import {
  transformBatchQualForServer,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import CallTimer from '@components/call-timer.vue'
import AutoRefreshProvider from '@components/providers/auto-refresh-provider.vue'
import ColumnSelector from '@components/crud/column-selector.vue'
import ExportDrawer from '@components/export/export-drawer.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import { findValueObject } from '@data/recursive'
import BulkUpdateErrorDrawer from '../components/bulk-update-error-drawer.vue'
import ListTable from '@components/table/list-table.vue'
import TableRow from '../components/list-table-row.vue'
import BulkActions from '../components/bulk-actions.vue'
import GenerateBarcodeBtn from '../components/generate-barcode-btn.vue'
import ScanBarcodeBtn from '../components/scan-barcode-btn.vue'
import ScanQrcodeBtn from '../components/scan-qrcode-btn.vue'
import ListPageActionMenu from '../components/list-page-actions-menu.vue'
import {
  customFieldsForAllAssetType,
  customFieldForAssetType,
} from '../helpers/asset-custom-fields'
import { getAssetTypeSystemName } from '../helpers/asset-type'
import ActiveTechniciansProvider from '@components/providers/active-technicians-provider.vue'
import { getEncryptedPassword } from '@utils/password'
import { downloadApi } from '@modules/reports/reports-api'
import { useFormStore } from '@/state/form/formStore'
import { useAssetTypeStore } from '@/state/asset-type/assetTypeStore'
import { usePageStore } from '@/state/page/pageStore'
import { usePreferenceStore } from '@/state/preference/preferenceStore'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useMspConfigStore } from '@/state/msp-config/mspConfigStore'

defineOptions({
  name: 'AssetListPage',
})

const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
  deleteFn: { type: Function, default: undefined },
  createFn: { type: Function, default: undefined },
  selectable: { type: Boolean, default: true },
  isCi: { type: Boolean, default: false },
  ciType: {
    type: Object,
    default() {
      return {}
    },
  },
  isHardwareCiType: { type: Boolean, default: false },
})

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()

// Store instances
const formStore = useFormStore()
const assetTypeStore = useAssetTypeStore()
const pageStore = usePageStore()
const preferenceStore = usePreferenceStore()
const customRulesComputed = useCustomRulesComputed()
const mspConfigStore = useMspConfigStore()

// Inject contexts - with default fallback
const formRulesContext = inject('formRulesContext', {
  allAvailableFormRules: [],
})

// Reactive data
const moduleName = ref(props.dashboardModuleName || route.params.assetType || route.params.ciType)
const currentPage = ref(1)
const pendingChanges = ref(null)
const internalColumns = ref(null)
const showChildMessage = ref(false)
const bulkUpdateErrors = ref(null)
const allAvailableColumns = ref([])
const customFieldColumns = ref([])
const columns = ref([])
const orderedColumns = ref([])
const sortableColumnOptions = ref([])
const exportProcessing = ref(false)
const timerCounter = ref(0)
const resetTimerCount = ref(1)
const crudContainerRef = ref(null)
const isFormRuleQualifiedForEditOnLoad = ref(false)

// Computed properties
const assetTypes = computed(() => assetTypeStore.assetTypeOptions)
const enableMsp = computed(() => mspConfigStore.enableMsp)
const assetForm = computed(() => formStore.getFormByModule(Constants.ASSET))
const tenantPreferences = computed(() => preferenceStore.tenantPrefrences)
const attachmentPassword = computed(() => preferenceStore.attachmentPassword)
const userPreferences = computed(() => preferenceStore.preferences)
const defaultListingColumns = computed(() => preferenceStore.defaultListingColumns)
const defaultLayout = computed(() => preferenceStore.defaultLayout)

const currentSelectedSearch = computed(() => {
  return pageStore.getPageProperty(moduleName.value, 'selectedSearch') || {}
})

const defaultSelectedColumns = computed(() => {
  return columns.value.map((c) => c.key)
})

const searchCriterias = computed(() => {
  return pageStore.getPageProperty(moduleName.value, 'searchCriterias') || []
})

const isSearchDirty = computed(() => {
  return pageStore.getPageProperty(moduleName.value, 'searchDirty') || false
})

const assetPageData = computed(() => {
  return pageStore.getPageProperty(moduleName.value, 'pageData') || {}
})

currentPage.value = restoredPageFrom(assetPageData.value)

const listSize = computed(() => {
  if (view.value === 'split') {
    return { xxl: 3, xl: 3, md: 4 }
  }
  return { size: 12 }
})

const previewSize = computed(() => {
  if (view.value === 'split') {
    return { xxl: 9, xl: 9, md: 8 }
  }
  return { size: 0 }
})

const view = ref('list')

// Methods
const searchSelectorFilterFn = (searches) => {
  return (
    !(searches.attributes || {}).ciTypeId || (searches.attributes || {}).ciTypeId == props.ciType.id
  )
}

const handleSearchChange = (search, refreshList) => {
  refreshList()
}

const updateColumnPreferences = (value, refreshFn) => {
  const columnsKeys = value.map((v) => v.key)
  const moduleNameValue = moduleName.value
  preferenceStore
    .updateModulePreference({
      moduleName: moduleNameValue,
      columns: columnsKeys,
    })
    .then(() => {
      refreshFn()
    })
}

const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(defaultListingColumns.value(moduleName.value))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

const prepareAvailableColumns = () => {
  const form = formStore.getFormByModule(Constants.ASSET)
  const allFields = flattenFields(form?.fields || [])
  const filteredFields = allFields.filter(
    (f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].indexOf(
        f.type
      ) >= 0
  )

  // Common custom fields (assetTypeId is null/undefined/'all')
  const allTypefields = customFieldsForAllAssetType(filteredFields, moduleName.value)
  // Type-specific custom fields
  const assetType = findValueObject(
    assetTypes.value,
    getAssetTypeSystemName[moduleName.value],
    'children',
    'systemName'
  )
  const assetTypeId = moduleName.value === Constants.CMDB ? props.ciType.id : (assetType || {}).id
  const assetTypeFields = customFieldForAssetType(moduleName.value, filteredFields, [assetTypeId])
  const customFields = [...allTypefields, ...assetTypeFields]
  const moduleNameValue = moduleName.value
  const availableColumns = Object.freeze(getAvailableColumnsForTable(moduleNameValue, customFields))
  if (enableMsp.value === false) {
    allAvailableColumns.value = availableColumns.filter((column) => column.key !== 'companyId')
  } else {
    allAvailableColumns.value = availableColumns
  }
  sortableColumnOptions.value = Object.freeze(
    availableColumns.filter((c) => c.sortable).map((c) => ({ text: c.name, key: c.key }))
  )
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

const handleNewItemsReceived = (items) => {
  setItemIds(items.map(({ id }) => id))
}

const setItemIds = (ids) => {
  pageStore.setListIds(moduleName.value, ids)
}

const handleItemSelected = (item) => {
  // TODO: Uncomment when list split/detail view is implemented
  // router.push({
  //   name: moduleName.value === Constants.CMDB ? 'cmdb.view' : 'asset.view',
  //   params: {
  //     [moduleName.value === Constants.CMDB ? 'ciType' : 'assetType']:
  //       route.params[
  //         moduleName.value === Constants.CMDB ? 'ciType' : 'assetType'
  //       ],
  //     id: item.id,
  //   },
  // })
}

const fetchData = (limit, offset, sortedColumn) => {
  const searchCriteriasValue = transformSearchCriteriasForServer(
    moduleName.value,
    searchCriterias.value
  )
  return searchAssetsApi(
    moduleName.value,
    props.defaultQualifications || searchCriteriasValue,
    limit,
    offset,
    sortedColumn,
    props.ciType.id ? { ciTypeId: props.ciType.id } : {}
  ).then((data) => {
    const current = offset / limit + 1
    pageStore.setPageData(moduleName.value, { current })
    return data
  })
}

const updateItem = (asset, forceUpdate = false) => {
  // Use dynamic key access like Vue2: customRulesComputed[`${moduleName}AskForApproval`]
  const askForApproval = customRulesComputed[`${moduleName.value}AskForApproval`]?.value
  const message = askForApproval ? tc('your_request_is_submitted_for_approval') : undefined
  return updateApi(
    moduleName.value,
    asset,
    moduleName.value === Constants.CMDB ? Constants.CI : undefined,
    undefined,
    message
  )
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleExportSubmit = (data, sortedColumn) => {
  const requestData = {}
  const searchCriteriasValue = searchCriterias.value
  let searchedQualifications = transformSearchCriteriasForServer(
    moduleName.value,
    searchCriteriasValue
  )
  if (moduleName.value === Constants.CMDB && props.ciType.id) {
    const quals = []
    quals.push(searchedQualifications)
    quals.push(
      buildRelationalQualificationStructure('ciTypeId', 'in', [props.ciType.id], 'long', 'variable')
    )
    searchedQualifications = transformBatchQualForServer(quals)
  }
  requestData.model = moduleName.value
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || searchedQualifications
  return exportDataApi(requestData, undefined, sortedColumn)
}

const handleDownload = (data, sortedColumn) => {
  const requestData = {}
  const searchCriteriasValue = searchCriterias.value
  requestData.model = moduleName.value
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.value.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.columns = requestedColumns
  let searchedQualifications = transformSearchCriteriasForServer(
    moduleName.value,
    searchCriteriasValue
  )
  if (moduleName.value === Constants.CMDB && props.ciType.id) {
    const quals = []
    quals.push(searchedQualifications)
    quals.push(
      buildRelationalQualificationStructure('ciTypeId', 'in', [props.ciType.id], 'long', 'variable')
    )
    searchedQualifications = transformBatchQualForServer(quals)
  }
  requestData.qualification = props.defaultQualifications || searchedQualifications
  return downloadApi(moduleName.value, requestData, sortedColumn)
}

const handleScanBarcode = (item) => {
  if (item) {
    return router.push({
      name: 'asset.view',
      params: { id: item.id, assetType: item.model },
    })
  }
}

// Watchers
// Watch both form data and assetTypes - they load concurrently in the init composable,
// so we need to re-run when either arrives to get both common and type-specific custom fields
watch(
  [() => formStore.forms[Constants.ASSET], assetTypes],
  () => {
    prepareAvailableColumns()
  },
  { immediate: true }
)

watch(
  userPreferences,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)

// Lifecycle
onMounted(() => {
  preferenceStore.fetch()
  const allAvailableFormRules = formRulesContext.allAvailableFormRules
  isFormRuleQualifiedForEditOnLoad.value = !!(allAvailableFormRules || []).length
  if (route.params.qualification) {
    const allSearches = pageStore.getPageProperty(moduleName.value, 'searches') || []
    const search = allSearches.find(
      (s) => (s.systemName || '').toLowerCase() === route.params.qualification.toLowerCase()
    )
    if (search) {
      pageStore.selectSearch(moduleName.value, search)
    }
  }
  view.value = defaultLayout.value(moduleName.value)

  // backgroundRefresh, not refresh: a background timer must never move the user
  // off the page they are reading, nor clear the rows they have selected.
  const autoRefresh = () => {
    if (crudContainerRef.value) {
      crudContainerRef.value.backgroundRefresh()
    }
    resetTimerCount.value++
  }
  Bus.on(`app:${moduleName.value}:list:refresh`, autoRefresh)

  onBeforeUnmount(() => {
    Bus.off(`app:${moduleName.value}:list:refresh`, autoRefresh)
  })
})
</script>

<style lang="less">
.item-list-header-row {
  color: var(--neutral-darker);
}

.item-list-row {
  padding-top: 1rem;
  padding-bottom: 1rem;
}

.resource-list-table-layout {
  .@{ant-prefix}-pagination {
    display: flex;
  }
  .@{ant-prefix}-pagination-total-text {
    flex-grow: 1;
  }
}
</style>
