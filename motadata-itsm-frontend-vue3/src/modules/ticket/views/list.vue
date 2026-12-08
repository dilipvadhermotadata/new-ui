<template>
  <div class="ticket-list-container">
    <AutoRefreshProvider
      :key="moduleName"
      :module-name="moduleName"
      @timer-count-change="timerCounter = $event"
    >
      <ListWithPreviewLayout
        ref="listWithPreviewLayoutRef"
        :resource-name="tc(moduleName, 2)"
        allow-keyboard-navigation
        :allow-kanban-view="moduleName === Constants.REQUEST"
        :fetch-fn="fetchData"
        :update-fn="updateItem"
        :columns="currentView === 'list' ? columns : subjectColumn"
        :view="currentView"
        :module-name="moduleName"
        default-sort="createdTime"
        :fetch-immediate="dashboardModuleName !== null"
        :hide-search-selector="searchTitle !== null"
        :allow-split-view="moduleName === Constants.REQUEST"
        :allow-calendar-view="moduleName === Constants.CHANGE"
        :back-link="backLink"
        :dashboard-module-name="dashboardModuleName"
        :default-qualifications="defaultQualifications"
        :search-title="searchTitle"
        @viewChange="currentView = $event"
        @navigate-to-item="navigateToItem"
        @pageChange="bulkUpdateErrors = null"
      >
        <template v-slot:title>
          {{ tc(moduleName, 2) }}
        </template>
        <template v-if="searchTitle !== null" v-slot:search-selector>
          <div class="inline-block ml-4 text-neutral cursor-pointer md-text-base flex-1">
            {{ searchTitle }}
          </div>
        </template>
        <!-- Temporarily removed dashboard module condition to show search bar -->
        <template v-if="dashboardModuleName !== null" v-slot:search>
          <span />
        </template>
        <template v-slot:grid-actions-before="{ refreshList, itemsLength, sortedColumn }">
          <span v-if="timerCounter" class="flex items-center mr-2">
            {{ t('auto_refresh_timer') }}
            <CallTimer
              :key="resetTimerCount"
              class="mx-1"
              type="decrement"
              :start-time="timerCounter"
            />
          </span>
          <ExportDrawer
            v-if="itemsLength"
            :module-name="moduleName"
            :default-selected-columns="defaultSelectedColumns"
            :create-fn="(data) => handleExportSubmit(data, sortedColumn)"
          >
            <template v-slot:trigger="{ open }">
              <MTooltip>
                <template v-slot:trigger>
                  <MButton
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    class="!mx-1"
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
            v-if="itemsLength"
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
                    variant="neutral-lighter"
                    :aria-label="t('download')"
                    :shadow="false"
                    class="!mx-1"
                  >
                    <MIcon name="download" size="md" />
                  </MButton>
                </template>
                {{ tc('download', 1) }}
              </MTooltip>
            </template>
          </ExportButton>
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                class="!mx-1"
                :aria-label="t('refresh')"
                @click="refreshList"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <ColumnSelector
            v-if="currentView !== 'split'"
            class="!mx-1"
            v-model="columns"
            :column-order="orderedColumns"
            :available-columns="allAvailableColumns"
            @change="($event) => updateColumnPreferences($event, refreshList)"
          />
        </template>
        <template v-slot:grid-actions-after>
          <ListPageActionMenu :module-name="moduleName" />
        </template>
        <template v-slot:bulk-update-error>
          <MRow v-if="bulkUpdateErrors && bulkUpdateErrors.length" class="px-2">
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
                  <!-- `underline` is Tailwind's; the `text-underline` this used
                       to carry is defined nowhere in the project, which is why
                       an inline text-decoration had been bolted on beside it. -->
                  <b
                    class="underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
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
            :mode="bulkActionsMode"
            @bulk-update-error="handleBulkUpdateErrors"
          />
        </template>
        <template v-slot:sort-controls="{ applySort, sortedColumn }">
          <div class="flex items-center w-full px-2">
            <div class="flex-1">
              <FlotoDropdownPicker
                as-input
                :options="sortableColumnOptions"
                :model-value="(sortedColumn || '').replace('-', '')"
                :allow-clear="false"
                @update:model-value="applySort($event)"
              />
            </div>
            <MButton
              variant="default"
              class="!ml-2 sort-button rounded"
              :shadow="false"
              @click="applySort((sortedColumn || '').replace('-', ''))"
            >
              <MIcon :name="`sort-amount-${/^-/.test(sortedColumn) ? 'up' : 'down'}`" size="md" />
            </MButton>
          </div>
        </template>
        <template v-slot:row="rowSlotData">
          <TableRow
            v-bind="rowSlotData"
            :disabled="isFormRuleQualifiedForEditOnLoad"
            :module-name="moduleName"
            :closed-status-id="closedStatusId || null"
            :resolved-status-id="resolvedStatusId || null"
            :is-required-fn="isRequiredFn"
          />
        </template>
        <template v-slot:detail="{ item, replaceItem }">
          <Transition name="placeholder">
            <DetailView
              :use-transition="false"
              :module-name="moduleName"
              :resource-id="item.id"
              :on-change="replaceItem"
            />
          </Transition>
        </template>
      </ListWithPreviewLayout>
    </AutoRefreshProvider>

    <!-- confirm modal for if ticket has secondarytickets and it gets closed -->
    <ConfirmCloseModal
      v-if="showConfirmCloseTicketModalFor > 0"
      :module-name="moduleName"
      @confirm="handleConfirmClose($event).finally(() => (showConfirmCloseTicketModalFor = null))"
      @cancel="showConfirmCloseTicketModalFor = null"
    >
      <template v-if="showChildMessasge" v-slot:message>
        {{
          t('confirm_close_related', {
            resource: tc(moduleName, 1),
            resources: tc(moduleName, 2),
          })
        }}
      </template>
    </ConfirmCloseModal>
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
    <DialogRulesConfirmModal
      ref="dialogRulesConfirmModalRef"
      :module-name="moduleName"
      @confirm="
        updateItem({ ...pendingChanges }, true, false)
          .then(resolveFn, rejectFn)
          .finally(() => dialogRulesConfirmModalRef.handleHide())
      "
    />
    <TicketFormEditModal
      v-if="formRulesContext?.showEditFormModal"
      :module-name="moduleName"
      :resource="formRulesContext?.updatedResource"
      :open="formRulesContext?.showEditFormModal"
      :submit-fn="handleSubmitEditFormFn"
      @cancel="formRulesContext?.handleHideEditFormModal"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, inject } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Bus from '@utils/emitter'
import Intersection from 'lodash/intersection'
import Pick from 'lodash/pick'
import CloneDeep from 'lodash/cloneDeep'

// Components
import CallTimer from '@components/call-timer.vue'
import AutoRefreshProvider from '@components/providers/auto-refresh-provider.vue'
import ExportDrawer from '@components/export/export-drawer.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import NoteRules from '@components/note-rules/note-rules.vue'
import DialogRulesConfirmModal from '@components/dialog-rules/dialog-rules.vue'
import ColumnSelector from '@components/crud/column-selector.vue'
import ListWithPreviewLayout from '../components/list-with-preview/list-with-preview-layout.vue'
import DetailView from '../components/detail.vue'
import BulkActions from '../components/bulk-actions.vue'
import ConfirmCloseModal from '../components/confirm-close-modal.vue'
import BulkUpdateErrorDrawer from '../components/bulk-update-error-drawer.vue'
import TableRow from '../components/list-table-row.vue'
import TicketFormEditModal from '../components/ticket-form-edit-modal.vue'
import ListPageActionMenu from '../components/list-page-actions-menu.vue'
import { useOpenPanels } from '@/composables/useOpenPanels'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'

// Pinia Stores
import { useStatusComputed, useStatusMethods } from '@state/status/helpers'
import { useFormMethods, useFormComputed } from '@/state/form/helpers'
import { usePageStore } from '@state/page/pageStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useMspConfigStore } from '@state/msp-config/mspConfigStore'
import { useLicenseComputed } from '@state/license/helpers'
import { useAuthStore } from '@state/auth/authStore'

// Utils and APIs
import { flattenFields } from '@data/form'
import {
  transformSearchCriteriasForServer,
  isArchivedQualExist,
  isSpamQualExist,
} from '@data/search'
import { executionTypeMap, userTypeMap, eventTypeMap } from '@data/form-rules'
import { getFormApi } from '@modules/form/form-api'
import { getChangedProperties } from '@utils/object-difference'
import { searchTicketsApi, updateApi, exportDataApi } from '../ticket-api'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import { getEncryptedPassword } from '@utils/password'
import { getServiceCatalogCustomRulesInfoApi } from '@modules/custom-rules/custom-rules-api'
import { downloadApi } from '@modules/reports/reports-api'
import { handleCheckRequiredNoteQualified } from '../helpers/check-required-note-field'
import Constants from '@constants'

// Component name
defineOptions({
  name: 'TicketList',
})

// Props
const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
})

// Router and i18n
const route = useRoute()
const { t, tc } = useI18n()

const { hasAiLicense } = useAiTextIntelligenceComputed(Constants.AI_SENTIMENT_ANALYSIS)

// Store instances
const status = useStatusComputed()
const pageStore = usePageStore()
const preferenceStore = usePreferenceStore()
const customRulesComputed = useCustomRulesComputed()
const mspConfigStore = useMspConfigStore()
const { availableModules } = useLicenseComputed()
const authStore = useAuthStore()
const formComputed = useFormComputed()
const { fetchForm } = useFormMethods()
const { fetch } = useStatusMethods()

// Inject contexts - with default fallback
const formRulesContext = inject('formRulesContext', {
  showEditFormModal: false,
  updatedResource: null,
  unTouchedResource: null,
  allAvailableFormRules: [],
  handleHideEditFormModal: () => {},
  applyFormRules: () => {},
  isFormRuleQualified: () => false,
  fetchServiceCatalogFormRules: () => Promise.resolve(),
  getFormRules: () => Promise.resolve(),
  setServiceCatalogFormFieldsForDetails: () => {},
})

// Template refs
const listWithPreviewLayoutRef = ref(null)
const noteDrawer = ref(null)
const dialogRulesConfirmModalRef = ref(null)

// Module name - make it reactive
const moduleName = computed(() => props.dashboardModuleName || route.params.ticketType || 'request')

// Constants
const subjectColumn = computed(() => [
  {
    name: t('subject'),
    key: 'subject',
    default: true,
    minWidth: '250px',
    width: '300px',
    disabled: true,
    order: 1,
  },
])

// Reactive data
const pendingChanges = ref(null)
const currentView = ref('list')
const showConfirmCloseTicketModalFor = ref(null)
const internalColumns = ref(null)
const showChildMessasge = ref(false)
const bulkUpdateErrors = ref(null)
const allAvailableColumns = ref([])
const customFieldColumns = ref([])
const columns = ref([])
const orderedColumns = ref([])
const sortableColumnOptions = ref([])
const exportProcessing = ref(false)
const serviceCatalogCustomRules = ref({})
const isFormRuleQualifiedForEditOnLoad = ref(false)
const timerCounter = ref(0)
const resetTimerCount = ref(1)

// Promise handlers
const resolveFn = ref(null)
const rejectFn = ref(null)
const formRulesResolveFn = ref(null)
const formRulesRejectFn = ref(null)

// Computed properties from stores
const enableMsp = computed(() => mspConfigStore.enableMsp)
const isPortalLogin = computed(() => authStore.isPortalLogin)
const attachmentPassword = computed(() => preferenceStore.attachmentPassword)
const theme = computed(() => preferenceStore.theme)
const defaultListingColumns = computed(() => preferenceStore.defaultListingColumns)
const defaultLayout = computed(() => preferenceStore.defaultLayout)
const userPreferences = computed(() => preferenceStore.preferences)

// Module-specific computed properties
const currentSelectedSearch = computed(() => {
  return pageStore.getPageProperty(moduleName.value, 'selectedSearch') || {}
})

const closedStatusId = computed(() => {
  const findStatus = status[`${moduleName.value}FindStatus`]
  if (findStatus && findStatus.value) {
    return findStatus.value('closed')?.id
  }
  return undefined
})

const resolvedStatusId = computed(() => {
  const findStatus = status[`${moduleName.value}FindStatus`]
  if (findStatus && findStatus.value) {
    return findStatus.value('resolved')?.id
  }
  return undefined
})

const defaultSelectedColumns = computed(() => {
  return columns.value.map((c) => c.key)
})

const formRulesUserTypeFilter = computed(() => {
  return [userTypeMap['all'], userTypeMap['technician'], userTypeMap['logged_in_user']]
})

const bulkActionsMode = computed(() => {
  const qualifications = currentSelectedSearch.value?.qualifications
  if (!qualifications) return undefined

  if (isSpamQualExist(qualifications)) return 'spam'
  if (isArchivedQualExist(qualifications)) return 'archive'
  return undefined
})

// Module form computed
const moduleForm = computed(() => {
  return formComputed[`${moduleName.value}Form`].value
})

const moduleHiddenFields = computed(() => {
  return formComputed[`${moduleName.value}HiddenFields`].value
})

const moduleNoteRequiredFields = computed(() => {
  return customRulesComputed.getFields(moduleName.value)
})

const moduleQualifiedRequiredNoteFields = computed(() => {
  return customRulesComputed.getQualifiedFields(moduleName.value)
})

const moduleDialogFields = computed(() => {
  return customRulesComputed.getDialogFields(moduleName.value)
})

const moduleQualifiedDialogFields = computed(() => {
  return customRulesComputed.getQualifiedDialogFields(moduleName.value)
})

// Methods - Define before watchers
const handleAutoRefresh = () => {
  refresh()
  resetTimerCount.value++
}

const getServiceCatalogCustomRules = async () => {
  try {
    const data = await getServiceCatalogCustomRulesInfoApi([])
    serviceCatalogCustomRules.value = data
  } catch (error) {
    console.error('Failed to fetch service catalog custom rules:', error)
  }
}

const updateColumnPreferences = async (value, refreshFn) => {
  const columnsToSave = value.map((v) => v.key)
  await preferenceStore.updateModulePreference({
    moduleName: moduleName.value,
    columns: columnsToSave,
  })
  refreshFn()
}

const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(defaultListingColumns.value(moduleName.value))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

const prepareAvailableColumns = () => {
  const allFields = flattenFields(moduleForm.value?.fields || [])
  const hiddenFields = moduleHiddenFields.value || []
  const filteredFields = allFields.filter(
    (f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].indexOf(
        f.type
      ) >= 0
  )

  const availableColumns = Object.freeze(
    getAvailableColumnsForTable(moduleName.value, filteredFields)
  )
  allAvailableColumns.value = availableColumns.filter(
    (column) => hiddenFields.indexOf(column.key) === -1
  )
  columns.value = columns.value.filter((column) => hiddenFields.indexOf(column.key) === -1)
  if (!enableMsp.value) {
    allAvailableColumns.value = allAvailableColumns.value.filter(
      (column) => column.key !== 'companyId'
    )
  }

  if (!hasAiLicense.value) {
    allAvailableColumns.value = allAvailableColumns.value.filter(
      (column) => column.key !== 'sentiment'
    )
  }

  sortableColumnOptions.value = Object.freeze(
    allAvailableColumns.value.filter((c) => c.sortable).map((c) => ({ text: c.name, key: c.key }))
  )
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

const { openPanel } = useOpenPanels()

const navigateToItem = (item) => {
  openPanel(item.id, route.params.ticketType, item.name)
}

const handleNoteAdded = async (data) => {
  const changes = { ...data, ...pendingChanges.value }
  // The dialog's confirm handler resolves resolveFn
  if (showDialogRule(changes)) {
    noteDrawer.value.closeForm()
    pendingChanges.value = changes
    return
  }
  const result = await updateItem(changes, true, false)
  pendingChanges.value = null
  noteDrawer.value.closeForm()
  resolveFn.value(result)
  return result
}

const fetchData = (searchCriterias, limit, offset, sortedColumn) => {
  return searchTicketsApi(
    moduleName.value,
    props.defaultQualifications || searchCriterias,
    limit,
    offset,
    sortedColumn
  )
}

const getServiceForm = async (serviceCatalogId) => {
  const data = await getFormApi(
    Constants.SERVICE_CATALOG,
    serviceCatalogId,
    {
      archived: true,
    },
    isPortalLogin.value
  )
  formRulesContext.setServiceCatalogFormFieldsForDetails(data.fields)
  return data
}

const handleCheckUpdatedFieldAvailableInNoteRequiredField = (
  noteRequiredFields,
  change,
  ticket
) => {
  let isUpdated = false
  noteRequiredFields.forEach((field) => {
    if (field in change && change[field] !== ticket[field]) {
      isUpdated = true
      return isUpdated
    }
  })
  return isUpdated
}

const getDialogRuleFields = (ticket) => {
  if (!ticket.serviceCatalogId) return []
  const serviceRules = serviceCatalogCustomRules.value[ticket.serviceCatalogId]
  if (serviceRules) return [serviceRules.dialogRules, serviceRules.qualifiedDialogRules]
  return [
    customRulesComputed.getDialogFields(Constants.SERVICE_CATALOG) || [],
    customRulesComputed.getQualifiedDialogFields(Constants.SERVICE_CATALOG) || {},
  ]
}

const showDialogRule = (ticket) =>
  dialogRulesConfirmModalRef.value?.showIfQualified(ticket, ...getDialogRuleFields(ticket))

const updateItem = async (ticket, forceUpdate = false, checkFormRules = true) => {
  // check form rules
  const promiseList = []
  if (ticket.serviceCatalogId) {
    promiseList.push(getServiceForm(ticket.serviceCatalogId))
    promiseList.push(formRulesContext.fetchServiceCatalogFormRules(ticket.serviceCatalogId))
  } else {
    promiseList.push(formRulesContext.getFormRules())
  }
  await Promise.all(promiseList)

  if (
    checkFormRules &&
    formRulesContext.isFormRuleQualified({
      executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
      userTypes: formRulesUserTypeFilter.value,
      eventType: eventTypeMap['change'],
      triggerFields: Object.keys(ticket),
    })
  ) {
    return new Promise((resolve, reject) => {
      formRulesContext.applyFormRules(
        { ...ticket },
        { externalApiQual: true },
        {
          executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
          userTypes: formRulesUserTypeFilter.value,
          eventType: eventTypeMap['change'],
          triggerFields: Object.keys(ticket),
        }
      )
      formRulesResolveFn.value = resolve
      formRulesRejectFn.value = reject
    })
  }

  let qualifiedRequiredNoteFields = null
  let noteRequiredFields = moduleNoteRequiredFields.value || []

  if (ticket.serviceCatalogId) {
    if (serviceCatalogCustomRules.value[ticket.serviceCatalogId]) {
      noteRequiredFields = serviceCatalogCustomRules.value[ticket.serviceCatalogId].noteRules
      qualifiedRequiredNoteFields =
        serviceCatalogCustomRules.value[ticket.serviceCatalogId].qualifiedRequiredNoteRules
    } else {
      noteRequiredFields = customRulesComputed.getFields(Constants.SERVICE_CATALOG) || []
      qualifiedRequiredNoteFields =
        customRulesComputed.getQualifiedFields(Constants.SERVICE_CATALOG) || {}
    }
  }

  let updatedFieldAvailableInNoteRequiredField = true
  if (
    formRulesContext.unTouchedResource &&
    Object.keys(formRulesContext.unTouchedResource).length
  ) {
    updatedFieldAvailableInNoteRequiredField = handleCheckUpdatedFieldAvailableInNoteRequiredField(
      noteRequiredFields,
      ticket,
      formRulesContext.unTouchedResource
    )
  }

  if (
    Intersection(noteRequiredFields, Object.keys(ticket)).length &&
    forceUpdate === false &&
    updatedFieldAvailableInNoteRequiredField &&
    handleCheckRequiredNoteQualified(
      ticket,
      noteRequiredFields,
      noteRequiredFields && qualifiedRequiredNoteFields
        ? qualifiedRequiredNoteFields
        : CloneDeep(moduleQualifiedRequiredNoteFields.value || {}),
      moduleName.value
    )
  ) {
    noteDrawer.value.openForm()
    formRulesContext.handleHideEditFormModal()
    return new Promise((resolve, reject) => {
      pendingChanges.value =
        formRulesContext.updatedResource && Object.keys(formRulesContext.updatedResource).length
          ? formRulesContext.updatedResource
          : ticket
      resolveFn.value = resolve
      rejectFn.value = reject
    })
  } else if (
    !forceUpdate &&
    !(
      Intersection(noteRequiredFields, Object.keys(ticket)).length &&
      handleCheckRequiredNoteQualified(
        ticket,
        noteRequiredFields,
        noteRequiredFields && qualifiedRequiredNoteFields
          ? qualifiedRequiredNoteFields
          : CloneDeep(moduleQualifiedRequiredNoteFields.value || {}),
        moduleName.value
      )
    ) &&
    showDialogRule(ticket)
  ) {
    formRulesContext.handleHideEditFormModal()
    return new Promise((resolve, reject) => {
      pendingChanges.value =
        formRulesContext.updatedResource && Object.keys(formRulesContext.updatedResource).length
          ? formRulesContext.updatedResource
          : ticket
      resolveFn.value = resolve
      rejectFn.value = reject
    })
  }

  if (ticket.statusId === closedStatusId.value && !forceUpdate && checkFormRules) {
    return new Promise((resolve, reject) => {
      showConfirmCloseTicketModalFor.value = ticket.id
      showChildMessasge.value = ticket.hasSecondaryTickets
      resolveFn.value = resolve
      rejectFn.value = reject
    })
  }

  return updateApi(moduleName.value, ticket)
}

const handleConfirmClose = async (event) => {
  const result = await updateItem(
    {
      ...event,
      id: showConfirmCloseTicketModalFor.value,
    },
    true
  )
  resolveFn.value(result)
  return result
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleExportSubmit = (data, sortedColumn) => {
  const requestData = {}
  const searchCriterias = pageStore.getPageProperty(moduleName.value, 'searchCriterias')
  const qualification = transformSearchCriteriasForServer(moduleName.value, searchCriterias)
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

const handleSubmitEditFormFn = async (data) => {
  const updatedData = Object.keys(formRulesContext.unTouchedResource || {}).length
    ? getChangedProperties(formRulesContext.unTouchedResource, data)
    : data
  const response = await updateItem({ ...updatedData, id: data.id }, false, false)
  formRulesContext.handleHideEditFormModal()
  formRulesResolveFn.value(response)
  return response
}

const isRequiredFn = (paramName) => {
  const fields = moduleForm.value.fields
  const currentField = (fields || []).find((f) => f.paramName === paramName)
  if (isPortalLogin.value) {
    return (currentField || {}).requesterRequired
  } else {
    return (currentField || {}).required
  }
}

const handleDownload = (data, sortedColumn) => {
  const requestData = {}
  const searchCriterias = pageStore.getPageProperty(moduleName.value, 'searchCriterias')
  const qualification = transformSearchCriteriasForServer(moduleName.value, searchCriterias)

  requestData.model = moduleName.value
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.value.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.qualification = props.defaultQualifications || qualification
  requestData.columns = requestedColumns
  return downloadApi(moduleName.value, requestData, sortedColumn)
}

const refresh = () => {
  if (listWithPreviewLayoutRef.value) {
    listWithPreviewLayoutRef.value.refresh()
  }
}

// Watchers - After all methods are defined
watch(
  () => moduleForm.value,
  () => {
    if (
      moduleForm.value &&
      [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].includes(
        moduleName.value
      )
    ) {
      prepareAvailableColumns()
    }
  }
)

watch(userPreferences, () => {
  changeOrderedColumns()
})

// Lifecycle hooks
onMounted(async () => {
  // Check for qualification in history state and select search
  const qualification = (window.history.state || {}).qualification
  if (qualification) {
    const unwatch = watch(
      () => pageStore.getPageProperty(moduleName.value, 'searches'),
      (searches) => {
        const search = (searches || []).find(
          (s) => (s.systemName || '').toLowerCase() === qualification.toLowerCase()
        )
        if (search) {
          pageStore.selectSearch(moduleName.value, search)
          unwatch()
        }
      },
      { immediate: true }
    )
  }

  // Fetch the form and status for the current module
  await Promise.all([fetchForm(moduleName.value), fetch(moduleName.value)])
  // Initial setup - moved after form fetch
  if (
    [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].includes(
      moduleName.value
    )
  ) {
    prepareAvailableColumns()
  }
  changeOrderedColumns()

  currentView.value = defaultLayout.value(moduleName.value)
  preferenceStore.fetch()

  const modules = availableModules.value || []
  if (moduleName.value === Constants.REQUEST && modules.indexOf(Constants.SERVICE_CATALOG) >= 0) {
    getServiceCatalogCustomRules()
  }

  Bus.on(`app:${moduleName.value}:list:refresh`, handleAutoRefresh)

  const allAvailableFormRules = formRulesContext?.allAvailableFormRules
  isFormRuleQualifiedForEditOnLoad.value = !!(allAvailableFormRules || []).length
})

onBeforeUnmount(() => {
  Bus.off(`app:${moduleName.value}:list:refresh`, handleAutoRefresh)
})

// Expose utilities for templates
defineExpose({
  isArchivedQualExist,
  isSpamQualExist,
})
</script>

<style lang="less">
.ticket-list-container {
  height: 100vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
}

.error-text-color {
  color: var(--secondary-red);
}
</style>
