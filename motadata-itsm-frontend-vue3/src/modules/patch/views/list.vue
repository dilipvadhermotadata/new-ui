<template>
  <div class="flex h-100 flex-col flex-1">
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
      :resource-name="`${tc(moduleName, 2)}`"
      :page="currentPage"
      :restore-through-refresh="searchTitle === null"
      class="h-100 resource-list-table-layout"
      @select-item="handleItemSelected"
      @pageChange="bulkUpdateErrors = null"
      @items-received="handleNewItemsReceived"
    >
      <template v-slot:add-controls="{ refreshList, items, sortedColumn }">
        <FlotoPageHeader :use-padding="true" :back-link="backLink">
          <template v-slot:title>
            {{ tc(moduleName, 2) }}
          </template>
          <template v-slot:title-append>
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
          <template v-slot:after-title>
            <ExportDrawer
              v-if="
                items.length > 0 && !isArchivedQualExistFn(currentSelectedSearch.qualifications)
              "
              :module-name="moduleName"
              :default-selected-columns="defaultSelectedColumns"
              :create-fn="(data) => handleExportSubmit(data, sortedColumn)"
              :supported-data-fn="getSupportedData"
            >
              <template v-slot:trigger="{ open }">
                <MButton
                  class="mx-1"
                  variant="neutral-lighter"
                  shape="circle"
                  :shadow="false"
                  @click="open"
                >
                  <MTooltip>
                    <template v-slot:trigger>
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
              class="mx-1"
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
                    <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                      <MIcon name="download" size="md" />
                    </MButton>
                  </template>
                  {{ t('download') }}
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
                  @click="refreshList"
                >
                  <MIcon id="refresh-btn" name="sync" size="md" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
            <MTooltip
              v-if="
                items.length > 0 && !isArchivedQualExistFn(currentSelectedSearch.qualifications)
              "
            >
              <template v-slot:trigger>
                <MButton
                  variant="neutral-lighter"
                  shape="circle"
                  :shadow="false"
                  class="mx-1"
                  @click="handleDownloadPatch"
                >
                  <MIcon
                    v-if="downloadPatchProcessing"
                    id="loading-patch-btn"
                    name="spinner-third"
                    class="fa-spin"
                    size="lg"
                    style="margin-top: unset"
                  />
                  <MIcon v-else id="download-patch-btn" name="downloadPatch" size="md" />
                </MButton>
              </template>
              {{ t('download_patch') }}
            </MTooltip>
            <ColumnSelector
              class="mx-1"
              v-model="columns"
              :column-order="orderedColumns"
              :available-columns="allAvailableColumns"
              @change="($event) => updateColumnPreferences($event, refreshList)"
            />
            <FlotoLink
              class="mx-1"
              as-button
              :to="
                modulesStore.getModuleRoute('patch', 'create', {
                  params: { configType: moduleName },
                })
              "
            >
              {{ t('create_module', { module: tc(moduleName) }) }}
            </FlotoLink>
          </template>
        </FlotoPageHeader>
        <MRow>
          <MCol
            v-if="!dashboardModuleName"
            :class="{
              invisible:
                isSpamQualExistFn(currentSelectedSearch.qualifications) ||
                isArchivedQualExistFn(currentSelectedSearch.qualifications),
            }"
            class="mb-2 mx-2"
          >
            <FlotoSearchBar
              :module-name="moduleName"
              :allow-keywords="false"
              :persist-criteria="true"
              :default-value="currentSelectedSearch.qualifications"
              @change="refreshList"
            />
          </MCol>
        </MRow>
      </template>
      <template v-slot:form>
        <span />
      </template>
      <template v-slot:before-list>
        <!-- <MRow v-if="bulkUpdateErrors?.length" class="px-4">
          <MCol>
            <MAlert type="error" banner>
              <BulkUpdateErrorDrawer
                :module-name="moduleName"
                :errors="bulkUpdateErrors"
              >
                <b
                  class="text-secondary-red text-underline mr-1"
                  style="text-decoration: underline"
                >
                  {{ bulkUpdateErrors.length }}
                </b>
              </BulkUpdateErrorDrawer>
              {{
                t('bulk_update_error', {
                  resource: tc(moduleName, bulkUpdateErrors.length),
                })
              }}
              <template v-slot:close-btn>
                <MIcon
                  class="opacity-75 md-text-regular"
                  name="times"
                  @click="bulkUpdateErrors = null"
                />
              </template>
            </MAlert>
          </MCol>
        </MRow> -->
      </template>
      <template v-slot:bulk-actions="slotData">
        <BulkActions
          :hide-actions="currentSelectedSearch.systemName === 'declined patches' ? ['decline'] : []"
          v-bind="slotData"
          :module-name="moduleName"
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
                        <TableRow v-bind="rowSlotData" :module-name="moduleName" />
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
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { restoredPageFrom } from '@utils/restored-page'
import { useNotifications } from '@/composables/useNotifications'
import { showFileGenerationNotification } from '@utils/notification-helpers'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'
// Store imports
import { usePageComputed, usePageMethods } from '@state/page/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { useAuthComputed } from '@state/auth/helpers'
import { useCustomRulesComputed } from '@state/custom-rules/helpers'

// API imports
import { exportDataApi, getExportAvailableColumnsApi } from '@modules/ticket/ticket-api'
import { searchPatchApi, downloadAllPatchApi } from '../patch-api'
import { downloadApi } from '@modules/reports/reports-api'

// Utility imports
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import {
  transformSearchCriteriasForServer,
  isArchivedQualExist,
  isSpamQualExist,
} from '@data/search'
import { getEncryptedPassword } from '@utils/password'

// Component imports
import ExportDrawer from '@components/export/export-drawer.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import ColumnSelector from '@components/crud/column-selector.vue'
import ListTable from '@components/table/list-table.vue'
import TableRow from '../components/list-table-row.vue'
import BulkActions from '../components/bulk-actions.vue'

defineOptions({ name: 'PatchListPage' })

// Props
const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
  deleteFn: { type: Function, default: undefined },
  createFn: { type: Function, default: undefined },
  selectable: { type: Boolean, default: true },
})

// Router and i18n
const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { infoNotification } = useNotifications()
const modulesStore = useModulesStore()

// Store computed and methods
const pageComputed = usePageComputed()
const pageMethods = usePageMethods()
const preferenceComputed = usePreferenceComputed()
const preferenceMethods = usePreferenceMethods()
const authComputed = useAuthComputed()
const customRulesComputed = useCustomRulesComputed()

// Reactive data
const crudContainerRef = ref(null)
const moduleName = props.dashboardModuleName || Constants.PATCH
const currentPage = ref(1)
const pendingChanges = ref(null)
const internalColumns = ref(null)
const showChildMessasge = ref(false)
const bulkUpdateErrors = ref(null)
const allAvailableColumns = ref([])
const customFieldColumns = ref([])
const columns = ref([])
const orderedColumns = ref([])
const sortableColumnOptions = ref([])
const exportProcessing = ref(false)
const downloadPatchProcessing = ref(false)
const currentView = ref('list')

currentPage.value = restoredPageFrom(pageComputed[`${moduleName}PageData`]?.())

// Computed properties from stores
const currentSelectedSearch = computed(() => {
  const getter = pageComputed[`${moduleName}SelectedSearch`]
  return getter?.() || {}
})

const defaultSelectedColumns = computed(() => {
  return columns.value.map((c) => c.key)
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

// Store computed properties
const { defaultListingColumns, defaultLayout, preferences, attachmentPassword } = preferenceComputed
const { accessToken } = authComputed

// Utility functions
const isArchivedQualExistFn = isArchivedQualExist
const isSpamQualExistFn = isSpamQualExist

// Methods
const handleSearchChange = (search, refreshList) => {
  refreshList()
}

const updateColumnPreferences = (value, refreshFn) => {
  const columns = value.map((v) => v.key)
  const moduleNameValue = moduleName
  preferenceMethods
    .updateModulePreference({
      moduleName: moduleNameValue,
      columns,
    })
    .then(() => refreshFn())
}

const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(defaultListingColumns.value(moduleName))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

const prepareAvailableColumns = () => {
  const moduleNameValue = moduleName
  allAvailableColumns.value = Object.freeze(getAvailableColumnsForTable(moduleNameValue))
  sortableColumnOptions.value = Object.freeze(
    allAvailableColumns.value.filter((c) => c.sortable).map((c) => ({ text: c.name, key: c.key }))
  )
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

const handleNewItemsReceived = (items) => {
  setItemIds(items.map(({ id }) => id))
}

const setItemIds = (ids) => {
  if (pageMethods[`${moduleName}SetListIds`]) {
    pageMethods[`${moduleName}SetListIds`](ids)
  }
}

const handleItemSelected = (item) => {
  router.push(
    modulesStore.getModuleRoute('patch', 'view', {
      params: { id: item.id },
    })
  )
}

const fetchData = (limit, offset, sortedColumn) => {
  const searchCriteriasValue = transformSearchCriteriasForServer(
    moduleName,
    searchCriterias?.value || []
  )
  return searchPatchApi(
    {},
    props.defaultQualifications || searchCriteriasValue,
    limit,
    offset,
    sortedColumn
  ).then((data) => {
    const current = offset / limit + 1
    if (pageMethods[`${moduleName}SetPageData`]) {
      pageMethods[`${moduleName}SetPageData`]({
        current,
      })
    }
    return data
  })
}

const handleDownloadPatch = () => {
  downloadPatchProcessing.value = true
  const qualification = transformSearchCriteriasForServer(moduleName, searchCriterias?.value || [])
  const qualDetails = props.defaultQualifications || qualification
  if (accessToken.value) {
    return downloadAllPatchApi(qualDetails)
      .then((data) => {
        showFileGenerationNotification(infoNotification, tc('file_generation_iniated'), data, {
          referenceId: tc('reference_id'),
          copy: tc('copy'),
          copied: tc('copied'),
        })
      })
      .finally(() => {
        downloadPatchProcessing.value = false
      })
  }
  return undefined
}

const updateItem = () => {
  return Promise.resolve()
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleExportSubmit = (data, sortedColumn) => {
  const requestData = {}
  const qualification = transformSearchCriteriasForServer(moduleName, searchCriterias.value)
  requestData.model = Constants.PATCH
  requestData.reportDetailRest = {
    type: 'PatchReportDetailRest',
    patchType: Constants.PATCH,
  }
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || qualification
  return exportDataApi(requestData, undefined, sortedColumn)
}

const handleDownload = (data, sortedColumn) => {
  const requestData = {}
  const qualification = transformSearchCriteriasForServer(moduleName, searchCriterias.value)
  requestData.model = moduleName
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.value.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || qualification
  return downloadApi(moduleName, requestData, sortedColumn)
}

const getSupportedData = () => {
  return getExportAvailableColumnsApi(Constants.PATCH, {
    patchType: Constants.PATCH,
  })
}

// Watchers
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

// Lifecycle
onMounted(() => {
  // fetchPage already runs once at module level (useInitPatchModule via main.vue),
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
})
</script>

<style lang="less">
.item-list-header-row {
  color: var(--neutral-light);
}

.item-list-row {
  padding-bottom: 16px;
  padding-top: 16px;
}

.resource-list-table-layout {
  .ant-pagination {
    display: flex;
  }
  .pagination-total-text {
    flex-grow: 1;
  }
}
</style>
