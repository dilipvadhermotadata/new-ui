<template>
  <FlotoCrudContainer as-table :fetch-fn="getCsvBatch" :columns="tableColumns">
    <template v-slot:add-controls="{ refreshList }">
      <FlotoPageHeader
        :use-padding="false"
        use-divider
        :title="
          moduleName === Constants.PRODUCTVENDOR
            ? `${t('price_list_batch', 2)}`
            : [
                  Constants.REQUEST,
                  Constants.PROBLEM,
                  Constants.CHANGE,
                  Constants.RELEASE,
                  Constants.ASSET,
                ].indexOf(moduleName) >= 0 && route.query.type === 'category'
              ? t('module_category_batch', { module: t(moduleName) }, 2)
              : t(
                  'module_batch',
                  {
                    module: t(moduleName === Constants.CMDB ? 'ci' : moduleName),
                  },
                  2
                )
        "
      >
        <template #back-button>
          <FlotoAnchorLink
            class="back-button text-neutral-light mx-2 !ml-2"
            :aria-label="t('back')"
            @click.prevent="goBack"
          >
            <MIcon
              :name="`chevron-${isRtl ? 'right' : 'left'}`"
              size="lg"
              style="position: unset"
            />
          </FlotoAnchorLink>
        </template>
        <template v-slot:after-title>
          <MButton id="refresh-btn" class="!mr-2" variant="default" @click="refreshList">
            {{ t('refresh') }}
          </MButton>
          <div class="inline-flex justify-end">
            <ImportCsvContainer
              v-if="getAssetTypeSystemName[moduleName]"
              :module-name="Constants.ASSET"
              :sub-module-name="moduleName"
              @imported="refreshList"
            >
              <template v-slot:title>
                {{ t('import_batch') }}
              </template>
              <template v-slot:trigger="{ open }">
                <MButton id="import-csv-batch-btn" class="!mr-2" variant="primary" @click="open">
                  {{ t('import_batch') }}
                </MButton>
              </template>
            </ImportCsvContainer>
            <ImportCsvContainer
              v-else-if="moduleName === 'requester' || moduleName === 'technician'"
              :module-name="Constants.USER"
              :user-type="moduleName"
              @imported="refreshList"
            >
              <template v-slot:title>
                {{ t('import_batch') }}
              </template>
              <template v-slot:trigger="{ open }">
                <MButton id="import-csv-batch-btn" class="!mr-2" variant="primary" @click="open">
                  {{ t('import_batch') }}
                </MButton>
              </template>
            </ImportCsvContainer>
            <ImportCsvContainer
              v-else-if="
                [
                  Constants.REQUEST,
                  Constants.PROBLEM,
                  Constants.CHANGE,
                  Constants.RELEASE,
                  Constants.ASSET,
                ].indexOf(moduleName) >= 0 || route.query.type === 'category'
              "
              :module-name="route.query.type || moduleName"
              :ref-model="moduleName"
              @imported="refreshList"
            >
              <template v-slot:title>
                {{ t('import_batch') }}
              </template>
              <template v-slot:trigger="{ open }">
                <MButton id="import-csv-batch-btn" class="!mr-2" variant="primary" @click="open">
                  {{ t('import_batch') }}
                </MButton>
              </template>
            </ImportCsvContainer>
            <ImportCsvContainer
              v-else-if="moduleName === Constants.SERVICE_CATALOG"
              :module-name="Constants.SERVICE_CATALOG"
              :ref-model="Constants.SERVICE_CATALOG"
              @imported="refreshList"
            >
              <template v-slot:title>
                {{ t('import_batch') }}
              </template>
              <template v-slot:trigger="{ open }">
                <MButton id="import-csv-batch-btn" class="!mr-2" variant="primary" @click="open">
                  {{ t('import_batch') }}
                </MButton>
              </template>
            </ImportCsvContainer>
            <ImportCsvContainer
              v-else-if="moduleName === Constants.TASK"
              :module-name="Constants.TASK"
              :ref-model="Constants.TASK"
              :project-id="parseInt(route.query.id)"
              @imported="refreshList"
            >
              <template v-slot:title>
                {{ t('import_batch') }}
              </template>
              <template v-slot:trigger="{ open }">
                <MButton id="import-csv-batch-btn" class="!mr-2" variant="primary" @click="open">
                  {{ t('import_batch') }}
                </MButton>
              </template>
            </ImportCsvContainer>
            <ImportCsvContainer
              v-else
              :module-name="moduleName"
              :user-type="route.query.userType"
              @imported="refreshList"
            >
              <template v-slot:title>
                {{ t('import_batch') }}
              </template>
              <template v-slot:trigger="{ open }">
                <MButton id="import-csv-batch-btn" class="!mr-2" variant="primary" @click="open">
                  {{ t('import_batch') }}
                </MButton>
              </template>
            </ImportCsvContainer>
          </div>
        </template>
      </FlotoPageHeader>
    </template>

    <template v-slot:batchNumber="{ item }">
      <td class="resource-link">
        {{ item.batchNumber }}
      </td>
    </template>
    <template v-slot:createdBy="{ item }">
      <td class="resource-link">
        <FlotoTechnicianPicker :model-value="item.createdBy" disabled />
      </td>
    </template>
    <template v-slot:status="{ item }">
      <td class="text-ellipsis">
        {{ (importCsvStatusOptions().find((i) => i.key === item.status) || {}).text }}
      </td>
    </template>
    <template v-slot:createdTime="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.createdTime) }}
      </td>
    </template>
    <template v-slot:endTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.endTime">
          {{ datetime(item.endTime) }}
        </span>
        <span v-else>
          {{ '---' }}
        </span>
      </td>
    </template>
    <template v-slot:processingTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.processingTime > 0">
          {{ duration(item.processingTime) }}
        </span>
        <span v-else>
          {{ '---' }}
        </span>
      </td>
    </template>
    <template v-slot:discoveryType="{ item }">
      <td class="text-ellipsis">
        {{ (discoveryTypeOptions().find((i) => i.key === item.discoveryType) || {}).text }}
      </td>
    </template>
    <template v-slot:ipRangeType="{ item }">
      <td class="text-ellipsis">
        {{ (ipRangeTypeOptions().find((i) => i.key === item.ipRangeType) || {}).text }}
      </td>
    </template>
    <template v-slot:totalCount="{ item }">
      <td class="text-ellipsis">
        {{ item.totalCount }}
      </td>
    </template>
    <template v-slot:successRecordCount="{ item }">
      <td class="text-ellipsis">
        {{ item.successRecordCount }}
      </td>
    </template>
    <template v-slot:failedRecordCount="{ item }">
      <td class="text-ellipsis">
        {{ item.failedRecordCount }}
      </td>
    </template>
    <template v-slot:importFileType="{ item }">
      <td class="text-ellipsis">
        {{ t(item.importFileType) }}
      </td>
    </template>
    <template v-slot:actions="{ item }">
      <td>
        <div v-if="item.importFileType !== 'mpp'">
          <FlotoDownloadLink
            v-if="
              item.status === 'success' ||
              item.status === 'failed' ||
              item.status === 'partially_processed'
            "
            :file-name="handleDownloadReport(item)['fileName']"
            :url="handleDownloadReport(item)['url']"
          >
            <template v-slot="{ downloading }">
              <MButton
                v-if="!downloading"
                variant="transparent"
                :shadow="false"
                class="small-icon-button"
              >
                <MIcon name="download" size="lg" />
              </MButton>
            </template>
          </FlotoDownloadLink>
        </div>
        <div v-else>
          <span v-if="item.message">
            <ViewError :message="item.message" :status="item.status" />
          </span>
          <span v-else>
            <MButton variant="transparent" :shadow="false" class="small-icon-button">
              <MIcon name="eye" size="lg" />
            </MButton>
          </span>
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Moment from 'moment'
import ImportCsvContainer from '@/components/import-csv/import-csv-container.vue'
import ViewError from './view-error-drawer.vue'
import { getCsvBatchesApi } from '../import-csv-batch-api'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { useAuthComputed } from '@/state/auth/helpers'
import { useAuthStore } from '@/state/auth/authStore'
import { importCsvStatusOptions } from '../helpers/option-map'
import {
  discoveryTypeOptions,
  ipRangeTypeOptions,
} from '@/modules/asset-management/helpers/option-map'
import Constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'
import AutoRefreshProvider from '@/components/providers/auto-refresh-provider.vue'
import datetime from '@/filters/datetime'
import duration from '@/filters/duration'

defineOptions({
  name: 'CsvBatchList',
})

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { isPortalLogin } = useAuthComputed()
const authStore = useAuthStore()
const isRtl = computed(() => authStore.isRtl)

// Use modules store instead of injection
const modulesStore = useModulesStore()

// Reactive data
const moduleName = ref('')

// Computed properties
const tableColumns = computed(() => [
  {
    name: `${t('batch_number')}`,
    key: 'batchNumber',
    width: '130px',
  },
  {
    name: `${t('created_by')}`,
    key: 'createdBy',
    width: '130px',
  },
  { name: `${t('status')}`, key: 'status', width: '150px' },
  {
    name: `${t('created_date')}`,
    key: 'createdTime',
    width: '200px',
  },
  { name: `${t('end_date')}`, key: 'endTime', width: '200px' },
  {
    name: `${t('processing_time')}`,
    key: 'processingTime',
    width: '150px',
  },
  ...(moduleName.value === Constants.CREDENTIAL
    ? [
        {
          name: `${t('connection_type')}`,
          key: 'discoveryType',
          width: '150px',
        },
      ]
    : []),
  ...(moduleName.value === Constants.IP_NETWORK
    ? [
        {
          name: `${t('connection_type')}`,
          key: 'ipRangeType',
          width: '150px',
        },
      ]
    : []),
  ...(moduleName.value === Constants.CLOUD_NETWORK
    ? [
        {
          name: `${t('connection_type')}`,
          key: 'cloudType',
          width: '150px',
        },
      ]
    : []),
  {
    name: `${t('total_record')}`,
    key: 'totalCount',
    width: '120px',
  },
  {
    name: `${t('success_record')}`,
    key: 'successRecordCount',
    width: '150px',
  },
  {
    name: `${t('failed_record')}`,
    key: 'failedRecordCount',
    width: '50px',
  },
  {
    name: `${t('file_type')}`,
    key: 'importFileType',
    width: '120px',
  },
  {
    name: `${t('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
])

const backLink = computed(() => {
  let link = ''
  if (getAssetTypeSystemName[moduleName.value]) {
    link = modulesStore.getModuleRoute('asset', '', {
      params: { assetType: moduleName.value },
    })
  }
  if (moduleName.value === Constants.CMDB) {
    link = modulesStore.getModuleRoute('cmdb', '', {
      params: { ciType: moduleName.value },
    })
  }
  if (moduleName.value === 'contract') {
    link = modulesStore.getModuleRoute('contract', '')
  }
  if (moduleName.value === 'project') {
    link = modulesStore.getModuleRoute('project', '')
  }
  if (moduleName.value === Constants.PRODUCT || moduleName.value === Constants.PRODUCTVENDOR) {
    link = modulesStore.getModuleRoute('asset-management', 'product-catalog')
  }
  if (moduleName.value === 'vendor') {
    link = modulesStore.getModuleRoute('asset-management', 'vendor-catalog')
  }
  if (moduleName.value === 'manufacturer') {
    link = modulesStore.getModuleRoute('asset-management', 'manufacturer-catalog')
  }
  if (moduleName.value === 'requester' || moduleName.value === 'technician') {
    link = modulesStore.getModuleRoute('users', '', {
      params: { userType: moduleName.value },
    })
  }
  if (moduleName.value === Constants.USER_GROUP) {
    link = modulesStore.getModuleRoute('user-groups', '', {
      params: { groupType: route.query.userType },
    })
  }
  if (moduleName.value === Constants.ASSET_GROUP) {
    link = modulesStore.getModuleRoute('asset-management', 'asset-group', {
      query: { moduleName: Constants.ASSET },
    })
  }
  if (moduleName.value === Constants.CI_GROUP) {
    link = modulesStore.getModuleRoute('asset-management', 'ci-group', {
      query: { moduleName: Constants.CMDB },
    })
  }
  if (moduleName.value === 'department') {
    link = modulesStore.getModuleRoute('organization', 'department')
  }
  if (moduleName.value === 'location') {
    link = modulesStore.getModuleRoute('organization', 'location')
  }
  if (moduleName.value === 'software_license') {
    link = modulesStore.getModuleRoute('software-license', '')
  }
  if (['snmp_property_device', 'snmp_property'].indexOf(moduleName.value) >= 0) {
    link = modulesStore.getModuleRoute('asset-management', 'snmp-custom-properties')
  }
  if (['ip_network', 'cloud_network', 'private_cloud_network'].indexOf(moduleName.value) >= 0) {
    link = modulesStore.getModuleRoute('asset-management', 'discovery')
  }
  if (['credential'].indexOf(moduleName.value) >= 0) {
    link = modulesStore.getModuleRoute('asset-management', 'credentials')
  }
  if (
    (moduleName.value === Constants.REQUEST ||
      moduleName.value === Constants.PROBLEM ||
      moduleName.value === Constants.CHANGE ||
      moduleName.value === Constants.RELEASE ||
      moduleName.value === Constants.ASSET) &&
    route.query.type === 'category'
  ) {
    link = modulesStore.getModuleRoute('category', undefined, {
      query: { type: moduleName.value },
    })
  }
  if (
    moduleName.value === Constants.REQUEST &&
    route.query.type !== 'category' &&
    !isPortalLogin.value
  ) {
    link = modulesStore.getModuleRoute('ticket', undefined, {
      params: { ticketType: moduleName.value },
    })
  }
  if (moduleName.value === Constants.SERVICE_CATALOG) {
    link = modulesStore.getModuleRoute('ticket', undefined, {
      params: { ticketType: Constants.REQUEST },
    })
  }
  if (moduleName.value === Constants.REQUEST && isPortalLogin.value) {
    link = modulesStore.getModuleRoute('support-portal', 'my-requests')
  }
  // Planning import is opened from the project detail page, so return there.
  if (moduleName.value === Constants.TASK) {
    link = modulesStore.getModuleRoute(
      isPortalLogin.value ? 'support-portal' : 'project',
      isPortalLogin.value ? 'view-project' : 'view',
      { params: { id: route.query.id } }
    )
  }
  if (moduleName.value === Constants.IPRANGELOCATION) {
    link = modulesStore.getModuleRoute('asset-management', 'ipRangeLocation')
  }
  return link
})

// router.back() loops when this page was reached via the admin sidebar's "Back to App"
// (history: batch → admin → batch), so navigate to the originating list page instead.
function goBack() {
  if (backLink.value) {
    router.push(backLink.value)
  } else {
    router.back()
  }
}

// Methods
function getCsvBatch(limit, offset) {
  let modName =
    moduleName.value === 'requester' || moduleName.value === 'technician'
      ? Constants.USER
      : [
            Constants.REQUEST,
            Constants.PROBLEM,
            Constants.CHANGE,
            Constants.RELEASE,
            Constants.ASSET,
          ].indexOf(moduleName.value) >= 0 && route.query.type === 'category'
        ? Constants.CATEGORY
        : moduleName.value

  const projectId = route.query.id

  let filter = {
    // user_group batches are split by userType carried in the route query
    // (requester | technician); every other module keeps moduleName as-is.
    userType: moduleName.value === Constants.USER_GROUP ? route.query.userType : moduleName.value,
    ...(projectId && { projectId: +projectId }),
  }
  return getCsvBatchesApi(modName, filter, limit, offset)
}

function handleDownloadReport(item) {
  const ext = item.importFileType === 'csv' ? 'csv' : 'xlsx'
  return {
    url: `download/csv/report/${item.id}`,
    fileName: `${item.batchNumber}_${t(item.moduleName)}_${Moment().format(
      'D-M-YYYY_H-m-s_a'
    )}.${ext}`,
  }
}

function formatDateTime(timestamp) {
  return Moment(timestamp).format('DD/MM/YYYY HH:mm:ss')
}

function formatDuration(milliseconds) {
  const duration = Moment.duration(milliseconds)
  const hours = Math.floor(duration.asHours())
  const minutes = duration.minutes()
  const seconds = duration.seconds()

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`
  } else if (minutes > 0) {
    return `${minutes}m ${seconds}s`
  } else {
    return `${seconds}s`
  }
}

// Lifecycle
onMounted(() => {
  moduleName.value = isPortalLogin.value ? Constants.REQUEST : route.params.moduleName
})
</script>

<style scoped>
.back-button {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 20px;
  height: 20px;
  margin-left: 0;
  font-size: 12px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
}

.back-button:hover {
  color: var(--text-neutral-ligher);
}
</style>
