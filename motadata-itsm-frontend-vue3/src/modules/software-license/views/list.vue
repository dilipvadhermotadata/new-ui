<template>
  <div class="flex h-100 flex-col flex-1">
    <FlotoCrudContainer
      ref="list"
      as-table
      :columns="columns"
      prepend-new-item
      :show-no-data="false"
      :fetch-fn="getSoftwareLicenses"
      :delete-fn="deleteSoftwareLicense"
      :update-fn="updateSoftwareLicense"
      :create-fn="addSoftwareLicense"
      default-sort="createdTime"
      form-width="65%"
      @items-received="handleNewItemsReceived"
    >
      <template #add-controls="{ create, refreshList, items, sortedColumn }">
        <FlotoPageHeader :use-padding="true" :back-link="backLink">
          <template #title>
            {{ tc('software_license', 2) }}
          </template>
          <template #after-title>
            <MButton
              v-if="!dashboardModuleName"
              class="mx-1"
              variant="neutral-lighter"
              shape="circle"
              :shadow="false"
              :aria-label="t('refresh')"
              @click="refreshList"
            >
              <MTooltip>
                <template #trigger>
                  <MIcon name="sync" size="md" />
                </template>
                {{ t('refresh') }}
              </MTooltip>
            </MButton>
            <ColumnSelector
              class="mx-1"
              :value="columns"
              :column-order="orderedColumns"
              :available-columns="allAvailableColumns"
              @change="($event) => updateColumnPreferences($event, refreshList)"
            />
            <ExportDrawer
              v-if="(items || []).length > 0"
              :module-name="moduleName"
              :default-selected-columns="defaultSelectedColumns"
              :create-fn="(data) => handleExportSubmit(data, sortedColumn)"
            >
              <template #trigger="{ open }">
                <MTooltip>
                  <template #trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      class="mx-1"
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
              :file-name="`${tc(moduleName)}`"
              :options="exportOptions"
              :default-data="{ exportFormat: 'excel' }"
              :download-fn="(data) => handleDownload(data, sortedColumn)"
            >
              <template #trigger>
                <MTooltip>
                  <template #trigger>
                    <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                      <MIcon name="download" size="md" />
                    </MButton>
                  </template>
                  {{ tc('download') }}
                </MTooltip>
              </template>
            </ExportButton>

            <FlotoLink
              v-if="!dashboardModuleName"
              class="mx-1"
              variant="default"
              as-button
              :to="
                getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName: 'software_license',
                  },
                })
              "
            >
              {{ tc('import_software_license') }}
            </FlotoLink>
            <MButton
              v-if="!dashboardModuleName"
              id="add-software-license-btn"
              variant="primary"
              class="mx-1"
              @click="create"
            >
              {{ tc('add_software_license') }}
            </MButton>
          </template>
        </FlotoPageHeader>

        <MRow>
          <MCol v-if="!dashboardModuleName" class="mb-2 mx-2">
            <slot name="search" :refresh-list="refreshList">
              <FlotoSearchBar
                ref="searchBar"
                :allow-keywords="false"
                :allow-save-search="false"
                :persist-criteria="true"
                :module-name="moduleName"
                @change="applyCriteria($event, refreshList)"
              />
            </slot>
          </MCol>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{ t(item.id ? 'edit_software_license' : 'add_software_license') }}
      </template>
      <template #form-items="{ item: license, resetForm }">
        <SoftwareLicenseForm
          :form-data="license"
          :reset-form="resetForm"
          :default-data="{ ...license }"
        />
      </template>
      <template #form-actions="{ submit, cancel, item, processing }">
        <MButton id="add-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template #list-items="listSlotData">
        <div class="w-full flex flex-col flex-1">
          <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
            <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
              <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                <FlotoScrollView class="h-full">
                  <div
                    class="flex flex-col min-w-0 h-full"
                    :class="{
                      'flex-1 h-full': listSlotData.items.length === 0,
                    }"
                  >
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
                          :product-list="productList"
                          v-bind="rowSlotData"
                          :module-name="moduleName"
                        >
                          <template #actions="{ item }">
                            <td class="text-ellipsis">
                              <span class="flex items-center">
                                <MTooltip>
                                  <template #trigger>
                                    <MButton
                                      variant="transparent"
                                      class="mx-1 cursor-pointer small-icon-button"
                                      @click="listSlotData.edit(item)"
                                    >
                                      <MIcon name="pencil" size="lg" />
                                    </MButton>
                                  </template>
                                  {{ t('edit') }}
                                </MTooltip>
                                <FlotoDeleteBtn
                                  :id="`delete-${moduleName}-${item.name}`"
                                  only-icon
                                  :class="{ invisible: !item.canDelete }"
                                  size="lg"
                                  max-width="400px"
                                  :message="
                                    t('confirm_delete_item', {
                                      item: tc('software_license'),
                                    })
                                  "
                                  @confirm="() => listSlotData.remove(item)"
                                />
                              </span>
                            </td>
                          </template>
                        </TableRow>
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
import { ref, computed, watch, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import Constants from '@/constants'
import { getProductCatalogsApi } from '@/modules/asset-management/api/product-catalog-api'
import SoftwareLicenseForm from '../components/software-license-form.vue'
import {
  searchByQualApi,
  deleteSoftwareLicenseApi,
  addSoftwareLicenseApi,
  updateSoftwareLicenseApi,
} from '../software-license-api'
import { buildFlatQualificationStructure } from '@/data/qualification'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { downloadApi } from '@/modules/reports/reports-api'
import { getEncryptedPassword } from '@/utils/password'
import { flattenFields } from '@/data/form'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import ExportDrawer from '@/components/export/export-drawer.vue'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { exportDataApi } from '../../organization/announcement-api'
import { useFormStore } from '@/state/form/formStore'
import { useModulesStore } from '@/state/modulesStore'
import ListTable from '@/modules/users/components/list-table.vue'
import TableRow from '../components/list-table-row.vue'
import ColumnSelector from '@/components/crud/column-selector.vue'
import { useMspConfigComputed } from '@/state/msp-config'

const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
})

const { t, tc } = useI18n()

const { defaultListingColumns, userPreferences, attachmentPassword } = usePreferenceComputed()
const { updateModulePreference } = usePreferenceMethods()
const formStore = useFormStore()
const { enableMsp } = useMspConfigComputed()
const { getModuleRoute } = useModulesStore()

const moduleName = props.dashboardModuleName || Constants.SOFTWARE_LICENSE

const list = ref(null)
const searchBar = ref(null)
const filterType = ref(undefined)
const searchCriterias = ref(usePersistedSearch(moduleName))
const productList = ref([])
const exportOptions = ref([
  { text: t('excel'), value: 'excel' },
  { text: t('csv'), value: 'csv' },
])
const columns = ref([])
const orderedColumns = ref([])
const allAvailableColumns = ref([])

const software_licenseForm = computed(() => formStore.getFormByModule(Constants.SOFTWARE_LICENSE))

const defaultSelectedColumns = computed(() => {
  return columns.value.map((c) => c.key)
})

// Function definitions (moved before watchers to avoid initialization errors)
const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(defaultListingColumns.value(moduleName))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

const prepareAvailableColumns = () => {
  const form = formStore.getFormByModule(Constants.SOFTWARE_LICENSE)
  const allFields = flattenFields(form?.fields || [])
  const filteredFields = allFields.filter(
    (f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].indexOf(
        f.type
      ) >= 0
  )
  const availableColumns = getAvailableColumnsForTable(filteredFields)
  allAvailableColumns.value = Object.freeze(
    enableMsp.value ? availableColumns : availableColumns.filter((c) => c.key !== 'companyId')
  )
}

watch(
  () => formStore.forms[Constants.SOFTWARE_LICENSE],
  () => {
    prepareAvailableColumns()
  },
  { immediate: true }
)

watch(enableMsp, () => {
  prepareAvailableColumns()
  changeOrderedColumns()
})

watch(
  userPreferences,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)

const refresh = () => {
  list.value?.refresh()
}

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

const getSoftwareLicenses = (limit, offset, sortedColumn) => {
  const qualDetails = [...((searchCriterias.value || {}).quals || [])]
  const searchCriteriasValue = qualDetails.length
    ? buildFlatQualificationStructure(qualDetails)
    : undefined
  return searchByQualApi(
    props.defaultQualifications || searchCriteriasValue,
    limit,
    offset,
    sortedColumn
  ).then((response) => {
    const productIds = response.items.map((i) => i.productId)
    if (productIds.length) {
      getProducts(productIds)
    }
    return response
  })
}

const deleteSoftwareLicense = ({ id }) => {
  return deleteSoftwareLicenseApi(id)
}

const updateSoftwareLicense = (data) => {
  return updateSoftwareLicenseApi(data)
}

const addSoftwareLicense = (data) => {
  const requestData = { ...data, enabled: true }
  return addSoftwareLicenseApi(requestData).then((response) => {
    if (response.productId) {
      getProducts([response.productId])
    }
    refresh()
    return response
  })
}

const getProducts = (ids) => {
  getProductCatalogsApi({ ids }).then((data) => {
    productList.value = data.items
  })
}

const handleNewItemsReceived = (items) => {
  setItemIds(items.map(({ id }) => id))
}

const setItemIds = (ids) => {
  const methodName = `${moduleName}SetListIds`
  console.warn(`setItemIds method ${methodName} not implemented in preference helpers`)
}

const updateColumnPreferences = (value, refreshFn) => {
  const cols = value.map((v) => v.key)
  updateModulePreference({
    moduleName,
    columns: cols,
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
  requestData.model = moduleName
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || searchCriterias.value
  return exportDataApi(requestData, undefined, sortedColumn)
}

const handleDownload = (data, sortedColumn) => {
  const requestData = {}
  requestData.model = moduleName
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.value.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || searchCriterias.value
  return downloadApi(moduleName, requestData, sortedColumn)
}
</script>
