<template>
  <div class="!h-full">
    <FlotoCrudContainer
      v-if="!loading"
      ref="list"
      as-table
      :scrollable="scrollable"
      :module-name="parentModuleName"
      :fetch-fn="fetchTicketFn"
      :delete-fn="deleteComputerFn"
      :columns="tableColumns"
      :selectable="selectable"
      v-bind="attrs"
      @selection-change="emit('selection-change', $event)"
    >
      <template v-if="searchable" #add-controls="{ refreshList }">
        <MRow :gutter="8" type="flex" align="middle">
          <MCol
            :size="importFilterType ? undefined : 8"
            :class="{ 'flex-1 min-w-0': importFilterType }"
          >
            <FlotoSearchBar
              ref="searchBar"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="false"
              :module-name="parentModuleName"
              :exclude-search-params="handleExcludeSearchParams"
              :addition-search-params="additionSearchParams"
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
          <MCol v-if="importFilterType" class="flex-none!">
            <ImportFilter
              :model-value="importFilter"
              :type="importFilterType"
              :apply-fn="applyImportFilter"
            />
          </MCol>
        </MRow>
      </template>
      <template v-if="allowBulkAction" #bulk-actions="slotData">
        <slot name="bulk-actions" v-bind="slotData" />
      </template>
      <template #name="{ item }">
        <td class="text-ellipsis">
          <ResourceListTitle
            :name="item.name"
            open-in-new-tab
            :link="
              modulesStore.getModuleRoute('computer', 'view', {
                params: { id: item.id, configType: moduleName },
              })
            "
            :internal-link="!disableRoute"
            v-bind="attrs"
          >
            <template #before-title>
              <FlotoDot
                :bg="item.active ? '#6bda7b' : '#ffe000'"
                class="cursor-pointer !mr-2"
                :size="12"
              />
            </template>
          </ResourceListTitle>
        </td>
      </template>
      <template #agentName="{ item }">
        <td class="text-ellipsis">
          {{ item.agentName || '---' }}
        </td>
      </template>
      <template #hostName="{ item }">
        <td class="text-ellipsis">
          {{ item.hostName || '---' }}
        </td>
      </template>
      <template #ipAddress="{ item }">
        <td class="text-ellipsis">
          {{ item.ipAddress || '---' }}
        </td>
      </template>
      <template #pollerId="{ item }">
        <td class="text-ellipsis">
          {{ getPollerName(item.pollerId) }}
        </td>
      </template>
      <template #osName="{ item }">
        <td class="text-ellipsis">
          {{ item.osName || '---' }}
        </td>
      </template>
      <template #agentVersion="{ item }">
        <td class="text-ellipsis">
          {{ item.agentVersion || '---' }}
        </td>
      </template>
      <template #lastRefreshCallTime="{ item }">
        <td class="text-ellipsis">
          {{ datetime(item.lastRefreshCallTime) || '---' }}
        </td>
      </template>
      <template #endpointGroup="{ item }">
        <td>
          <SelectedItemPills
            v-if="getComputerGroupNames(item.computerGroupIds).length"
            :value="getComputerGroupNames(item.computerGroupIds)"
            variant="neutral-lighter"
            :use-popover="false"
            :wrap="false"
          />
          <span v-else>---</span>
        </td>
      </template>
      <template #servicePack="{ item }">
        <td class="text-ellipsis">
          {{ item.servicePack || '---' }}
        </td>
      </template>
      <template #architecture="{ item }">
        <td class="text-ellipsis">
          <ArchitecturePicker
            :model-value="item.architecture"
            :as-input="false"
            disabled
            placeholder="---"
          />
        </td>
      </template>
      <template #loggedOnUser="{ item }">
        <td class="text-ellipsis">
          <FlotoUserDrawer v-if="item.loggedOnUser" :user-id="item.loggedOnUser" />
          <span v-else>---</span>
        </td>
      </template>
      <template #credentialProfileName="{ item }">
        <td class="text-ellipsis">
          <div class="flex">
            {{ item.credentialProfileName || '---' }}
          </div>
        </td>
      </template>
      <template #patchEnabled="{ item }">
        <td class="text-ellipsis">
          {{ item.patchEnabled || '---' }}
        </td>
      </template>
      <template #healthType="{ item }">
        <td class="text-ellipsis">
          <SystemHealthPicker
            :model-value="item.healthType"
            :as-input="false"
            disabled
            placeholder="---"
          />
        </td>
      </template>
      <template #rebootRequired="{ item }">
        <td class="text-ellipsis">
          {{ item.rebootRequired ? tc('yes') : tc('no') }}
        </td>
      </template>
      <template #remoteOfficeId="{ item }">
        <td class="text-ellipsis">
          <MTag variant="neutral-lighter" :closable="false">
            {{ getRemoteOfficeName(item.remoteOfficeId) }}
          </MTag>
        </td>
      </template>
      <template #actions="{ item, remove }">
        <td
          :class="{
            'sticky-action': actionSticked.indexOf(item.id) >= 0,
            'hover-action-container': hoverableActions,
          }"
        >
          <slot
            name="action"
            :item="item"
            :stick-action="() => stickActionFor(item)"
            :unstick-action="() => unStickActionFor(item)"
          >
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: deleteItemLabel })"
              @confirm="remove"
            />
          </slot>
        </td>
      </template>
      <template v-slot="slotData">
        <slot v-bind="slotData"></slot>
      </template>
    </FlotoCrudContainer>
    <FlotoTableSkeleton v-else />
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useComputerGroupNames } from '@/composables/useComputerGroupNames'
import { useModulesStore } from '@/state/modulesStore'
import {
  computerExcludeSearchParams,
  endpointAgentIdSearchParams,
  endpointGroupSearchParams,
} from '@components/search/sources'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import SelectedItemPills from '@components/tree-picker/selected-item-pills.vue'
import ImportFilter from '@components/import-filter/import-filter.vue'
import { useImportFilter } from '@components/import-filter/useImportFilter'
import CloneDeep from 'lodash/cloneDeep'
import ArchitecturePicker from '@components/data-picker/architecture-picker.vue'
import SystemHealthPicker from '@components/data-picker/system-health-picker.vue'
import Uniq from 'lodash/uniq'
import datetime from '@/filters/datetime.js'
import { searchComputerApi } from '@modules/computer/computer-api'
import { getRemoteOfficesApi } from '@modules/patch-management/api/remote-office-api.js'
import {
  getAgentSettingApi,
  getDiscoverPollerConfigApi,
} from '@modules/asset-management/api/discovery-agents-api'
import Constants from '@constants'

defineOptions({ name: 'ComputerSelectionList' })

const props = defineProps({
  moduleName: { type: String, default: () => Constants.PATCH_COMPUTERS },
  ids: { type: Array, default: undefined },
  excludedIds: { type: Array, default: undefined },
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  includePlatformQual: { type: Boolean, default: false },
  platform: { type: String, default: undefined },
  hiddenColumns: { type: Array, default: () => [] },
  showAgentId: { type: Boolean, default: false },
  showLastSyncDate: { type: Boolean, default: false },
  showEndpointGroup: { type: Boolean, default: false },
  excludeSearchParams: { type: Array, default: () => [] },
  hoverableActions: { type: Boolean, default: false },
  bulkDeleteFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  type: { type: String, default: undefined },
  allowBulkAction: { type: Boolean, default: false },
  mode: { type: String, default: undefined },
  disableRoute: { type: Boolean, default: false },
  itemLabel: {
    type: String,
    default: 'computer',
  },
  importFilterType: { type: String, default: undefined },
})

const emit = defineEmits(['selection-change'])
const attrs = useAttrs()
const modulesStore = useModulesStore()
const { t, tc } = useI18n()

const parentModuleName = Constants.AGENT
const computerExcludeSearchParamsLocal = computerExcludeSearchParams
const additionSearchParams = computed(() =>
  reactive([
    ...(props.showAgentId ? endpointAgentIdSearchParams() : []),
    ...(props.showEndpointGroup ? endpointGroupSearchParams() : []),
  ])
)
// Guard the label so an empty/undefined itemLabel can't reach i18n.
const deleteItemLabel = computed(() => tc(props.itemLabel || 'computer'))

const optForMoreSecureCommunication = ref(false)
const loading = ref(true)
const actionSticked = ref([])
const currentSelectedSearch = ref(null)
const searchCriterias = ref({ quals: [] })
const { importFilter, applyImportFilter, trackFetch, withFilter } = useImportFilter(() => refresh())
const remoteOfficeList = ref([])
const pollerList = ref([])
const { loadComputerGroupNames, getComputerGroupNames } = useComputerGroupNames()
const list = ref(null)

const tableColumns = computed(() => [
  {
    name: `${t('endpoint_id')}`,
    key: 'name',
    width: '150px',
  },
  ...(props.showAgentId ? [{ name: t('agent_id'), key: 'agentName', width: '150px' }] : []),
  { name: `${tc('host_name')}`, key: 'hostName' },
  { name: `${tc('ip_address')}`, key: 'ipAddress', minWidth: '100px' },
  { name: `${tc('poller')}`, key: 'pollerId' },
  { name: `${tc('os_name')}`, key: 'osName' },
  {
    name: `${tc('agent_credential_profile')}`,
    key: 'credentialProfileName',
  },
  {
    name: `${tc('version')}`,
    key: 'agentVersion',
  },
  ...(props.showLastSyncDate
    ? [{ name: t('last_sync_date'), key: 'lastRefreshCallTime', minWidth: '180px' }]
    : []),
  ...(props.showEndpointGroup
    ? [{ name: tc('endpoint_group'), key: 'endpointGroup', minWidth: '150px' }]
    : []),
  ...(props.hiddenColumns.indexOf('servicePack') < 0
    ? [{ name: tc('service_pack'), key: 'servicePack' }]
    : []),
  ...(props.hiddenColumns.indexOf('architecture') < 0
    ? [{ name: tc('architecture'), key: 'architecture' }]
    : []),
  ...(props.hiddenColumns.indexOf('loggedOnUser') < 0
    ? [{ name: tc('used_by'), key: 'loggedOnUser' }]
    : []),
  ...(props.hiddenColumns.indexOf('patchEnabled') < 0
    ? [
        {
          name: `${t('patch_status')}`,
          key: 'patchEnabled',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('healthType') < 0
    ? [
        {
          name: `${tc('system_health')}`,
          key: 'healthType',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('rebootRequired') < 0
    ? [
        {
          name: `${tc('reboot_required')}`,
          key: 'rebootRequired',
          minWidth: '120px',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('remoteOfficeId') < 0
    ? [
        {
          name: `${tc('remote_office')}`,
          key: 'remoteOfficeId',
          width: '150px',
        },
      ]
    : []),
  ...(props.hasActions
    ? [
        {
          name: `${tc('action', 2)}`,
          key: 'actions',
          width: '120px',
        },
      ]
    : []),
])

const handleExcludeSearchParams = computed(() => {
  let result

  if (props.excludeSearchParams.length) {
    switch (props.moduleName) {
      case Constants.PACKAGES_REMOTE_DEPLOYMENT || Constants.REGISTRY_REMOTE_DEPLOYMENT:
        result = [...props.excludeSearchParams, 'healthType', 'os_platform', 'lastRefreshCallTime']
        break
      case Constants.ASSET_CONFIGURATION:
        result = [...props.excludeSearchParams, 'healthType']
        break
      default:
        result = props.excludeSearchParams
    }
  } else {
    // Callers with their own exclusions decide; only the default list follows the column opt-in.
    result = props.showLastSyncDate
      ? computerExcludeSearchParamsLocal.filter((p) => p !== 'lastRefreshCallTime')
      : computerExcludeSearchParamsLocal
  }
  return result
})

onMounted(() => {
  getAgentServerCommunicaionPrefereces()
})

function getAgentServerCommunicaionPrefereces() {
  return getAgentSettingApi().then((response) => {
    optForMoreSecureCommunication.value = response.optForMoreSecureCommunication
    loading.value = false
  })
}

function deleteComputerFn(item) {
  if (props.deleteFn) {
    return props.deleteFn(item)
  } else {
    return Promise.resolve({})
  }
}

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

function fetchTicketFn(limit, offset) {
  return trackFetch(fetchComputers(limit, offset))
}

function fetchComputers(limit, offset) {
  const criterias = withFilter(CloneDeep(searchCriterias.value))
  let filters = {}
  if (props.excludedIds) {
    filters.excludedIds = props.excludedIds
  }
  if (props.ids) {
    filters.ids = props.ids
  }
  if (props.includePlatformQual) {
    filters.platform = 'windows'
  }
  if (props.platform) {
    filters.autoDeploymentPlatform = props.platform
  }
  const request = props.fetchFn
    ? props.fetchFn(filters, criterias, limit, offset)
    : searchComputerApi(filters, criterias, limit, offset)
  return request.then((data) => {
    const ids = data.items.map((i) => i.remoteOfficeId)
    if (ids.length) {
      getRemoteOffice(ids)
    }
    const pollerIds = data.items.map((i) => i.pollerId)
    if (pollerIds.length) {
      getPollers(pollerIds)
    }
    if (props.showEndpointGroup) {
      loadComputerGroupNames(data.items)
    }
    return data
  })
}

function refresh() {
  list.value && list.value.refresh && list.value.refresh()
}

function stickActionFor(item) {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

function unStickActionFor(item) {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

function getRemoteOffice(ids) {
  return getRemoteOfficesApi({ ids }, undefined, undefined, {
    archived: true,
  }).then((data) => {
    remoteOfficeList.value = data.items
  })
}

function getRemoteOfficeName(id) {
  const data = remoteOfficeList.value.find((i) => i.id === id)
  return (data || {}).name
}

function getPollers(ids) {
  return getDiscoverPollerConfigApi({ ids }).then((data) => {
    pollerList.value = data.items
  })
}

function getPollerName(id) {
  const data = pollerList.value.find((i) => i.id === id)
  return (data || {}).name ? (data || {}).name : '---'
}

defineExpose({ refresh })
</script>
