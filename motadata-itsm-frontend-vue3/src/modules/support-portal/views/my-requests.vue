<template>
  <div class="flex h-100 flex-col flex-1">
    <FlotoCrudContainer
      :fetch-fn="getMyRequests"
      as-table
      :columns="columns"
      :show-no-data="false"
      allow-keyboard-navigation
      @select-item="handleViewDetail"
    >
      <template #add-controls="{ refreshList, items }">
        <FlotoPageHeader>
          <template #title>
            {{ tc('request', 2) }}
          </template>
          <template #title-append>
            <FlotoScrollDropdown
              v-model="selectedSearch"
              class="header-selector search-selector !flex"
              :options="ticketSearchOptions"
              @update:model-value="refreshList"
            >
              <template #trigger>
                <div
                  ref="trigger"
                  tabindex="0"
                  role="button"
                  class="inline-block ml-4 text-neutral cursor-pointer md-text-base font-normal search-selector-trigger"
                  @keydown="handleKeyDown"
                >
                  {{ __t((ticketSearchOptions.find((o) => o.key === selectedSearch) || {}).text) }}
                  <MIcon name="chevron-down" size="md" class="ms-1" />
                </div>
              </template>
              <template #menu-item="{ item, selectItem }">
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
          <template #after-title>
            <FlotoLink
              v-if="supportPortalConfigComputed.allowRequesterToCreateIncidents"
              id="import-btn"
              class="!mx-1"
              :to="
                modulesStore.getModuleRoute('support-portal', 'import-csv-list', {
                  params: {
                    moduleName: moduleName || Constants.REQUEST,
                  },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton
                    variant="neutral-lighter"
                    class="text-neutral"
                    :shadow="false"
                    shape="circle"
                    :aria-label="t('import')"
                  >
                    <MIcon name="file-import" size="md" />
                  </MButton>
                </template>
                {{ t('import') }}
              </MTooltip>
            </FlotoLink>
            <ExportDrawer
              v-if="items.length > 0"
              :module-name="moduleName"
              :default-selected-columns="defaultSelectedColumns"
              :create-fn="handleExportSubmit"
              :supported-data-fn="getSupportedData"
            >
              <template #trigger="{ open }">
                <MTooltip>
                  <template #trigger>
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
            <MTooltip>
              <template #trigger>
                <MButton
                  class="!mx-1"
                  variant="neutral-lighter"
                  shape="circle"
                  :shadow="false"
                  :aria-label="t('refresh')"
                  @click="handleRefresh(refreshList)"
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
        <MRow>
          <MCol class="!mx-2">
            <FlotoSearchBar
              v-model="searchCriteria"
              :allow-save-search="false"
              :persist-criteria="true"
              :persist-key="searchKey"
              :module-name="Constants.REQUEST"
              :exclude-search-params="getExcludedSearchParams"
              @change="refreshList"
            />
          </MCol>
        </MRow>
      </template>
      <template #form>
        <span />
      </template>
      <template #list-items="listSlotData">
        <div class="w-full flex flex-col flex-1">
          <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
            <MCol v-bind="{ size: 24 }" class="flex flex-col overflow-hidden">
              <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                <FlotoScrollView class="h-full">
                  <div
                    class="flex flex-col min-w-0"
                    :class="{
                      'flex-1 h-full': listSlotData.items.length === 0,
                    }"
                  >
                    <RequestListTable
                      v-if="listSlotData.items.length >= 0"
                      :key="`${columns.length}`"
                      :shrink-table="true"
                      :selectable="false"
                      :resource-name="tc(moduleName)"
                      :columns="columns"
                      view="list"
                      show-no-data
                      v-bind="listSlotData"
                      @update="listSlotData.update"
                      @item-click="listSlotData.activateItem"
                    >
                      <template #row="rowSlotData">
                        <RequestTableRow v-bind="rowSlotData" :module-name="moduleName" />
                      </template>
                    </RequestListTable>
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
import { useRouter } from 'vue-router'
import Pick from 'lodash/pick'
import {
  transformBinaryQualForServer,
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { usePageComputed, usePageMethods } from '@state/page/helpers'
import {
  useSupportPortalConfigComputed,
  useSupportPortalConfigMethods,
} from '@state/support-portal-config/helpers'
import { getMyRequestsApi } from '../support-portal-api'
import { useStatusComputed } from '@state/status/helpers'
import { useAuthComputed } from '@state/auth/helpers'
import { getFieldByRequesterAccess } from '@modules/support-portal/helpers/field-access'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import ColumnSelector from '@components/crud/column-selector.vue'
import { getAvailableColumnsForTable } from '../helpers/request-table-columns'
import { flattenFields } from '@data/form'
import { useFormComputed, useFormMethods } from '@state/form/helpers'
import RequestListTable from '../components/request-list-table.vue'
import RequestTableRow from '../components/request-list-table-row.vue'
import ExportDrawer from '@components/export/export-drawer.vue'
import { getEncryptedPassword } from '@utils/password'
import { exportDataApi, getExportAvailableColumnsApi } from '@modules/ticket/ticket-api'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@composables/useModules'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'MyRequests',
})

// Router and composables
const router = useRouter()
const { t, tc, __t, __tc } = useI18n()
const modules = useModules()

// Store composables
const { requestStatus } = useStatusComputed()
const supportPortalConfigComputed = useSupportPortalConfigComputed()
const { fetchConfigs } = useSupportPortalConfigMethods()
const { userPreferences, defaultListingColumnsForSupportPortal, attachmentPassword } =
  usePreferenceComputed()
const preferenceMethods = usePreferenceMethods()
const formComputed = useFormComputed()
const authComputed = useAuthComputed()
const pageComputed = usePageComputed()
const pageMethods = usePageMethods()
const modulesStore = useModulesStore()

// Static data
const ticketSearchOptions = [
  { text: 'all_request', key: 'all_request' },
  { text: 'all_open_inprogress', key: 'all_open_inprogress' },
  { text: 'all_pending', key: 'all_pending' },
  { text: 'all_resolved_closed', key: 'all_resolved_closed' },
]
const moduleName = Constants.REQUEST

// Own key: `request` is the technician Request list's entry.
const searchKey = 'support_portal_request'

// Reactive data
const searchCriteria = ref(usePersistedSearch(moduleName, { key: searchKey }))
const selectedSearch = ref('all_request')
const allAvailableColumns = ref([])
const columns = ref([])
const orderedColumns = ref([])
const trigger = ref(null)
// Computed properties
const openStatusId = computed(() => {
  return requestStatus.value.find((status) => status.systemName === 'Open').key
})

const resolvedStatusId = computed(() => {
  return requestStatus.value.find((status) => status.systemName === 'Resolved').key
})

const closedStatusId = computed(() => {
  return requestStatus.value.find((status) => status.systemName === 'Closed').key
})

const defaultSelectedColumns = computed(() => {
  return columns.value.map((c) => c.key)
})

const getExcludedSearchParams = computed(() => {
  return [
    'requesterId',
    supportPortalConfigComputed.allowRequesterToAccestTicketApprovalTab.value
      ? ''
      : 'approvalStatus',
    supportPortalConfigComputed.allowRequestDueBy.value ? '' : 'dueBy',
    supportPortalConfigComputed.allowRequesterToAccestTicketSignatureTab.value
      ? ''
      : 'digitalSignatureApprovalStatus',
  ]
})

const getAccessViolatedColumns = computed(() => {
  let hideColumns = []
  if (!supportPortalConfigComputed.allowRequesterToAccestTicketApprovalTab.value) {
    hideColumns.push('approvalStatus')
  }
  if (!supportPortalConfigComputed.allowRequestDueBy.value) {
    hideColumns.push('dueBy')
  }
  if (!supportPortalConfigComputed.allowRequesterToAccestTicketSignatureTab.value) {
    hideColumns.push('digitalSignatureApprovalStatus')
  }
  return hideColumns
})
// Methods
// Portal config is otherwise only read at layout boot, so an admin toggling e.g. the
// signature tab would not surface here until a hard reload.
const handleRefresh = (refreshFn) =>
  Promise.resolve(fetchConfigs())
    .catch(() => {})
    .finally(() => refreshFn())

const prepareAvailableColumns = () => {
  const requestForm = formComputed.requestForm.value
  const allFields = flattenFields(requestForm.fields || [])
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
      [
        'templateId',
        'fileAttachments',
        'subject',
        // 'statusId',
        'requester',
        'description',
        'ccEmailSet',
        'tags',
        'transitionModelId',
      ].indexOf(f.paramName) === -1
  )
  const flattenFilteredFields = flattenFields(filteredFields)
  let fields = getFieldByRequesterAccess(flattenFilteredFields, authComputed.user).filter(
    (f) => f.inputType !== 'vendor'
  )
  allAvailableColumns.value = Object.freeze(
    getAvailableColumnsForTable(fields, getAccessViolatedColumns.value)
  )
  changeOrderedColumns()
}

const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(defaultListingColumnsForSupportPortal.value(moduleName))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

// Watchers
watch(
  [() => formComputed.requestForm.value, getAccessViolatedColumns],
  () => {
    prepareAvailableColumns()
  },
  { immediate: true }
)

watch(
  () => userPreferences.value,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)
const handleKeyDown = ($event) => {
  // ' ' => spacebar
  if ($event instanceof KeyboardEvent && $event.key !== ' ') {
    return
  }
  // Note: trigger ref needs to be defined in template
  trigger.value?.click()
}

const updateColumnPreferences = (value, refreshFn) => {
  const columnKeys = value.map((v) => v.key)
  preferenceMethods
    .updateModulePreference({
      moduleName: moduleName,
      columnsForSupportPortal: columnKeys,
    })
    .then(() => refreshFn())
}
const handleViewDetail = (item) => {
  router.push({
    name: 'support-portal.view-request',
    params: { id: item.id },
  })
}

const buildSearchQualification = () => {
  switch (selectedSearch.value) {
    case 'all_requests':
      return []
    case 'all_open_inprogress':
      return [
        transformBinaryQualForServer(
          buildRelationalQualificationStructure('statusId', 'in', 'in_progress', 'variable', 'db'),
          buildRelationalQualificationStructure(
            'statusId',
            'equal',
            openStatusId.value,
            'long',
            'db'
          ),
          'or'
        ),
      ]
    case 'all_pending':
      return [buildRelationalQualificationStructure('statusId', 'in', 'pending', 'variable', 'db')]
    case 'all_resolved_closed':
      return [
        buildRelationalQualificationStructure(
          'statusId',
          'in',
          [resolvedStatusId.value, closedStatusId.value],
          'long',
          'db'
        ),
      ]
    default:
      return []
  }
}
const getMyRequests = (limit, offset) => {
  let criterias
  if (searchCriteria.value) {
    criterias = {
      ...searchCriteria.value,
      quals: [...searchCriteria.value.quals, ...buildSearchQualification()],
    }
  } else {
    criterias = buildFlatQualificationStructure(buildSearchQualification())
  }
  return getMyRequestsApi(criterias, limit, offset)

  // .then((data) => {
  //   return {
  //     ...data,
  //     items: data.items.map((x) => ({
  //       ...x,
  //       readOnlyStatusId: getReadOnlyStatus(x.statusId),
  //     })),
  //   }
  // })
}

const getSupportedData = () => {
  return getExportAvailableColumnsApi(Constants.REQUEST, {})
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}
const handleExportSubmit = (data) => {
  const requestData = {}
  let criterias
  if (searchCriteria.value) {
    criterias = {
      ...searchCriteria.value,
      quals: [...searchCriteria.value.quals, ...buildSearchQualification()],
    }
  } else {
    criterias = buildFlatQualificationStructure(buildSearchQualification())
  }
  const qualification = criterias
  requestData.model = moduleName
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = pageComputed.defaultQualifications || qualification
  return exportDataApi(requestData)
}
</script>

<style lang="less" scoped>
.search-selector-trigger {
  &:focus-visible {
    border-color: var(--primary-button-hover-bg);
    outline: 1px solid var(--primary-button-hover-bg) !important;
  }
}
</style>
