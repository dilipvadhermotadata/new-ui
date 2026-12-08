<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    prepend-new-item
    :default-item="defaultItem"
    :fetch-fn="getCloudNetwork"
    :delete-fn="deleteCloudNetwork"
    :create-fn="createCloudNetwork"
    :update-fn="updateCloudNetwork"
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
          <FlotoLink class="mx-2" variant="default" as-button :to="getImportRoute">
            {{ t('import_value', { value: tc(type) }) }}
          </FlotoLink>

          <MButton variant="primary" @click="create">
            {{ t('create_value', { value: tc(type) }) }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ t(item.id ? 'edit_value' : 'add_value', { value: tc(type) }) }}
    </template>
    <template v-slot:form-items="{ item: cloudNetwork, resetForm }">
      <CloudNetworkForm :form-data="cloudNetwork" :reset-form="resetForm" :type="type" />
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
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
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
    <template v-if="type === 'cloud_network'" v-slot:cloudType="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{ __tc(item.cloudType) }}
        </FlotoAnchorLink>
      </td>
    </template>
    <template v-if="type === 'private_cloud_network'" v-slot:privateCloudType="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{ __tc(item.privateCloudType) }}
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
            {{ __t('last_run_date') }} -
            {{ datetime(item.lastRunDate) }}
          </div>
          <div v-if="item.nextRunDate" class="text-neutral md-text-xs font-thin">
            {{ __t('next_run_date') }} -
            {{ datetime(item.nextRunDate) }}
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
            {{ __t('last_run_date') }} -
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
          <ScheduleDrawer :item="item" :update-fn="updateCloudNetwork" @refresh="refreshList" />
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
            :resource-id="item.id"
            :module-name="type"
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
import BulkUpdateErrorDrawer from '@/modules/asset/components/bulk-update-error-drawer.vue'
import PollingExistingAsset from './action-menu-items/polling-existing-asset.vue'
import DiscoverNewAsset from './action-menu-items/discover-new-asset.vue'
import ActionMenu from './action-menu.vue'
import ScheduleDrawer from './schedule/schedule-drawer.vue'
import CloudNetworkForm from './cloud-network-form.vue'
import {
  runNowDiscoveryApi,
  getCloudNetworkApi,
  deleteCloudNetworkApi,
  createCloudNetworkApi,
  updateCloudNetworkApi,
} from '../../api/cloud-network-api'
import { assetCiTitle as getAssetCiTitle } from '../../helpers/asset-ci-label'

defineOptions({ name: 'CloudNetworkList' })

const { t, tc, __t, __tc } = useI18n()
const { availableModules } = useLicenseComputed()
const { getModuleRoute } = useModules()

const props = defineProps({
  type: { type: String, default: 'cloud_network' },
})

const defaultItem = {
  cloudType: 'aws',
  privateCloudType: 'nutanix',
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
    name: props.type === 'cloud_network' ? `${__t('cloud_type')}` : `${__t('private_cloud_type')}`,
    key: props.type === 'cloud_network' ? 'cloudType' : 'privateCloudType',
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
  return (availableModules.value || []).indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.CMDB) >= 0
})

const assetCiTitle = computed(() => {
  return getAssetCiTitle(hasAssetModule.value, hasCmdbModule.value)
})

const getImportRoute = computed(() => {
  const moduleName =
    props.type === 'cloud_network' ? Constants.CLOUD_NETWORK : Constants.PRIVATE_CLOUD_NETWORK
  const queryParam =
    props.type === 'cloud_network' ? { cloudType: 'aws' } : { privateCloudType: 'nutanix' }

  return getModuleRoute('import-csv-batch', '', {
    params: {
      moduleName: moduleName,
    },
    query: queryParam,
  })
})

const getCloudNetwork = (limit, offset) => {
  const filters = {}
  if (searchTerm.value) {
    filters.name = searchTerm.value
  }
  return getCloudNetworkApi({ type: props.type, ...filters }, limit, offset)
}

const deleteCloudNetwork = ({ id }) => {
  return deleteCloudNetworkApi(props.type, id)
}

const createCloudNetwork = (data) => {
  const requestData = {
    ...data,
    enabled: true,
    ...(props.type === 'cloud_network'
      ? {
          type: 'CloudNetworkRest',
          networkType: 'cloud_network',
        }
      : {
          type: 'PrivateCloudNetworkRest',
          networkType: 'private_cloud_network',
        }),
  }
  return createCloudNetworkApi(props.type, requestData)
}

const updateCloudNetwork = (data) => {
  const requestData = {
    ...data,
    ...(props.type === 'cloud_network'
      ? {
          type: 'CloudNetworkRest',
          networkType: 'cloud_network',
        }
      : {
          type: 'PrivateCloudNetworkRest',
          networkType: 'private_cloud_network',
        }),
  }
  return updateCloudNetworkApi(props.type, requestData)
}

const handleScanNewAsset = (item, scanPurpose) => {
  return runNowDiscoveryApi(props.type, item.id, 'scan_new_asset', scanPurpose)
}

const handleScanExistingAsset = (item) => {
  return runNowDiscoveryApi(props.type, item.id, 'update_existing_asset')
}

const refresh = () => {
  list.value?.refresh()
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

defineExpose({ refresh })
</script>
