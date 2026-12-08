<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    prepend-new-item
    :default-item="defaultItem"
    :fetch-fn="getSccmScan"
    :create-fn="createSccmScan"
    :update-fn="updateSccmScan"
    :delete-fn="deleteSccmScan"
    :columns="tableColumns"
    :use-padding="false"
    @form-hide="testProcessing = false"
  >
    <template v-slot:add-controls="{ refreshList, create }">
      <MRow class="mb-4" :gutter="0">
        <MCol class="flex justify-start">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search')"
            @enterKey="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
        <MCol class="flex justify-end">
          <MButton variant="primary" @click="create">
            {{ t('create_sccm_scan') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ t('value_sccm_scan', { value: t(item.id ? 'edit' : 'create') }) }}
    </template>
    <template v-slot:form-items="{ item: sccmScan, resetForm }">
      <SCCMScanForm :form-data="sccmScan" :reset-form="resetForm" />
    </template>
    <template v-slot:before-list>
      <MRow v-if="bulkUpdateErrors?.length" :gutter="0" class="!mb-4">
        <MCol :size="12">
          <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
            <span class="ml-3 text-secondary-red">
              {{
                t('bulk_update_error', {
                  resource: tc(Constants.ASSET_HARDWARE, bulkUpdateErrors.length),
                })
              }}
            </span>
            <BulkUpdateErrorDrawer
              :module-name="Constants.ASSET_HARDWARE"
              :errors="bulkUpdateErrors"
            >
              <b
                class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                style="text-decoration: underline"
              >
                <span>{{ t('view_error_details') }}</span>
                <MIcon name="chevron-right" class="ml-1" />
              </b>
            </BulkUpdateErrorDrawer>
            <template #close-btn>
              <MIcon name="times" @click="bulkUpdateErrors = null" />
            </template>
          </MAlert>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing, validate }">
      <MButton
        v-if="!isSaasApplication"
        id="test-connection-btn"
        variant="primary"
        :loading="testProcessing"
        @click="() => validate().then((response) => response && testConnection(item))"
      >
        {{ __t('test_connection') }}
      </MButton>
      <MButton id="update-save-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'save') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template v-slot:name="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{ item.name }}
        </FlotoAnchorLink>
      </td>
    </template>
    <template v-slot:authenticationType="{ item }">
      <td class="resource-link">
        <span v-if="item.authenticationType">
          {{ __tc(item.authenticationType) }}
        </span>
        <span v-else> --- </span>
      </td>
    </template>
    <template v-slot:discoveryScan="{ item, update }">
      <td class="resource-link">
        <div v-if="!item.discoverySchedule.frequency">
          {{ __t('not_scheduled') }}
        </div>
        <div v-else>
          <div>{{ tc(item.discoverySchedule.frequency) }}</div>
          <div v-if="item.lastRunDate" class="text-neutral md-text-xs font-thin">
            {{ __tc('last_run_date') }} - {{ datetime(item.lastRunDate) }}
          </div>
          <div v-if="item.nextRunDate" class="text-neutral md-text-xs font-thin">
            {{ __tc('next_run_date') }} - {{ datetime(item.nextRunDate) }}
          </div>
          <div class="text-neutral md-text-xs font-thin">
            {{ t('enabled') }} -
            <MSwitch
              size="small"
              :checked="!item.discoveryDisabled"
              @change="update({ ...item, discoveryDisabled: !$event })"
            >
              <template v-slot:checked>
                {{ t('yes') }}
              </template>
              <template v-slot:unchecked>
                {{ t('no') }}
              </template>
            </MSwitch>
          </div>
        </div>
      </td>
    </template>
    <template v-slot:pollingScan="{ item, update }">
      <td class="resource-link">
        <div v-if="!item.pollingSchedule.frequency">
          {{ __t('not_scheduled') }}
        </div>
        <div v-else>
          <div>{{ tc(item.pollingSchedule.frequency) }}</div>
          <div v-if="item.pollingLastRunDate" class="text-neutral md-text-xs font-thin">
            {{ __tc('last_run_date') }} -
            {{ datetime(item.pollingLastRunDate) }}
          </div>
          <div v-if="item.pollingNextRunDate" class="text-neutral md-text-xs font-thin">
            {{ __tc('next_run_date') }} -
            {{ datetime(item.pollingNextRunDate) }}
          </div>
          <div class="text-neutral md-text-xs font-thin">
            {{ t('enabled') }} -
            <MSwitch
              size="small"
              :checked="!item.pollingDisabled"
              @change="update({ ...item, pollingDisabled: !$event })"
            >
              <template v-slot:checked>
                {{ t('yes') }}
              </template>
              <template v-slot:unchecked>
                {{ t('no') }}
              </template>
            </MSwitch>
          </div>
        </div>
      </td>
    </template>
    <template v-slot:createdBy="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.createdBy" disabled />
        <small class="text-neutral pl-8">
          {{ datetime(item.createdAt, undefined, true) }}
        </small>
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit, refreshList }">
      <td class="text-ellipsis">
        <div class="flex justify-left items-center">
          <ScheduleDrawer :item="item" :update-fn="updateSccmScan" @refresh="refreshList" />
          <DiscoverNewAsset
            :handle-scan-new-asset="($event) => handleScanNewAsset(item, $event)"
            :confirm-message="
              t('ask_newly_scanned_asset', {
                resource: assetCiTitle,
              })
            "
          />
          <PollingExistingAsset
            :handle-scan-existing-asset="($event) => handleScanExistingAsset(item, $event)"
            :confirm-message="
              t('confirm_existing_asset', {
                resource: assetCiTitle,
              })
            "
          />
          <ActionMenu
            :item="item"
            :update-fn="edit"
            :delete-fn="remove"
            module-name="sccm_scan"
            :resource-id="item.id"
            @bulk-update-error="handleBulkUpdateErrors"
          />
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { useNotifications } from '@/composables/useNotifications'
import datetime from '@/filters/datetime.js'
import { runNowDiscoveryApi } from '@/modules/asset-management/api/sccm-scan-api'
import BulkUpdateErrorDrawer from './bulk-update-error-drawer.vue'
import PollingExistingAsset from './action-menu-items/polling-existing-asset.vue'
import DiscoverNewAsset from './action-menu-items/discover-new-asset.vue'
import ActionMenu from './action-menu.vue'
import ScheduleDrawer from './schedule/schedule-drawer.vue'
import SCCMScanForm from './sccm-scan-form.vue'
import {
  getSccmScanApi,
  createSccmScanApi,
  deleteSccmScanApi,
  updateSccmScanApi,
  testSccmScanApi,
} from '../../api/sccm-scan-api'
import { assetCiTitle as getAssetCiTitle } from '../../helpers/asset-ci-label'

defineOptions({ name: 'SCCMScanList' })

const { t, tc, __t, __tc } = useI18n()
const { availableModules, isSaasApplication } = useLicenseComputed()
const { errorNotification, successNotification } = useNotifications()

const defaultItem = {
  addAssetToCmdb: true,
}

const list = ref(null)
const bulkUpdateErrors = ref(null)
const currentSelectedItemId = ref(null)
const searchTerm = ref('')
const testProcessing = ref(false)

const tableColumns = [
  { name: `${t('name')}`, key: 'name' },
  {
    name: `${__t('authentication_type')}`,
    key: 'authenticationType',
  },
  {
    name: `${__t('host_name')}`,
    key: 'hostName',
  },
  {
    name: `${__t('discovery_scan')}`,
    key: 'discoveryScan',
  },
  {
    name: `${__t('polling_scan')}`,
    key: 'pollingScan',
  },
  {
    name: `${__t('created_by')}`,
    key: 'createdBy',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
]

const hasAssetModule = computed(() => {
  return availableModules.value.indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return availableModules.value.indexOf(Constants.CMDB) >= 0
})

const assetCiTitle = computed(() => {
  return getAssetCiTitle(hasAssetModule.value, hasCmdbModule.value)
})

const getSccmScan = (limit, offset) => {
  const filters = {}
  if (searchTerm.value) {
    filters.name = searchTerm.value
  }
  return getSccmScanApi(filters, limit, offset)
}

const deleteSccmScan = ({ id }) => {
  return deleteSccmScanApi(id)
}

const createSccmScan = (data) => {
  const requestData = { ...data, enabled: true }
  return createSccmScanApi(requestData)
}

const updateSccmScan = (data) => {
  return updateSccmScanApi(data)
}

const handleScanNewAsset = (item, scanPurpose) => {
  return runNowDiscoveryApi(item.id, 'scan_new_asset', scanPurpose)
}

const handleScanExistingAsset = (item) => {
  return runNowDiscoveryApi(item.id, 'update_existing_asset')
}

const refresh = () => {
  list.value?.refresh()
}

const testConnection = (data) => {
  testProcessing.value = true
  testFn({
    SCCMNetworkRest: data,
  }).finally(() => (testProcessing.value = false))
}

const testFn = (data) => {
  return testSccmScanApi(data).then((response) => {
    if (!response.discovered) {
      errorNotification({
        message: t('no_data_message'),
        description: response.errorMsg || '---',
      })
    } else if (response.discovered) {
      successNotification({
        message: __t('connection_success'),
      })
    }
  })
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

defineExpose({ refresh })
</script>
