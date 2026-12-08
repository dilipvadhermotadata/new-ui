<template>
  <div class="flex h-100 flex-col flex-1">
    <FlotoCrudContainer
      ref="crudContainerRef"
      :allow-keyboard-navigation="false"
      :fetch-fn="fetchData"
      :show-no-data="false"
      :module-name="moduleName"
      :resource-name="tc(moduleName)"
      :page="currentPage"
      :selectable="false"
      :item-key-prop="isConsumableModule ? 'rowKey' : 'id'"
      class="h-100 resource-list-table-layout"
      @items-received="handleNewItemsReceived"
    >
      <template #add-controls="{ refreshList, items }">
        <FlotoPageHeader :back-link="backLink">
          <template #title>
            {{
              moduleName === Constants.CMDB
                ? tc('my_ci')
                : `${t('my_module', { module: tc(moduleName, 2) })}`
            }}
          </template>
          <template #after-title>
            <ExportDrawer
              v-if="(items || []).length > 0"
              collapsible-column-selection
              :module-name="exportModuleName"
              :title="isConsumableModule ? moduleName : ''"
              :default-selected-columns="exportDefaultSelectedColumns"
              :additional-params="isConsumableModule ? {} : { childModel: moduleName }"
              :create-fn="handleExportSubmit"
            >
              <template #trigger="{ open }">
                <MTooltip>
                  <template #trigger>
                    <MButton
                      variant="neutral-lighter"
                      class="text-neutral !mx-1"
                      :shadow="false"
                      shape="circle"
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
        <MRow>
          <MCol v-if="!dashboardModuleName">
            <div class="!mb-2 !mx-2">
              <FlotoSearchBar
                :allow-save-search="false"
                :module-name="moduleName"
                :search-attributes="ciType.id ? { ciTypeId: ciType.id } : {}"
                :available-ci-type="ciType.id"
                :is-allocation-context="isConsumableModule"
                @change="applyCriteria($event, refreshList)"
              />
            </div>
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
                        <template #row="rowSlotData">
                          <TableRow
                            v-bind="rowSlotData"
                            :selectable="false"
                            :module-name="moduleName"
                            is-support-portal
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
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Pick from 'lodash/pick'
import { useFormComputed } from '@state/form/helpers'
import { flattenFields } from '@data/form'
import { allocationRowKey } from '@data/asset'
import { exportDataApi } from '@modules/ticket/ticket-api'
import { useAssetTypeComputed } from '@state/asset-type/helpers'
import { getMyAssetListApi } from '../../asset/asset-api'
import { getAvailableColumnsForTable } from '../../asset/helpers/table-columns'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { useCustomRulesComputed } from '@state/custom-rules/helpers'
import ColumnSelector from '@components/crud/column-selector.vue'
import ExportDrawer from '@components/export/export-drawer.vue'
import { findValueObject } from '@data/recursive'
import ListTable from '@components/table/list-table.vue'
import TableRow from '../../asset/components/list-table-row.vue'
import {
  customFieldsForAllAssetType,
  customFieldForAssetType,
} from '../../asset/helpers/asset-custom-fields'
import { getAssetTypeSystemName } from '../../asset/helpers/asset-type'
import ActiveTechniciansProvider from '@components/providers/active-technicians-provider.vue'
import { useMspConfigComputed } from '@state/msp-config/helpers'
import { getEncryptedPassword } from '@utils/password'
import { useSupportPortalConfigComputed } from '@state/support-portal-config/helpers'
import { useI18n } from '@composables/useI18n'
import Constants from '@constants'
defineOptions({
  name: 'AssetListPage',
})

const CONSUMABLE_EXPORT_COLUMN_BY_LIST_KEY = {
  name: 'allocationDetailAssetId',
  displayName: 'allocationDetailAssetName',
  assetTypeId: 'allocationDetailAssetType',
  allocationStatusId: 'allocation_detail.statusId',
  allocationLocationId: 'locationId',
  allocationDepartmentId: 'departmentId',
  allocatedQuantityForUser: 'allocation_detail.quantity',
  allocatedOn: 'allocation_detail.issuedDate',
}

// Props
const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
  // eslint-disable-next-line
  selectable: { type: Boolean, default: true },
  isCi: { type: Boolean, default: false },
  ciType: {
    type: Object,
    default() {
      return {}
    },
  },
})

// Router and composables
const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
// Store composables
const supportPortalConfigComputed = useSupportPortalConfigComputed()
const assetTypeComputed = useAssetTypeComputed()
const mspConfigComputed = useMspConfigComputed()
const formComputed = useFormComputed()
const customRulesComputed = useCustomRulesComputed()
const preferenceComputed = usePreferenceComputed()
const preferenceMethods = usePreferenceMethods()

// Reactive data
const moduleName = ref(
  route.params.assetType ||
    route.params.ciType ||
    (route.path.indexOf('ci') ? Constants.CMDB : undefined)
)
const currentPage = ref(1)
const pendingChanges = ref(null)
const allAvailableColumns = ref([])
const customFieldColumns = ref([])
const columns = ref([])
const orderedColumns = ref([])
const exportProcessing = ref(false)
const searchCriterias = ref({
  type: 'FlatQualificationRest',
  quals: [],
})
const crudContainerRef = ref(null)
// Computed properties
const defaultSelectedColumns = computed(() => {
  return columns.value.map((c) => c.key)
})

const isSearchDirty = computed(() => {
  return customRulesComputed[`${moduleName.value}SearchDirty`]?.value
})

const isValidRoute = computed(() => {
  return [
    Constants.ASSET_HARDWARE,
    Constants.ASSET_NON_IT,
    Constants.ASSET_CONSUMABLE,
    Constants.CMDB,
  ].includes(moduleName.value)
})

// Consumable uses allocation columns instead of inventory columns.
const isConsumableModule = computed(() => moduleName.value === Constants.ASSET_CONSUMABLE)

// Consumable exports one row per allocation, so it uses the allocation export model.
const exportModuleName = computed(() =>
  isConsumableModule.value ? Constants.ALLOCATION_DETAIL : moduleName.value
)

const exportDefaultSelectedColumns = computed(() => {
  if (!isConsumableModule.value) {
    return defaultSelectedColumns.value
  }
  // ExportDrawer preselects by the last dot segment of each propKey, not the full propKey.
  return defaultSelectedColumns.value
    .map((key) => CONSUMABLE_EXPORT_COLUMN_BY_LIST_KEY[key]?.split('.').pop())
    .filter(Boolean)
})
// Methods
const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

const updateColumnPreferences = (value, refreshFn) => {
  const columnKeys = value.map((v) => v.key)
  const moduleNameValue = moduleName.value
  preferenceMethods
    .updateModulePreference({
      moduleName: moduleNameValue,
      columnsForSupportPortal: columnKeys,
    })
    .then(() => {
      refreshFn()
    })
}

const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(
    preferenceComputed.defaultListingColumnsForSupportPortal.value(moduleName.value)
  )
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}
const prepareAvailableColumns = () => {
  // @TODO on page refresh custom field columns not display (also not working in ticket list)
  const allFields = flattenFields(formComputed.assetForm.value?.fields || [])
  const filteredFields = allFields.filter(
    (f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].indexOf(
        f.type
      ) >= 0
  )

  const allTypefields = customFieldsForAllAssetType(filteredFields, moduleName.value)
  const assetType = findValueObject(
    assetTypeComputed.assetTypes.value,
    getAssetTypeSystemName[moduleName.value],
    'children',
    'systemName'
  )
  const assetTypeId = moduleName.value === Constants.CMDB ? props.ciType.id : (assetType || {}).id
  const assetTypeFields = customFieldForAssetType(moduleName.value, filteredFields, [assetTypeId])
  const customFields = [...allTypefields, ...assetTypeFields]

  const moduleNameValue = moduleName.value
  const allAvailableColumnsData = getAvailableColumnsForTable(
    moduleNameValue,
    customFields,
    true,
    isConsumableModule.value
  )
  const availableColumns = Object.freeze([
    ...allAvailableColumnsData,
    ...([Constants.ASSET_HARDWARE, Constants.ASSET_NON_IT].indexOf(moduleNameValue) >= 0 &&
    supportPortalConfigComputed.allowRequesterToViewBarcodeAndQRCode.value
      ? [
          {
            name: t('barcode_and_qr_code'),
            key: 'barcodeAndQrcode',
            default: false,
            sortable: false,
            order: allAvailableColumnsData.length + 1,
            minWidth: '100px',
            width: '220px',
            class: 'text-clip',
          },
        ]
      : []),
  ]).map((c) => ({ ...c, sortable: false }))
  allAvailableColumns.value = availableColumns.filter((column) => column.key !== 'companyId')
}
const handleNewItemsReceived = (items) => {
  setItemIds(items.map(({ id }) => id))
}

const setItemIds = (ids) => {
  if (customRulesComputed[`${moduleName.value}SetListIds`]) {
    customRulesComputed[`${moduleName.value}SetListIds`](ids)
  }
}

const fetchData = (limit, offset, sortedColumn) => {
  return getMyAssetListApi(
    moduleName.value === Constants.CMDB ? 'myci' : 'myasset',
    moduleName.value === Constants.CMDB ? '' : moduleName.value,
    searchCriterias.value,
    limit,
    offset,
    sortedColumn,
    props.ciType.id ? { ciTypeId: props.ciType.id } : {}
  ).then((data) => {
    if (!isConsumableModule.value) {
      return data
    }
    return {
      ...data,
      items: (data.items || []).map((item) => ({ ...item, rowKey: allocationRowKey(item) })),
    }
  })
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(preferenceComputed.attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}
const handleExportSubmit = (data) => {
  const requestData = {}
  let searchedQualifications = searchCriterias.value
  requestData.model = exportModuleName.value
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || searchedQualifications
  // The default toast names the resource after the model, which has no label for allocations.
  const successMessage = isConsumableModule.value
    ? t('export_successfully', { resource: tc(moduleName.value) })
    : undefined
  return exportDataApi(requestData, successMessage)
}

const refresh = () => {
  if (crudContainerRef.value) {
    crudContainerRef.value.refresh()
  }
}
// Watchers
watch(
  isValidRoute,
  (newValue) => {
    if (!newValue) {
      return router.replace({ name: '404' })
    }
  },
  { immediate: true }
)

watch(
  () => formComputed.assetForm.value,
  () => {
    // if (moduleName.value === Constants.ASSET_HARDWARE) {
    //   prepareAvailableColumns()
    // }
    prepareAvailableColumns()
  },
  { immediate: true }
)

watch(
  () => preferenceComputed.userPreferences.value,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)

// Lifecycle
onMounted(() => {
  preferenceMethods.fetchPreferences()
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
