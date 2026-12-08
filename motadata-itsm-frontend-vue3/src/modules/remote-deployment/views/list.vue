<template>
  <div class="flex h-100 flex-col flex-1">
    <FlotoCrudContainer
      allow-keyboard-navigation
      :fetch-fn="fetchData"
      :update-fn="updateItem"
      :delete-fn="deleteFn"
      :create-fn="createFn"
      :show-no-data="false"
      :immediate="dashboardModuleName !== null"
      :module-name="moduleName"
      :resource-name="`${tc(moduleName)}`"
      :page="currentPage"
      :restore-through-refresh="searchTitle === null"
      class="h-100 resource-list-table-layout"
      @select-item="handleItemSelected"
      @pageChange="bulkUpdateErrors = null"
      @items-received="handleNewItemsReceived"
    >
      <template v-slot:add-controls="{ refreshList }">
        <FlotoPageHeader :use-padding="true" :back-link="backLink">
          <template v-slot:title>
            {{ `${tc(moduleName, 2)}` }}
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
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="mx-1"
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
              :value="columns"
              :column-order="orderedColumns"
              :available-columns="allAvailableColumns"
              @change="($event) => updateColumnPreferences($event, refreshList)"
            />
            <FlotoLink
              as-button
              class="mx-1"
              :to="
                modules.getModuleRoute('remote-deployment', 'create', {
                  params: {
                    configType: moduleName,
                  },
                })
              "
            >
              {{ t('create_module', { module: tc(moduleName) }) }}
            </FlotoLink>
          </template>
        </FlotoPageHeader>
        <MRow>
          <MCol v-if="!dashboardModuleName" class="mb-2 mx-2">
            <FlotoSearchBar
              class="mb-2"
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
          :mode="isArchivedQualExist(currentSelectedSearch.qualifications) ? 'archive' : undefined"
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
                      selectable
                      :resource-name="tc(moduleName)"
                      :columns="columns"
                      view="list"
                      show-no-data
                      v-bind="listSlotData"
                      @update="listSlotData.update"
                      @item-click="listSlotData.activateItem"
                    >
                      <template v-slot:row="rowSlotData">
                        <TableRow v-bind="rowSlotData" :module-name="moduleName" selectable />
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
import { useModules } from '@/composables/useModules'
import Constants from '@/constants'
import { searchRemoteDeploymentApi } from '../remote-deployment-api'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import {
  transformSearchCriteriasForServer,
  isArchivedQualExist,
  isSpamQualExist,
} from '@/data/search'
import ColumnSelector from '@/components/crud/column-selector.vue'
import BulkUpdateErrorDrawer from '../components/bulk-update-error-drawer.vue'
import ListTable from '@/components/table/list-table.vue'
import TableRow from '../components/list-table-row.vue'
import BulkActions from '../components/bulk-actions.vue'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'

defineOptions({ name: 'RemoteDeploymentListPage' })

const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
  deleteFn: { type: Function, default: undefined },
  createFn: { type: Function, default: undefined },
})

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const modules = useModules()

// Stores/computed helpers
const prefComputed = usePreferenceComputed()
const prefMethods = usePreferenceMethods()
const pageComputed = usePageComputed()
const pageMethods = usePageMethods()

// Reactive state
const moduleName = ref(props.dashboardModuleName || route.params.configType)
const currentPage = ref(1)
const pendingChanges = ref(null)
const internalColumns = ref(null)
const showChildMessasge = ref(false)
const bulkUpdateErrors = ref(null)
const allAvailableColumns = ref([])
const columns = ref([])
const orderedColumns = ref([])
const sortableColumnOptions = ref([])
const exportProcessing = ref(false)
// Use exact module name for page store keys (must match helpers.js)
const exactModuleName = computed(() => moduleName.value)

const currentSelectedSearch = computed(() => {
  const key = `${exactModuleName.value}SelectedSearch`
  const getter = pageComputed[key]
  return getter ? getter() || {} : {}
})

const searchCriterias = computed(() => {
  const key = `${exactModuleName.value}SearchCriterias`
  const getter = pageComputed[key]
  return getter ? getter() : undefined
})

const remoteDeploymentPageData = computed(() => {
  const key = `${exactModuleName.value}PageData`
  const getter = pageComputed[key]
  return getter ? getter() || {} : {}
})

currentPage.value = restoredPageFrom(remoteDeploymentPageData.value)

const listSize = computed(() => ({ size: 12 }))
const previewSize = computed(() => ({ size: 0 }))

function prepareAvailableColumns() {
  const name = moduleName.value
  allAvailableColumns.value = Object.freeze(getAvailableColumnsForTable(name))
  sortableColumnOptions.value = Object.freeze(
    allAvailableColumns.value.filter((c) => c.sortable).map((c) => ({ text: c.name, key: c.key }))
  )
}

function changeOrderedColumns() {
  const defaultListingColumns = prefComputed.defaultListingColumns
  const listing =
    typeof defaultListingColumns === 'function'
      ? defaultListingColumns(moduleName.value)
      : defaultListingColumns.value(moduleName.value)
  orderedColumns.value = Object.freeze(listing)
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

function handleSearchChange(search, refreshList) {
  refreshList()
}

function updateColumnPreferences(value, refreshFn) {
  const cols = value.map((v) => v.key)
  prefMethods
    .updateModulePreference({ moduleName: moduleName.value, columns: cols })
    .then(() => refreshFn())
}

function handleBulkUpdateErrors(errors) {
  bulkUpdateErrors.value = errors
}

function handleNewItemsReceived(items) {
  setItemIds(items.map(({ id }) => id))
}

function setItemIds(ids) {
  const key = `${exactModuleName.value}SetListIds`
  const setter = pageMethods[key]
  if (setter) setter(ids)
}

function handleItemSelected(item) {
  router.push(
    modules.getModuleRoute('remote-deployment', 'view', {
      params: { id: item.id, configType: moduleName.value },
    })
  )
}

function fetchData(limit, offset, sortedColumn) {
  const criterias = transformSearchCriteriasForServer(
    Constants.REMOTE_DEPLOYMENT,
    searchCriterias.value
  )
  return searchRemoteDeploymentApi(
    moduleName.value,
    props.defaultQualifications || criterias,
    limit,
    offset,
    sortedColumn
  ).then((data) => {
    const current = offset / limit + 1
    const setterKey = `${exactModuleName.value}SetPageData`
    const setter = pageMethods[setterKey]
    if (setter) {
      setter({ current })
    }
    return data
  })
}

function updateItem() {
  return Promise.resolve()
}

// Watches
watch(
  () => prefComputed.defaultListingColumns.value,
  () => {
    prepareAvailableColumns()
  },
  { immediate: true }
)

watch(
  () => prefComputed.userPreferences.value,
  () => changeOrderedColumns(),
  { immediate: true }
)

onMounted(() => {
  // fetchPage already runs once at module level (useInitRemoteDeploymentModule via
  // main.vue), which persists across list <-> detail navigation. Re-fetching here
  // would overwrite the user's applied search filter on every back-navigation remount.
  const searchKey = `${exactModuleName.value}Searches`
  const getSearches = pageComputed[searchKey]

  if (route.params.qualification) {
    const allSearches = (getSearches ? getSearches() : []) || []
    const search = allSearches.find(
      (s) => (s.systemName || '').toLowerCase() === String(route.params.qualification).toLowerCase()
    )
    if (search) {
      const selectKey = `${exactModuleName.value}SelectSearch`
      const selectFn = pageMethods[selectKey]
      if (selectFn) selectFn(search)
    }
  }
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
