<template>
  <FlotoCrudContainer
    as-table
    :columns="columns"
    :fetch-fn="getContracts"
    :create-fn="createContract"
    :update-fn="updateContract"
    :delete-fn="deleteContract"
    :show-no-data="false"
    :immediate="dashboardModuleName !== null"
    form-width="50%"
    default-sort="createdTime"
    :page="currentPage"
    :restore-through-refresh="searchTitle === null"
    class="!h-full resource-list-table-layout"
    @items-received="handleNewItemsReceived"
    @pageChange="bulkUpdateErrors = null"
  >
    <template v-slot:add-controls="{ create, refreshList, items, sortedColumn }">
      <FlotoPageHeader :use-padding="true" :back-link="backLink">
        <template v-slot:title>
          {{ tc('contract', 2) }}
        </template>
        <template v-slot:title-append>
          <slot name="search-selector" :refresh-list="refreshList">
            <FlotoSearchSelector
              v-if="searchTitle === null"
              :module-name="moduleName"
              allow-pin
              persist-search
              @change="refreshList"
            />
            <div v-else class="inline-block ml-4 text-neutral cursor-pointer md-text-base flex-1">
              {{ searchTitle }}
            </div>
          </slot>
        </template>
        <template v-slot:after-title>
          <ExportDrawer
            v-if="(items || []).length > 0"
            :module-name="moduleName"
            :default-selected-columns="defaultSelectedColumns"
            :create-fn="(data) => handleExportSubmit(data, sortedColumn)"
          >
            <template v-slot:trigger="{ open }">
              <MTooltip>
                <template v-slot:trigger>
                  <MButton
                    variant="neutral-lighter"
                    class="text-neutral !mx-1"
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
            class="!mx-1"
            :header="`${t('download')}`"
            :file-name="tc(moduleName, 2)"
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
                    :aria-label="t('download')"
                    variant="neutral-lighter"
                    :shadow="false"
                  >
                    <MIcon name="download" size="md" />
                  </MButton>
                </template>
                {{ tc('download') }}
              </MTooltip>
            </template>
          </ExportButton>
          <MButton
            class="!mx-1"
            variant="neutral-lighter"
            shape="circle"
            :shadow="false"
            :aria-label="t('refresh')"
            @click="refreshList"
          >
            <MTooltip>
              <template v-slot:trigger>
                <MIcon name="sync" size="md" @click="refreshList" />
              </template>
              {{ t('refresh') }}
            </MTooltip>
          </MButton>
          <ColumnSelector
            class="!mx-1"
            v-model="columns"
            :column-order="orderedColumns"
            :available-columns="allAvailableColumns"
            @change="($event) => updateColumnPreferences($event, refreshList)"
          />
          <FlotoLink
            class="!mx-1"
            variant="default"
            :aria-label="`${t('import_contract')}`"
            as-button
            :to="
              getModuleRoute('import-csv-batch', '', {
                params: {
                  moduleName: moduleName,
                },
              })
            "
          >
            {{ t('import_contract') }}
          </FlotoLink>
        </template>
      </FlotoPageHeader>
      <MRow v-if="!dashboardModuleName" class="mb-2 mx-2">
        <MCol class="mb-2 mx-2">
          <slot name="search" :refresh-list="refreshList">
            <FlotoSearchBar
              :module-name="moduleName"
              :persist-criteria="true"
              :default-value="currentSelectedSearch?.qualifications"
              @change="refreshList"
            />
          </slot>
        </MCol>
      </MRow>
    </template>
    <template v-slot:before-list>
      <MRow v-if="bulkUpdateErrors?.length" class="px-2">
        <MCol>
          <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
            <span class="ml-2 text-secondary-red">
              {{
                t('bulk_update_error', {
                  resource: tc(moduleName, bulkUpdateErrors.length),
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
        @bulk-update-error="handleBulkUpdateErrors"
      />
    </template>
    <template v-slot:form> </template>
    <template #list-items="listSlotData">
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
                          :vendor-list="vendorList"
                          v-bind="rowSlotData"
                          :module-name="moduleName"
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
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import Constants from '@constants'
import { flattenFields } from '@data/form'
import {
  transformSearchCriteriasForServer,
  isArchivedQualExist,
  isSpamQualExist,
} from '@/data/search'
import { useFormComputed } from '@state/form/helpers'
import { useFormStore } from '@/state/form/formStore'
import { usePageComputed, usePageMethods } from '@state/page/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import ColumnSelector from '@/components/crud/column-selector.vue'
import ExportDrawer from '@/components/export/export-drawer.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { useVendorMethods } from '@/state/vendor/helpers'
import ActiveTechniciansProvider from '@/components/providers/active-technicians-provider.vue'
import { getEncryptedPassword } from '@/utils/password'
import { exportDataApi } from '@/modules/ticket/ticket-api'
import ListTable from '@/components/table/list-table.vue'
import { downloadApi } from '@/modules/reports/reports-api'
import TableRow from '../components/list-table-row.vue'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import { searchContractsApi, createApi, updateApi } from '../contracts-api'
import BulkActions from '../components/bulk-actions.vue'
import BulkUpdateErrorDrawer from '../components/bulk-update-error-drawer.vue'
import { useI18n } from '@/composables/useI18n'
import { restoredPageFrom } from '@utils/restored-page'
import { useModulesStore } from '@/state/modulesStore'

const { t, tc } = useI18n()
const { getModuleRoute } = useModulesStore()

// props
const props = defineProps({
  selectable: { type: Boolean, default: true },
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
})

// state
const moduleName = ref(props.dashboardModuleName || Constants.CONTRACT)
const bulkUpdateErrors = ref(null)
const currentPage = ref(1)
const columns = ref([])
const orderedColumns = ref([])
const allAvailableColumns = ref([])
const vendorList = ref([])

// expose helpers used in template conditions

// stores/composables
const formComputed = useFormComputed()
const formStore = useFormStore()
const pageComputed = usePageComputed()
const pageMethods = usePageMethods()
const preferenceComputed = usePreferenceComputed()
const preferenceMethods = usePreferenceMethods()
const { resolveVendors } = useVendorMethods()

// computed
const contractForm = computed(() => formComputed.contractForm)
const userPreferences = computed(() => preferenceComputed.preferences)
const myAllowedModules = computed(() => preferenceComputed.myAllowedModules)
const attachmentPassword = computed(() => preferenceComputed.attachmentPassword)
const defaultListingColumns = (m) => preferenceComputed.defaultListingColumns.value(m)
const canCreate = computed(() => (myAllowedModules.value || []).indexOf(Constants.CONTRACT) >= 0)
const searchCriterias = computed(() => pageComputed[`${moduleName.value}SearchCriterias`]?.())
const currentSelectedSearch = computed(() => {
  const getter = pageComputed[`${moduleName.value}SelectedSearch`]
  return getter ? getter() : {}
})
const contractPageData = computed(() => pageComputed[`${moduleName.value}PageData`]?.() || {})
const defaultSelectedColumns = computed(() => (columns.value || []).map((c) => c.key))

currentPage.value = restoredPageFrom(contractPageData.value)

// lifecycle
onMounted(() => {
  preferenceMethods.fetchPreferences()
})

// watchers
watch(
  () => formStore.forms[Constants.CONTRACT],
  () => {
    prepareAvailableColumns()
  },
  { immediate: true }
)

watch(
  userPreferences.value,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)

// methods
function handleBulkUpdateErrors(errors) {
  bulkUpdateErrors.value = errors
}

function getContracts(...args) {
  const transformed = transformSearchCriteriasForServer(moduleName.value, searchCriterias.value)
  // Avoid sending empty qualDetails for contracts; backend treats empty quals as no results
  const hasQuals = Array.isArray((transformed || {}).quals) && (transformed.quals || []).length > 0
  const qualifications = props.defaultQualifications || (hasQuals ? transformed : undefined)
  return searchContractsApi(qualifications, ...args).then((response) => {
    const limit = args[0]
    const offSet = args[1]
    const current = offSet / limit + 1
    const setPageData = pageMethods[`${moduleName.value}SetPageData`]
    if (typeof setPageData === 'function') {
      setPageData({ current })
    }
    const vendorIds = [...new Set(response.items.map((i) => i.vendorId).filter(Boolean))]
    if (vendorIds.length && (allAvailableColumns.value || []).some((c) => c.key === 'vendorId')) {
      getVendors(vendorIds)
    }
    return response
  })
}

function getVendors(ids) {
  resolveVendors(ids).then((items) => {
    vendorList.value = items
  })
}

function createContract(data) {
  return createApi(data)
}

function updateContract(data) {
  return updateApi(data)
}

function deleteContract({ id }) {}

function changeOrderedColumns() {
  orderedColumns.value = Object.freeze(defaultListingColumns(moduleName.value))
  columns.value = orderedColumns.value
    .map((key) => (allAvailableColumns.value || []).find((c) => c.key === key))
    .filter(Boolean)
}

function updateColumnPreferences(value, refreshFn) {
  const cols = value.map((v) => v.key)
  const m = moduleName.value
  preferenceMethods
    .updateModulePreference({
      moduleName: m,
      columns: cols,
    })
    .then(() => refreshFn())
}

function prepareAvailableColumns() {
  const form = formStore.getFormByModule(Constants.CONTRACT)
  const allFields = flattenFields(form?.fields || [])
  const filteredFields = allFields.filter(
    (f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].indexOf(
        f.type
      ) >= 0
  )
  allAvailableColumns.value = Object.freeze(getAvailableColumnsForTable(filteredFields))
  // sortableColumnOptions retained if used elsewhere
}

function handleNewItemsReceived(items) {
  setItemIds(items.map(({ id }) => id))
}

function setItemIds(ids) {
  const setter = pageMethods[`${moduleName.value}SetListIds`]
  if (typeof setter === 'function') {
    setter(ids)
  }
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

function handleExportSubmit(data, sortedColumn) {
  const requestData = {}
  const search = pageComputed[`${moduleName.value}SearchCriterias`]?.()
  const qualification = transformSearchCriteriasForServer(moduleName.value, search)
  requestData.model = moduleName.value
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || qualification
  return exportDataApi(requestData, undefined, sortedColumn)
}

function handleDownload(data, sortedColumn) {
  const requestData = {}
  const search = pageComputed[`${moduleName.value}SearchCriterias`]?.()
  const qualification = transformSearchCriteriasForServer(moduleName.value, search)
  requestData.model = moduleName.value
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.value.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || qualification
  return downloadApi(moduleName.value, requestData, sortedColumn)
}
</script>
