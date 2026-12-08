<template>
  <div class="flex h-100 flex-col flex-1">
    <FlotoCrudContainer
      ref="crudContainerRef"
      :columns="columns"
      :fetch-fn="getProjects"
      :create-fn="createProject"
      :update-fn="updateProject"
      :delete-fn="deleteProject"
      :module-name="moduleName"
      :resource-name="tc(moduleName)"
      class="h-100 resource-list-table-layout"
      :show-no-data="false"
      form-width="50%"
      :page="currentPage"
      @pageChange="bulkUpdateErrors = null"
    >
      <template v-slot:add-controls="{ create, refreshList, items }">
        <FlotoPageHeader :back-link="backLink">
          <template v-slot:title>
            {{ tc(moduleName, 2) }}
          </template>
          <template v-slot:title-append>
            <FlotoScrollDropdown
              v-model="selectedSearch"
              class="header-selector search-selector"
              :options="projectRequesterSearchOptions"
              @update:model-value="refreshList"
            >
              <template v-slot:trigger>
                <div
                  ref="trigger"
                  tabindex="0"
                  role="button"
                  class="inline-block ml-4 text-neutral cursor-pointer md-text-base font-normal search-selector-trigger"
                  @keydown="handleKeyDown"
                >
                  {{
                    __t(
                      (projectRequesterSearchOptions.find((o) => o.key === selectedSearch) || {})
                        .text
                    )
                  }}
                  <MIcon name="chevron-down" class="ml-1" size="md" />
                </div>
              </template>
              <template v-slot:menu-item="{ item, selectItem }">
                <a
                  tabindex="0"
                  href="javascript:;"
                  :aria-label="__t(item.text)"
                  class="item-link flex-1"
                  @click.stop="selectItem(item)"
                >
                  {{ __t(item.text) }}
                </a>
              </template>
            </FlotoScrollDropdown>
          </template>
          <template v-slot:after-title>
            <ExportDrawer
              v-if="(items || []).length > 0"
              class="mx-1"
              :module-name="moduleName"
              :default-selected-columns="defaultSelectedColumns"
              :create-fn="handleExportSubmit"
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
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  shape="circle"
                  variant="neutral-lighter"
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
              :value="columns"
              :column-order="orderedColumns"
              :available-columns="allAvailableColumns"
              @change="($event) => updateColumnPreferences($event, refreshList)"
            />
          </template>
        </FlotoPageHeader>
        <MRow class="!mx-1">
          <MCol>
            <FlotoSearchBar
              :allow-save-search="false"
              :persist-criteria="true"
              :persist-key="searchKey"
              :module-name="moduleName"
              :addition-search-params="additionSearchParams"
              :exclude-search-params="
                hasProjectRequesterLicense ? ['technicianId', 'createdById'] : []
              "
              @change="applyCriteria($event, refreshList)"
            />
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
            isSpamQualExist(searchCriterias.quals)
              ? 'spam'
              : isArchivedQualExist(searchCriterias.quals) ||
                  selectedSearch === 'all_archived_project'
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
import { ref, computed, watch, onMounted } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import Intersection from 'lodash/intersection'
import Pick from 'lodash/pick'
import { flattenFields, getOperatorMaps } from '@data/form'
import {
  dropdownTypeMap,
  buildRelationalQualificationStructure,
  transformBatchQualForServer,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { isArchivedQualExist, isSpamQualExist } from '@data/search'
import ColumnSelector from '@components/crud/column-selector.vue'
import ExportDrawer from '@components/export/export-drawer.vue'
import ListTable from '@components/table/list-table.vue'
import TableRow from '../components/list-table-row.vue'
import BulkActions from '../components/bulk-actions.vue'
import BulkUpdateErrorDrawer from '../components/bulk-update-error-drawer.vue'
import { getAvailableColumnsForTable } from '../helpers/support-portal-project-table-column'
import { searchProjectsApi, createApi, updateApi, exportDataApi } from '../project-api'
import ActiveTechniciansProvider from '@components/providers/active-technicians-provider.vue'
import NoteRules from '@components/note-rules/note-rules.vue'
import DialogRulesConfirmModal from '@components/dialog-rules/dialog-rules.vue'
import { getEncryptedPassword } from '@utils/password'
import { generateId } from '@utils/id'
import { getFieldByRequesterAccess } from '@modules/support-portal/helpers/field-access'

// Composables
import { useI18n } from '@/composables/useI18n'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { useFormStore } from '@/state/form/formStore'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useAuthComputed } from '@/state/auth/helpers'

defineOptions({ name: 'ProjectRequesterList' })
// Props
const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
  selectable: { type: Boolean, default: true },
})

// Composables
const { t, __t, tc } = useI18n()

// Store composables
const { projectForm } = useFormComputed()
const formStore = useFormStore()
const {
  defaultListingColumnsForSupportPortal,
  defaultLayout,
  userPreferences,
  attachmentPassword,
} = usePreferenceComputed()
const { updateModulePreference } = usePreferenceMethods()
const { hasProjectRequesterLicense } = useLicenseComputed()
const { enableMsp } = useMspConfigComputed()
const customRulesComputed = useCustomRulesComputed()
const { user } = useAuthComputed()

// Constants and utilities
const moduleName = props.dashboardModuleName || 'project'

// Reactive data
const projectRequesterSearchOptions = ref([
  { text: 'all_open_project', key: 'all_open_project' },
  { text: 'my_open_project', key: 'my_open_project' },
  { text: 'project_due_in_month', key: 'project_due_in_month' },
  { text: 'all_completed_project', key: 'all_completed_project' },
  { text: 'all_project', key: 'all_project' },
  { text: 'all_archived_project', key: 'all_archived_project' },
])
const currentPage = ref(1)
const columns = ref([])
const orderedColumns = ref([])
const allAvailableColumns = ref([])
const bulkUpdateErrors = ref(null)
const selectedSearch = ref('all_open_project')
const pendingChanges = ref(null)
// Own key: `project` is the technician Project list's entry.
const searchKey = `${moduleName}_requester`
const searchCriterias = ref(usePersistedSearch(moduleName, { key: searchKey }))

// Refs
const crudContainerRef = ref(null)
const noteDrawer = ref(null)
const dialogRulesConfirmModalRef = ref(null)
const trigger = ref(null)
const sortableColumnOptions = ref([])

// Computed properties
const defaultSelectedColumns = computed(() => columns.value.map((c) => c.key))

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
        allowedModules: ['project'],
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
        allowedModules: ['project'],
      },
    ]
  }
  return []
})

// Define functions before watchers to avoid initialization errors
const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(defaultListingColumnsForSupportPortal.value(moduleName))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

const prepareAvailableColumns = () => {
  const form = formStore.getFormByModule('project')
  const allFields = flattenFields(form?.fields || [])
  const filteredFields = allFields.filter(
    (f) =>
      [
        'text',
        'radio',
        'dropdown',
        'dependent',
        'datetime',
        'number',
        'url',
        'currency',
        'SystemFieldRest',
      ].indexOf(f.type) >= 0 &&
      f.useOnPortal &&
      ['description', 'displayName', 'fileAttachments'].indexOf(f.paramName) === -1
  )

  const flattenFilteredFields = flattenFields(filteredFields)
  let fields = getFieldByRequesterAccess(flattenFilteredFields, user.value).filter(
    (f) => f.inputType !== 'vendor'
  )

  const availableColumns = Object.freeze(getAvailableColumnsForTable(fields))

  if (!enableMsp.value) {
    allAvailableColumns.value = availableColumns.filter((column) => column.key !== 'companyId')
  } else {
    allAvailableColumns.value = availableColumns
  }
  sortableColumnOptions.value = Object.freeze(
    availableColumns.filter((c) => c.sortable).map((c) => ({ text: c.name, key: c.key }))
  )
}

// Watchers
watch(
  () => formStore.forms['project'],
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
  document.title = tc(moduleName, 2)
  fetchPreferences()
})
// Methods
const buildSearchQualification = () => {
  switch (selectedSearch.value) {
    case 'all_project':
      return []
    case 'project_due_in_month':
      return [
        buildRelationalQualificationStructure('endDate', 'equal', 'this_month', 'variable', 'db'),
      ]
    case 'my_open_project':
      return [
        transformBatchQualForServer(
          [
            buildRelationalQualificationStructure(
              'projectStatus',
              'not_in',
              ['closed', 'cancelled'],
              'enum',
              'db'
            ),
            buildRelationalQualificationStructure(
              'technicianId',
              'equal',
              'current_user',
              'variable',
              'db'
            ),
          ],
          'and'
        ),
      ]
    case 'all_completed_project':
      return [
        buildRelationalQualificationStructure('projectStatus', 'in', ['closed'], 'enum', 'db'),
      ]
    case 'all_open_project':
      return [
        buildRelationalQualificationStructure(
          'projectStatus',
          'not_in',
          ['closed', 'cancelled'],
          'enum',
          'db'
        ),
      ]
    case 'all_archived_project':
      return [buildRelationalQualificationStructure('removed', 'equal', true, 'boolean', 'db')]
    default:
      return []
  }
}

const handleKeyDown = ($event) => {
  // ' ' => spacebar
  if ($event instanceof KeyboardEvent && $event.key !== ' ') {
    return
  }
  trigger.value.click()
}

const applyCriteria = (searchCriteriasParam, refreshList) => {
  searchCriterias.value = searchCriteriasParam
  refreshList()
}
const getProjects = (...args) => {
  let criterias
  if (searchCriterias.value) {
    criterias = {
      ...searchCriterias.value,
      quals: [...searchCriterias.value.quals, ...buildSearchQualification()],
    }
  } else {
    criterias = buildFlatQualificationStructure(buildSearchQualification())
  }
  return searchProjectsApi(criterias, ...args).then((response) => {
    return response
  })
}

const createProject = (data) => {
  return createApi(data)
}

const updateProject = (data, forceUpdate = false) => {
  const noteRequiredFields = CloneDeep(customRulesComputed[`${moduleName}NoteRequiredFields`] || [])
  if (Intersection(noteRequiredFields, Object.keys(data)).length && forceUpdate === false) {
    noteDrawer.value.openForm()
    return new Promise((resolve, reject) => {
      pendingChanges.value = data
      resolveFn = resolve
      rejectFn = reject
    })
  } else if (!forceUpdate && dialogRulesConfirmModalRef.value?.showIfQualified(data)) {
    return new Promise((resolve, reject) => {
      pendingChanges.value = data
      resolveFn = resolve
      rejectFn = reject
    })
  }
  return updateApi(data)
}

const deleteProject = ({ id }) => {}

// Promise resolve/reject functions for async operations
let resolveFn = null
let rejectFn = null
const updateColumnPreferences = (value, refreshFn) => {
  const columns = value.map((v) => v.key)
  updateModulePreference({
    moduleName,
    columnsForSupportPortal: columns,
  }).then(() => refreshFn())
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleExportSubmit = (data) => {
  const requestData = {}
  const qualification = searchCriterias.value
  requestData.model = moduleName
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) =>
    requestedColumns.push({
      propKey: c,
      orderNumber: i + 1,
    })
  )
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || qualification
  return exportDataApi(requestData)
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
    resolveFn(data)
  })
}

const handleConfirmDialogRule = () => {
  return updateProject({ ...pendingChanges.value }, true).then((data) => {
    dialogRulesConfirmModalRef.value.handleHide()
    pendingChanges.value = null
    resolveFn(data)
  })
}

// Add missing methods from PreferenceMethods
const fetchPreferences = () => {
  // This method should be implemented based on the preference store
  // For now, we'll call the methods we need
  changeOrderedColumns()
}

// Add utility functions used in template
// const isArchivedQualExist = isArchivedQualExist
// const isSpamQualExist = isSpamQualExist
</script>
