<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    prepend-new-item
    :default-item="defaultItem"
    :fetch-fn="getNetworkScan"
    :delete-fn="deleteNetworkScan"
    :create-fn="createNetworkScan"
    :update-fn="updateNetworkScan"
    :columns="tableColumns"
    :use-padding="false"
    @pageChange="bulkUpdateErrors = null"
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
          <FlotoLink
            class="mx-2"
            variant="default"
            as-button
            :to="
              getModuleRoute('import-csv-batch', '', {
                params: {
                  moduleName: Constants.IP_NETWORK,
                },
                query: {
                  ipRangeType: 'entire_network',
                },
              })
            "
          >
            {{ t('import_ip_network') }}
          </FlotoLink>
          <MButton variant="primary" @click="create">
            {{ t('create_network_scan') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ t('value_network_scan', { value: t(item.id ? 'edit' : 'create') }) }}
    </template>
    <template v-slot:form-items="{ item: networkScan, resetForm }">
      <NetworkScanForm :form-data="networkScan" :reset-form="resetForm" />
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
        v-if="!isSaasApplication && (item.discoveryType === 'ssh' || item.discoveryType === 'wmi')"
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
    <template v-slot:ipRangeType="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{ __tc(item.ipRangeType) }}
        </FlotoAnchorLink>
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
              :disabled="
                item.authPreference === Constants.CREDENTIAL_BASED
                  ? (item.credentialIds || []).length <= 0
                  : false
              "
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
              :disabled="
                item.authPreference === Constants.CREDENTIAL_BASED
                  ? (item.credentialIds || []).length <= 0
                  : false
              "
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
    <template v-slot:pingScan="{ item, update }">
      <td class="resource-link">
        <div v-if="!item.pingSchedule.frequency">
          {{ __t('not_scheduled') }}
        </div>
        <div v-else>
          <div>{{ tc(item.pingSchedule.frequency) }}</div>
          <div v-if="item.pingLastRunDate" class="text-neutral md-text-xs font-thin">
            {{ __tc('last_run_date') }} -
            {{ datetime(item.pingLastRunDate) }}
          </div>
          <div v-if="item.pingNextRunDate" class="text-neutral md-text-xs font-thin">
            {{ __tc('next_run_date') }} -
            {{ datetime(item.pingNextRunDate) }}
          </div>
          <div class="text-neutral md-text-xs font-thin">
            {{ t('enabled') }} -
            <MSwitch
              size="small"
              :checked="!item.pingDisabled"
              @change="update({ ...item, pingDisabled: !$event })"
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
          <ScheduleDrawer
            :item="item"
            allowed-ping-schedule
            :update-fn="updateNetworkScan"
            @refresh="refreshList"
          />
          <DiscoverNewAsset
            :handle-scan-new-asset="($event) => handleScanNewAsset(item, $event)"
            :confirm-message="
              t('ask_newly_scanned_asset', {
                resource: assetCiTitle,
              })
            "
          />
          <PollingExistingAsset
            :handle-scan-existing-asset="
              ($event) => handleScanExistingAsset(item, $event, 'update_existing_asset')
            "
            :confirm-message="
              t('confirm_existing_asset', {
                resource: assetCiTitle,
              })
            "
            :scan-type="__t('poll_existing_asset')"
            scan-type-icon="search"
          />
          <PollingExistingAsset
            :handle-scan-existing-asset="
              ($event) => handleScanExistingAsset(item, $event, 'ping_available_asset')
            "
            :scan-type="__t('ping_existing_asset')"
            :confirm-message="
              __t('confirm_ping_asset', {
                resource: assetCiTitle,
              })
            "
            scan-type-icon="file-check"
          />
          <ActionMenu
            :item="item"
            :update-fn="edit"
            :delete-fn="remove"
            :resource-id="item.id"
            module-name="network_scan"
            @refresh="refreshList"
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
import { useModules } from '@/composables/useModules'
import datetime from '@/filters/datetime.js'
import { runNowDiscoveryApi } from '@/modules/asset-management/api/network-scan-api'
import BulkUpdateErrorDrawer from './bulk-update-error-drawer.vue'
import PollingExistingAsset from './action-menu-items/polling-existing-asset.vue'
import DiscoverNewAsset from './action-menu-items/discover-new-asset.vue'
import ActionMenu from './action-menu.vue'
import ScheduleDrawer from './schedule/schedule-drawer.vue'
import NetworkScanForm from './network-scan-form.vue'
import {
  getNetworkScanApi,
  deleteNetworkScanApi,
  createNetworkScanApi,
  updateNetworkScanApi,
} from '../../api/network-scan-api'
import { assetCiTitle as getAssetCiTitle } from '../../helpers/asset-ci-label'

defineOptions({ name: 'NetworkScanList' })

const { t, tc, __t, __tc } = useI18n()
const { availableModules, isSaasApplication } = useLicenseComputed()
const { getModuleRoute } = useModules()

const defaultItem = {
  ipRangeType: 'entire_network',
  hostResolutionType: 'static',
  addAssetToCmdb: true,
  authPreference: Constants.CREDENTIAL_BASED,
}

const list = ref(null)
const bulkUpdateErrors = ref(null)
const currentSelectedItemId = ref(null)
const searchTerm = ref('')
const testProcessing = ref(false)

const tableColumns = [
  { name: `${t('name')}`, key: 'name' },
  {
    name: `${__t('ip_range_type')}`,
    key: 'ipRangeType',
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
    name: `${__t('ping_scan')}`,
    key: 'pingScan',
  },
  {
    name: `${__t('created_by')}`,
    key: 'createdBy',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '150px',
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

const getNetworkScan = (limit, offset) => {
  const filters = {}
  if (searchTerm.value) {
    filters.name = searchTerm.value
  }
  return getNetworkScanApi(filters, limit, offset)
}

const deleteNetworkScan = ({ id }) => {
  return deleteNetworkScanApi(id)
}

const createNetworkScan = (data) => {
  const requestData = { ...data, enabled: true }
  return createNetworkScanApi(requestData)
}

const updateNetworkScan = (data) => {
  return updateNetworkScanApi(data)
}

const handleScanNewAsset = (item, scanPurpose) => {
  return runNowDiscoveryApi(item.id, 'scan_new_asset', item.pollerId, scanPurpose)
}

const handleScanExistingAsset = (item, event, scanType) => {
  return runNowDiscoveryApi(item.id, scanType, item.pollerId)
}

const refresh = () => {
  list.value?.refresh()
}

const testConnection = (data) => {
  testProcessing.value = true
  // Note: testNetworkScanApi is not available in the API
  testProcessing.value = false
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

defineExpose({ refresh })
</script>
