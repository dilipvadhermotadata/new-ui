<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :fetch-fn="getFn"
      :delete-fn="deleteFn"
      :create-fn="createFn"
      :update-fn="updateFn"
      :columns="tableColumns"
    >
      <template v-slot:add-controls="{ create, refreshList, items }">
        <MRow class="mb-4 px-4" :gutter="0">
          <MCol :size="6">
            <FlotoSearchBar
              ref="searchBar"
              :allow-save-search="false"
              :persist-criteria="true"
              :module-name="Constants.IP_RANGE_LOCATION"
              prevent-supported-api
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
          <MCol class="justify-end m-align-button">
            <div class="flex">
              <div class="text-right flex items-center">
                <FlotoLink
                  id="import-csv-batch-btn"
                  class="mr-1 flex items-center"
                  variant="default"
                  :to="
                    getModuleRoute('import-csv-batch', '', {
                      params: {
                        moduleName: Constants.IPRANGELOCATION,
                      },
                    })
                  "
                >
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        shape="circle"
                        variant="neutral-lighter"
                        :shadow="false"
                        class="mx-1"
                        @click="open"
                      >
                        <MIcon name="file-import" />
                      </MButton>
                    </template>
                    {{ t('import') }}
                  </MTooltip>
                </FlotoLink>
              </div>
              <ExportDrawer
                v-if="(items || []).length > 0"
                :module-name="moduleName"
                :title="Constants.IPRANGELOCATION"
                :default-selected-columns="defaultSelectedColumns"
                :create-fn="handleExportSubmit"
              >
                <template v-slot:trigger="{ open }">
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        shape="circle"
                        variant="neutral-lighter"
                        :shadow="false"
                        class="mx-1"
                        @click="open"
                      >
                        <MIcon name="file-export" />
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
                :file-name="tc('ip_range_location')"
                :options="exportOptions"
                :default-data="{ exportFormat: 'excel' }"
                :download-fn="handleDownload"
              >
                <template v-slot:trigger>
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                        <MIcon name="download" />
                      </MButton>
                    </template>
                    {{ tc('download') }}
                  </MTooltip>
                </template>
              </ExportButton>
              <MButton variant="primary" @click="create">
                {{ t('add_ip_range_location') }}
              </MButton>
            </div>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_ip_range_location', { value: t(item.id ? 'edit' : 'add') }) }}
      </template>
      <template v-slot:form-items="{ item: ipRangeLocation }">
        <IpRangeLocationForm :form-data="ipRangeLocation" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="update-add-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:fromIp="{ item }">
        <td class="text-ellipsis">
          {{ item.fromIp }}
        </td>
      </template>
      <template v-slot:toIp="{ item }">
        <td class="text-ellipsis">
          {{ item.toIp }}
        </td>
      </template>
      <template v-slot:locationId="{ item }">
        <td class="text-ellipsis">
          <FlotoLocationPicker
            :model-value="item.locationId"
            placeholder="---"
            :as-input="false"
            disabled
          />
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit }">
        <td class="text-ellipsis">
          <span class="flex items-center">
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button"
                  @click="edit"
                >
                  <MIcon name="pencil" size="lg" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>

            <FlotoDeleteBtn
              size="lg"
              only-icon
              :message="t('confirm_delete_item', { item: tc('ip_range_location') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import Constants from '@constants'
import { useLocationMethods } from '@/state/location/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import IpRangeLocationForm from '../components/ip-range-location-form.vue'
import ExportDrawer from '@/components/export/export-drawer.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { getApi, deleteApi, updateApi, createApi } from '../api/ip-range-location-api'
import { downloadApi } from '../../reports/reports-api'
import { exportDataApi } from '../../organization/announcement-api'
import { getEncryptedPassword } from '@/utils/password'

defineOptions({ name: 'IpRangeLocationList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { fetchLocation } = useLocationMethods()
const { attachmentPassword } = usePreferenceComputed()

// Load locations into Pinia so FlotoLocationPicker and search bar have data
fetchLocation()

const moduleName = 'ipRangeLocation'

const exportOptions = [
  { text: t('excel'), value: 'excel' },
  { text: t('csv'), value: 'csv' },
]

const tableColumns = [
  {
    name: t('from_ip'),
    key: 'fromIp',
  },
  {
    name: t('to_ip'),
    key: 'toIp',
  },
  {
    name: tc('location'),
    key: 'locationId',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

const searchCriterias = ref(usePersistedSearch(Constants.IP_RANGE_LOCATION))

const defaultSelectedColumns = computed(() => {
  return tableColumns.map((c) => c.key)
})

function getFn(limit, offset) {
  return getApi(searchCriterias.value, limit, offset)
}

function deleteFn({ id }) {
  return deleteApi(id)
}

function updateFn(data) {
  return updateApi(data)
}

function createFn(data) {
  return createApi(data)
}

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

function handleExportSubmit(data, action) {
  const requestData = {}
  requestData.model = Constants.IPRANGELOCATION
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = searchCriterias.value
  return exportDataApi(requestData)
}

function handleDownload(data) {
  const requestData = {}
  requestData.model = Constants.IPRANGELOCATION
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.value.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.columns = requestedColumns
  requestData.qualification = searchCriterias.value
  return downloadApi(moduleName, requestData)
}
</script>
