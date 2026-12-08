<template>
  <div class="flex h-100 flex-col flex-1">
    <FlotoCrudContainer
      ref="crudContainerRef"
      :columns="columns"
      :fetch-fn="getProjects"
      :create-fn="createProject"
      :update-fn="updateProject"
      :delete-fn="deleteProject"
      :immediate="dashboardModuleName !== null"
      :module-name="moduleName"
      :resource-name="tc(moduleName)"
      class="h-100 resource-list-table-layout"
      :show-no-data="false"
      form-width="50%"
      :page="currentPage"
      :restore-through-refresh="searchTitle === null"
      @items-received="handleNewItemsReceived"
      @pageChange="bulkUpdateErrors = null"
    >
      <template #add-controls="{ create, refreshList, items, sortedColumn }">
        <FlotoPageHeader :use-padding="true" :back-link="backLink">
          <template v-slot:title>
            {{ tc(moduleName, 2) }}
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
              class="mx-0.5"
              :module-name="moduleName"
              :default-selected-columns="defaultSelectedColumns"
              :create-fn="(data) => handleExportSubmit(data, sortedColumn)"
            >
              <template v-slot:trigger="{ open }">
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton shape="circle" variant="neutral-lighter" :shadow="false" @click="open">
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
                  {{ tc('download') }}
                </MTooltip>
              </template>
            </ExportButton>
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
            <ListPageActionMenu :module-name="moduleName" :items="items" @refresh="refreshList" />
          </template>
        </FlotoPageHeader>
        <MRow>
          <MCol v-if="!dashboardModuleName" class="mb-2 mx-2">
            <slot name="search" :refresh-list="refreshList">
              <FlotoSearchBar
                :module-name="moduleName"
                :persist-criteria="true"
                :addition-search-params="additionSearchParams"
                :exclude-search-params="
                  hasProjectRequesterLicense ? ['technicianId', 'createdById'] : []
                "
                :default-value="currentSelectedSearch.qualifications"
                @change="refreshList"
              />
            </slot>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form> </template>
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
                        :shrink-table="true"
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
                    </ActiveTechniciansProvider>
                  </div>
                </FlotoScrollView>
              </FlotoFixedView>
            </MCol>
          </MRow>
        </div>
      </template>
    </FlotoCrudContainer>
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
    <DialogRulesConfirmModal
      ref="dialogRulesConfirmModalRef"
      :module-name="moduleName"
      @confirm="handleConfirmDialogRule"
    />
  </div>
</template>

<script setup>
/**
 * Project List View - Vue 3 Composition API
 * Handles project listing, filtering, and inline editing
 */
import { useI18n } from '@/composables/useI18n'
import { restoredPageFrom } from '@utils/restored-page'
import constants from '@constants'
import { flattenFields, getOperatorMaps } from '@data/form'
import { dropdownTypeMap } from '@data/qualification'
import {
  isArchivedQualExist,
  isSpamQualExist,
  transformSearchCriteriasForServer,
} from '@data/search'
import { generateId } from '@utils/id'
import { getEncryptedPassword } from '@utils/password'
import CloneDeep from 'lodash/cloneDeep'
import Intersection from 'lodash/intersection'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { useFormStore } from '@/state/form/formStore'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useModulesStore } from '@/state/modulesStore'

import ColumnSelector from '@components/crud/column-selector.vue'
import DialogRulesConfirmModal from '@components/dialog-rules/dialog-rules.vue'
import ExportDrawer from '@components/export/export-drawer.vue'
import NoteRules from '@components/note-rules/note-rules.vue'
import ActiveTechniciansProvider from '@components/providers/active-technicians-provider.vue'
import ListTable from '@components/table/list-table.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import { downloadApi } from '@modules/reports/reports-api'
import BulkActions from '../components/bulk-actions.vue'
import BulkUpdateErrorDrawer from '../components/bulk-update-error-drawer.vue'
import ListPageActionMenu from '../components/list-page-actions-menu.vue'
import TableRow from '../components/list-table-row.vue'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import { createApi, deleteApi, exportDataApi, searchProjectsApi, updateApi } from '../project-api'

defineOptions({
  name: 'ProjectList',
})

const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
  selectable: { type: Boolean, default: true },
})

const { t, tc } = useI18n()
const router = useRouter()

const { projectForm } = useFormComputed()
const { mspEnabled, hasProjectRequesterLicense: hasProjectLicense } = useLicenseComputed()
const {
  defaultListingColumns,
  pageSize,
  preferences,
  attachmentPassword: prefAttachmentPassword,
} = usePreferenceComputed()
const {
  projectSearchCriterias: getProjectSearchCriterias,
  projectPageData: getProjectPageData,
  projectSelectedSearch: getProjectSelectedSearch,
} = usePageComputed()
const { setPageData, setPageListIds } = usePageMethods()
const { updateModulePreference } = usePreferenceMethods()
const customRulesComputed = useCustomRulesComputed()
const modulesStore = useModulesStore()

const currentPage = ref(1)
const columns = ref([])
const orderedColumns = ref([])
const allAvailableColumns = ref([])
const bulkUpdateErrors = ref(null)
const pendingChanges = ref(null)

const crudContainerRef = ref(null)
const noteDrawer = ref(null)
const dialogRulesConfirmModalRef = ref(null)

const moduleName = computed(() => props.dashboardModuleName || constants.PROJECT)

const { fetchProjectForm } = useFormMethods()
const formStore = useFormStore()

// Computed from helpers
// License helpers don't use storeToRefs - no .value needed
const hasProjectRequesterLicense = computed(() => hasProjectLicense)
const enableMsp = computed(() => mspEnabled)
// Preference helpers use storeToRefs - .value IS needed
const userPreferences = computed(() => preferences.value)
const attachmentPassword = computed(() => prefAttachmentPassword.value)

// Page store computed properties
const projectSearchCriterias = computed(() => getProjectSearchCriterias() || [])
const projectPageData = computed(() => getProjectPageData() || {})
const projectSelectedSearch = computed(() => getProjectSelectedSearch() || {})

currentPage.value = restoredPageFrom(projectPageData.value)

// Vue 2 compatible computed properties
const currentSelectedSearch = computed(() => projectSelectedSearch.value || {})
const defaultSelectedColumns = computed(() => columns.value.map((c) => c.key))
const searchCriterias = computed(() => projectSearchCriterias.value)

const additionSearchParams = computed(() => {
  if (hasProjectRequesterLicense.value) {
    return [
      {
        key: generateId(),
        name: `${tc('owner')}`,
        paramName: 'technicianId',
        inputType: 'requester',
        valueType: 'long',
        vuexOptionKey: 'requesterOptions',
        options: dropdownTypeMap.assignee().options,
        showOnSupportPortal: true,
        exclusive: true,
        operators: [...getOperatorMaps().listWithEqual],
        allowedModules: [constants.PROJECT],
      },
      {
        key: generateId(),
        name: `${tc('created_by')}`,
        paramName: 'createdById',
        inputType: 'requester',
        valueType: 'long',
        vuexOptionKey: 'requesterOptions',
        exclusive: true,
        operators: [...getOperatorMaps().list],
        allowedModules: [constants.PROJECT],
      },
    ]
  }
  return []
})

// Additional reactive data for methods
const resolveFn = ref(null)
const rejectFn = ref(null)

// Methods
const getProjects = (...args) => {
  const searchCriteriasValue = transformSearchCriteriasForServer(
    moduleName.value,
    searchCriterias.value
  )
  return searchProjectsApi(props.defaultQualifications || searchCriteriasValue, ...args).then(
    (response) => {
      const limit = args[0]
      const offSet = args[1]
      const current = offSet / limit + 1
      // Update page data with current page info
      setPageData(moduleName.value, { current })
      return response
    }
  )
}

const createProject = () => {
  // Navigate to create page using modulesStore
  router.push(modulesStore.getModuleRoute('project', 'create'))
}

const updateProject = (data, forceUpdate = false) => {
  // Get note required fields from custom rules store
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

const deleteProject = ({ id }) => {
  return deleteApi(id)
}

const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(defaultListingColumns.value(moduleName.value))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

const prepareAvailableColumns = () => {
  const form = formStore.getFormByModule(constants.PROJECT)
  const allFields = flattenFields(form?.fields || [])
  const filteredFields = allFields.filter(
    (f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].indexOf(
        f.type
      ) >= 0
  )
  const availableColumns = Object.freeze(getAvailableColumnsForTable(filteredFields, { t, tc }))
  if (!enableMsp.value) {
    allAvailableColumns.value = availableColumns.filter((column) => column.key !== 'companyId')
  } else {
    allAvailableColumns.value = availableColumns
  }
}

const updateColumnPreferences = (value, refreshFn) => {
  const columnsData = value.map((v) => v.key)
  const moduleNameValue = moduleName.value
  updateModulePreference({
    moduleName: moduleNameValue,
    columns: columnsData,
  }).then(() => refreshFn())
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
  const qualification = transformSearchCriteriasForServer(moduleName.value, searchCriteriasValue)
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

const handleDownload = (data, sortedColumn) => {
  const requestData = {}
  const searchCriteriasValue = searchCriterias.value
  const qualification = transformSearchCriteriasForServer(moduleName.value, searchCriteriasValue)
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

const handleNewItemsReceived = (items) => {
  setItemIds(items.map(({ id }) => id))
}

const setItemIds = (ids) => {
  // Update list IDs in page store
  setPageListIds(moduleName.value, ids)
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

const handleNoteAdded = (data) => {
  const changes = { ...data, ...pendingChanges.value }
  if (dialogRulesConfirmModalRef.value?.showIfQualified(changes)) {
    noteDrawer.value.closeForm()
    pendingChanges.value = changes
    return Promise.resolve()
  }
  return updateProject(changes, true).then((data) => {
    noteDrawer.value.closeForm()
    pendingChanges.value = null
    resolveFn.value(data)
  })
}

const handleConfirmDialogRule = () => {
  return updateProject({ ...pendingChanges.value }, true).then((data) => {
    dialogRulesConfirmModalRef.value.handleHide()
    pendingChanges.value = null
    resolveFn.value(data)
  })
}

// Lifecycle hooks
onMounted(async () => {
  await fetchProjectForm()
  // Project form is already loaded via useFormComputed
  prepareAvailableColumns()
  changeOrderedColumns()
})

watch(
  () => formStore.forms[constants.PROJECT],
  () => {
    prepareAvailableColumns()
  }
)

watch(userPreferences, () => {
  changeOrderedColumns()
})
</script>
