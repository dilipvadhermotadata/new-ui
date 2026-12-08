<template>
  <FlotoCrudContainer
    as-table
    :columns="columns"
    :fetch-fn="getPurchases"
    :create-fn="createPurchase"
    :update-fn="updatePurchase"
    :delete-fn="deletePurchase"
    :show-no-data="false"
    :immediate="dashboardModuleName !== null"
    form-width="50%"
    default-sort="createdTime"
    :page="currentPage"
    :restore-through-refresh="searchTitle === null"
    class="!h-full resource-list-table-layout"
    @items-received="handleNewItemsReceived"
  >
    <template v-slot:add-controls="{ refreshList, items, sortedColumn }">
      <FlotoPageHeader :use-padding="true" :back-link="backLink">
        <template v-slot:title>
          {{ tc('purchase', 2) }}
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
                <MIcon name="sync" size="md" />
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
        </template>
      </FlotoPageHeader>
      <MRow v-if="!dashboardModuleName">
        <MCol class="mx-2">
          <slot name="search" :refresh-list="refreshList">
            <FlotoSearchBar
              :module-name="moduleName"
              :persist-criteria="true"
              :default-value="currentSelectedSearch.qualifications"
              @change="refreshList"
            />
          </slot>
        </MCol>
      </MRow>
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
                  :class="{ 'flex-1 h-full': listSlotData.items.length === 0 }"
                >
                  <ActiveTechniciansProvider>
                    <ListTable
                      v-if="listSlotData.items.length >= 0"
                      :key="`${columns.length}`"
                      :shrink-table="false"
                      :selectable="false"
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
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
    <DialogRulesConfirmModal
      ref="dialogRulesConfirmModalRef"
      :module-name="moduleName"
      @confirm="handleConfirmDialogRule"
    />
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import Constants from '@constants'
import { flattenFields } from '@data/form'
import { transformSearchCriteriasForServer } from '@/data/search'
import { useFormComputed } from '@state/form/helpers'
import { useFormStore } from '@/state/form/formStore'
import { usePageComputed, usePageMethods } from '@state/page/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import ColumnSelector from '@/components/crud/column-selector.vue'
import ExportDrawer from '@/components/export/export-drawer.vue'
import ActiveTechniciansProvider from '@/components/providers/active-technicians-provider.vue'
import ListTable from '@/components/table/list-table.vue'
import { useI18n } from '@/composables/useI18n'
import { restoredPageFrom } from '@utils/restored-page'
import TableRow from '../components/list-table-row.vue'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import { searchPurchasesApi, createApi, updateApi } from '../purchase-api'
import { getVendorCatalogsApi } from '@/modules/asset-management/api/vendor-catalog-api'
import { exportDataApi } from '@/modules/ticket/ticket-api'
import { getEncryptedPassword } from '@/utils/password'
import NoteRules from '@/components/note-rules/note-rules.vue'
import DialogRulesConfirmModal from '@/components/dialog-rules/dialog-rules.vue'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import CloneDeep from 'lodash/cloneDeep'
import Intersection from 'lodash/intersection'

const { t, tc } = useI18n()

// props
const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
})

// state
const moduleName = ref(props.dashboardModuleName || Constants.PURCHASE)
const currentPage = ref(1)
const columns = ref([])
const orderedColumns = ref([])
const allAvailableColumns = ref([])
const vendorList = ref([])
const noteDrawer = ref(null)
const dialogRulesConfirmModalRef = ref(null)
const pendingChanges = ref(null)
const resolveFn = ref(null)
const rejectFn = ref(null)

// stores/composables
const formComputed = useFormComputed()
const formStore = useFormStore()
const pageComputed = usePageComputed()
const pageMethods = usePageMethods()
const preferenceComputed = usePreferenceComputed()
const preferenceMethods = usePreferenceMethods()
const customRulesComputed = useCustomRulesComputed()

// computed
const purchaseForm = computed(() => formComputed.purchaseForm)
const userPreferences = computed(() => preferenceComputed.preferences)
const defaultListingColumns = (m) => preferenceComputed.defaultListingColumns.value(m)
const searchCriterias = computed(() => pageComputed[`${moduleName.value}SearchCriterias`]?.())
const currentSelectedSearch = computed(
  () => pageComputed[`${moduleName.value}SelectedSearch`]?.() || {}
)
const purchasePageData = computed(() => pageComputed[`${moduleName.value}PageData`]?.() || {})
const defaultSelectedColumns = computed(() => (columns.value || []).map((c) => c.key))
const attachmentPassword = computed(() => preferenceComputed.attachmentPassword?.value)

currentPage.value = restoredPageFrom(purchasePageData.value)

// lifecycle
onMounted(() => {
  preferenceMethods.fetchPreferences()
  // pageMethods.fetchPage(moduleName.value)
})

// watchers
watch(
  () => formStore.forms[Constants.PURCHASE],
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
function getPurchases(...args) {
  const transformed = transformSearchCriteriasForServer(moduleName.value, searchCriterias.value)
  const qualifications = props.defaultQualifications || transformed
  return searchPurchasesApi(qualifications, ...args).then((response) => {
    const limit = args[0]
    const offSet = args[1]
    const current = offSet / limit + 1
    const setPageData = pageMethods[`${moduleName.value}SetPageData`]
    if (typeof setPageData === 'function') {
      setPageData({ current })
    }
    const vendorIds = response.items.map((i) => i.vendorId)
    if (vendorIds.length && (allAvailableColumns.value || []).some((c) => c.key === 'vendorId')) {
      getVendors(vendorIds)
    }
    return response
  })
}

function createPurchase(data) {
  return createApi(data)
}

function updatePurchase(data, forceUpdate = false) {
  const noteRequiredFields = CloneDeep(customRulesComputed.getFields(moduleName.value) || [])

  if (Intersection(noteRequiredFields, Object.keys(data)).length && forceUpdate === false) {
    noteDrawer.value.openForm()
    return new Promise((resolve, reject) => {
      pendingChanges.value = data
      resolveFn.value = resolve
      rejectFn.value = reject
    })
  } else if (!forceUpdate && dialogRulesConfirmModalRef.value?.showIfQualified(data)) {
    return new Promise((resolve, reject) => {
      pendingChanges.value = data
      resolveFn.value = resolve
      rejectFn.value = reject
    })
  }
  return updateApi(data)
}

function handleNoteAdded(data) {
  const changes = { ...data, ...pendingChanges.value }
  if (dialogRulesConfirmModalRef.value?.showIfQualified(changes)) {
    noteDrawer.value.closeForm()
    pendingChanges.value = changes
    return Promise.resolve()
  }
  return updatePurchase(changes, true).then((data) => {
    noteDrawer.value.closeForm()
    pendingChanges.value = null
    resolveFn.value(data)
  })
}

function handleConfirmDialogRule(data) {
  return updatePurchase({ ...pendingChanges.value }, true).then((data) => {
    dialogRulesConfirmModalRef.value.handleHide()
    pendingChanges.value = null
    resolveFn.value(data)
  })
}

function deletePurchase({ id }) {}

function getVendors(ids) {
  getVendorCatalogsApi({ ids }).then((data) => {
    vendorList.value = data.items
  })
}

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
  const form = formStore.getFormByModule(Constants.PURCHASE)
  const allFields = flattenFields(form?.fields || [])
  const filteredFields = allFields.filter(
    (f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].indexOf(
        f.type
      ) >= 0
  )
  allAvailableColumns.value = Object.freeze(getAvailableColumnsForTable(filteredFields))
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
  const qualification = transformSearchCriteriasForServer(moduleName.value, searchCriterias.value)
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
</script>
