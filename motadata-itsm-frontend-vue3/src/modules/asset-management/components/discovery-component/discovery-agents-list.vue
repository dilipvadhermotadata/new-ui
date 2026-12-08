<template>
  <div>
    <template v-if="!loading">
      <div v-if="showAgentKpi" class="mb-3">
        <div class="flex justify-end mb-2">
          <MButton
            id="agent-kpi-refresh-btn"
            variant="neutral-lighter"
            shape="circle"
            :shadow="false"
            class="mx-1"
            @click="refreshStatsAndList"
          >
            <MIcon name="sync" size="md" />
          </MButton>
        </div>
        <DiscoveryAgentStats ref="agentStatsRef" />
      </div>
      <FlotoCrudContainer
        ref="discoveryAgentsCrud"
        as-table
        :selectable="selectable"
        prepend-new-item
        :fetch-fn="getDiscoveryAgents"
        :delete-fn="deleteDiscoveryAgents"
        :columns="tableColumns"
        v-bind="$attrs"
        :use-padding="false"
        @selection-change="$emit('selection-change', $event)"
        @pageChange="bulkUpdateErrors = null"
      >
        <template #add-controls="{ refreshList, sortedColumn }">
          <MRow v-if="showSearchSelector" class="mb-2" :gutter="0">
            <FlotoScrollDropdown
              v-model="selectedSearch"
              avoid-keyboard-navigation
              class="header-selector search-selector"
              :options="selectorOptions"
              @update:model-value="refreshList"
            >
              <template #trigger="{ toggle }">
                <div
                  class="inline-block text-neutral cursor-pointer md-text-base font-normal"
                  @click="toggle"
                >
                  {{ (selectorOptions.find((o) => o.key === selectedSearch) || {}).text }}
                  <MIcon name="chevron-down" class="ml-1" />
                </div>
              </template>
              <template #menu-item="{ item, selectItem }">
                <a href="javascript:;" class="item-link flex-1" @click.stop="selectItem(item)">
                  {{ item.text }}
                </a>
              </template>
            </FlotoScrollDropdown>
          </MRow>
          <MRow :gutter="0" class="mb-2">
            <MCol
              :size="
                hideSettingBtn && !showAgentActions
                  ? 12
                  : showAgentActions
                    ? hideSettingBtn
                      ? 10
                      : 9
                    : 6
              "
              class="!flex items-center flex-nowrap"
            >
              <div v-if="searchable" class="flex-1 mr-1">
                <FlotoSearchBar
                  ref="searchBar"
                  :allow-keywords="false"
                  :allow-save-search="false"
                  :persist-criteria="false"
                  :module-name="constants.AGENT"
                  :exclude-search-params="excludedSearchParams"
                  :addition-search-params="additionSearchParams"
                  :credential-profile-type="type"
                  @change="applyCriteria($event, refreshList)"
                />
              </div>
              <FlotoDropdownPicker
                v-if="allowBulkAction"
                :options="filterOptions"
                :model-value="filterType"
                class="mx-1"
                @update:model-value="handleFilterChange($event, refreshList)"
              >
                <template #trigger>
                  <MButton
                    id="all-btn"
                    ref="buttonRef"
                    tabindex="0"
                    role="button"
                    class="pr-0 !flex items-center"
                    variant="neutral-lighter"
                    :shadow="false"
                    @keydown="handleKeyDown"
                  >
                    {{ filterType ? t(filterType) : t('all') }}

                    <MIcon name="filter" size="lg" />
                  </MButton>
                </template>
              </FlotoDropdownPicker>
              <MTooltip v-if="allowBulkAction && !showAgentKpi" class="ml-auto">
                <template #trigger>
                  <MButton
                    id="refresh-btn"
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    class="mx-1"
                    :aria-label="t('refresh')"
                    @click="refreshList"
                  >
                    <MIcon name="sync" size="md" />
                  </MButton>
                </template>
                {{ tc('refresh') }}
              </MTooltip>
            </MCol>
            <MCol
              v-if="showAgentActions"
              :size="hideSettingBtn ? 2 : 3"
              class="!flex items-center justify-end"
            >
              <ExportButton
                :button-text="t('download')"
                :header="t('download')"
                :file-name="t('agent', 2)"
                :options="[
                  { text: t('excel'), value: 'excel' },
                  { text: t('csv'), value: 'csv' },
                ]"
                :default-data="{ exportFormat: 'excel' }"
                :download-fn="(data) => handleDownload(data, sortedColumn)"
              >
                <template #trigger>
                  <MTooltip>
                    <template #trigger>
                      <MButton
                        id="agent-download-btn"
                        shape="circle"
                        variant="neutral-lighter"
                        :shadow="false"
                        :aria-label="t('download')"
                      >
                        <MIcon name="download" size="md" />
                      </MButton>
                    </template>
                    {{ t('download') }}
                  </MTooltip>
                </template>
              </ExportButton>
              <AgentActionsDrawer :type="type" />
            </MCol>
          </MRow>
        </template>
        <template #before-list>
          <MRow v-if="bulkUpdateErrors?.length">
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
                  <b
                    class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                    style="text-decoration: underline"
                  >
                    <span>{{ t('view_error_details') }}</span>
                    <MIcon name="chevron-right" class="ml-1" />
                  </b>
                </BulkUpdateErrorDrawer>
                <template #close-btn>
                  <div class="flex items-center">
                    <MIcon name="times" @click="bulkUpdateErrors = null" />
                  </div>
                </template>
              </MAlert>
            </MCol>
          </MRow>
        </template>
        <template v-if="allowBulkAction" #bulk-actions="slotData">
          <BulkActions
            :filter="filterType"
            v-bind="slotData"
            :type="type"
            @bulk-update-error="handleBulkUpdateErrors"
          />
        </template>
        <template #name="{ item }">
          <td class="resource-link text-ellipsis">
            <FlotoDot
              :bg="item.active ? '#6bda7b' : '#ffe000'"
              class="cursor-pointer mr-2"
              :size="12"
            />
            {{ item.name }}
          </td>
        </template>
        <template #assetName="{ item }">
          <td class="text-ellipsis">
            <FlotoLink
              v-if="item.assetId && item.assetName"
              :to="getAssetLink(item.assetId)"
              target="_blank"
            >
              {{ item.assetName }}
            </FlotoLink>
            <span v-else>{{ item.assetName || '---' }}</span>
          </td>
        </template>
        <template #ciName="{ item }">
          <td class="text-ellipsis">
            <FlotoLink
              v-if="item.assetId && item.ciName"
              :to="getCiLink(item.assetId)"
              target="_blank"
            >
              {{ item.ciName }}
            </FlotoLink>
            <span v-else>{{ item.ciName || '---' }}</span>
          </td>
        </template>
        <template #pollerId="{ item }">
          <td class="text-ellipsis">
            {{ getPollerName(item.pollerId) }}
          </td>
        </template>
        <template #lastRefreshCallTime="{ item }">
          <td class="text-ellipsis">
            {{ formatDateTime(item.lastRefreshCallTime) }}
          </td>
        </template>
        <template #usageDuration="{ item }">
          <td class="text-ellipsis">
            {{ formatDuration(item.usageDuration) }}
          </td>
        </template>
        <template #lastUsedTime="{ item }">
          <td class="text-ellipsis">
            <template v-if="item.lastUsedTime">
              {{ formatDateTime(item.lastUsedTime) }} ({{ formatTimeAgo(item.lastUsedTime) }})
            </template>
            <template v-else>---</template>
          </td>
        </template>
        <template #credentialProfileName="{ item }">
          <td class="text-ellipsis">
            <div class="flex">
              {{ item.credentialProfileName || '---' }}
            </div>
          </td>
        </template>
        <template #architecture="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.architecture">{{ tc(item.architecture) }}</span>
            <span v-else>---</span>
          </td>
        </template>
        <template #actions="{ item, remove, refreshList, toggleSelectAll }">
          <td
            :class="{
              'sticky-action': actionSticked.indexOf(item.id) >= 0,
              'hover-action-container': hoverableActions,
            }"
            @click="() => toggleSelectAll()"
          >
            <slot
              name="action"
              :item="item"
              :remove="remove"
              :stick-action="() => stickActionFor(item)"
              :unstick-action="() => unStickActionFor(item)"
            >
              <span class="flex items-center">
                <AgentLogTaskDrawer
                  v-if="!item.archived"
                  :resource="item"
                  :type="type"
                  @refresh="refreshList"
                />
                <FlotoDeleteBtn
                  v-if="!item.archived"
                  only-icon
                  size="lg"
                  :message="
                    t('confirm_archive_item', {
                      item: type ? t(type) : t('discovery_agent'),
                    })
                  "
                  @confirm="remove"
                />
                <MTooltip v-if="item.archived">
                  <template #trigger>
                    <FlotoAnchorLink
                      :aria-label="t('restore')"
                      @click="restoreAgents(item.id, refreshList)"
                    >
                      <MButton variant="neutral-lighter" :shadow="false" class="small-icon-button">
                        <MIcon
                          :id="`restore-${type}-${item.name}`"
                          name="trash-undo-alt"
                          size="lg"
                        />
                      </MButton>
                    </FlotoAnchorLink>
                  </template>
                  {{ t('restore') }}
                </MTooltip>
              </span>
            </slot>
          </td>
        </template>
      </FlotoCrudContainer>
    </template>
    <FlotoTableSkeleton v-else />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { generateId } from '@/utils/id'
import { discoveryAgentExcludeSearchParams } from '@/components/search/sources'
import CloneDeep from 'lodash/cloneDeep'
import { transformSearchCriteriaForServer } from '@/data/search'
import {
  transformBatchQualForServer,
  buildRelationalQualificationStructure,
  dropdownTypeMap,
} from '@/data/qualification'
import {
  getEndpointsByQualApi,
  deleteDiscoveryAgentsApi,
  restoreDiscoveryAgentsApi,
  getDiscoverPollerConfigApi,
  getAgentSettingApi,
} from '../../api/discovery-agents-api'
import BulkActions from './bulk-actions.vue'
import BulkUpdateErrorDrawer from './bulk-update-error-drawer.vue'
import AgentLogTaskDrawer from './discovery-agent/agent-log-task-drawer.vue'
import AgentActionsDrawer from './discovery-agent/agent-actions-drawer.vue'
import DiscoveryAgentStats from './discovery-agent-stats.vue'
import Uniq from 'lodash/uniq'
import { useAuthComputed } from '@/state/auth/helpers'
import { keyEvents } from '@/utils/keyevents'
import { getOperatorMaps } from '@/data/form'
import datetime from '@/filters/datetime.js'
import durationFilter from '@/filters/duration.js'
import timeagoFilter from '@/filters/timeago.js'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useModules } from '@/composables/useModules'
import { getDetailLinkForModule } from '@/utils/get-module-detail-link'
import { downloadApi } from '@/modules/reports/reports-api'
import { buildGridDownloadPayload } from '../../helpers/grid-download'

defineOptions({ name: 'DiscoveryAgentsList' })

const props = defineProps({
  hideSettingBtn: { type: Boolean, default: false },
  fetchFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  restoreFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  allowBulkAction: { type: Boolean, default: false },
  hiddenColumns: {
    type: Array,
    default() {
      return ['lastUsedTime', 'usageDuration']
    },
  },
  hoverableActions: { type: Boolean, default: false },
  excludeItemsById: {
    type: Array,
    default() {
      return []
    },
  },
  type: {
    type: String,
    default() {
      return 'agent'
    },
  },
  showSearchSelector: { type: Boolean, default: false },
  excludeOsPlatformQualification: { type: Boolean, default: false },
  showAgentKpi: { type: Boolean, default: false },
  showAgentActions: { type: Boolean, default: false },
})

const emit = defineEmits(['selection-change'])

const { t, tc, __t } = useI18n()
const { sessionValid } = useAuthComputed()
const { availableModules } = useLicenseComputed()
const { attachmentPassword } = usePreferenceComputed()
const modules = useModules()
const constants = Constants

const hasAssetModule = computed(() => (availableModules.value || []).indexOf(constants.ASSET) >= 0)
const hasCmdbModule = computed(() => (availableModules.value || []).indexOf(constants.CMDB) >= 0)

// Template refs
const searchBar = ref(null)
const buttonRef = ref(null)
const agentStatsRef = ref(null)
const discoveryAgentsCrud = ref(null)

// Reactive state
const loading = ref(true)
const filterType = ref(undefined)
const optForMoreSecureCommunication = ref(false)
const searchCriterias = ref({
  quals: [],
})
const actionSticked = ref([])
const pollerList = ref([])
const bulkUpdateErrors = ref(null)
const selectedSearch = ref('all_agents')

// Computed properties
const filterOptions = computed(() => [
  { text: tc('all'), key: 'all' },
  { text: tc('archived'), key: 'archived' },
])

const selectorOptions = computed(() => [
  { text: __t('all_agents'), key: 'all_agents' },
  {
    text: __t('agent_with_software_installed'),
    key: 'agent_with_software_installed',
  },
])

const excludedSearchParams = computed(() => {
  if (props.type === constants.INTEGRATION_CONNECTOR) {
    return [
      ...discoveryAgentExcludeSearchParams,
      'pollerId',
      'agent_activation_status',
      'agentVersion',
    ]
  }
  return discoveryAgentExcludeSearchParams
})

const additionSearchParams = computed(() => {
  if (props.type === constants.INTEGRATION_CONNECTOR) {
    return [
      {
        key: generateId(),
        name: tc('activation_status'),
        paramName: 'connector_activation_status',
        inputType: 'dropdown',
        paramType: 'variable',
        valueType: 'boolean',
        exclusive: true,
        showOnSupportPortal: true,
        options: dropdownTypeMap.agentActivationStatus().options,
        operators: [...getOperatorMaps().equal],
        allowedModules: [constants.AGENT],
      },
      {
        key: generateId(),
        name: tc('version'),
        paramName: 'version',
        inputType: 'tags',
        valueType: 'string',
        exclusive: true,
        showOnSupportPortal: true,
        operators: [...getOperatorMaps().list, ...getOperatorMaps().stringMatch],
        allowedModules: [constants.AGENT],
      },
    ]
  }
  return []
})

const tableColumns = computed(() => {
  return [
    { name: tc('id'), key: 'name', sortable: true },
    ...(hasAssetModule.value && props.type !== constants.INTEGRATION_CONNECTOR
      ? [{ name: `${tc('assetid')}`, key: 'assetName' }]
      : []),
    ...(hasCmdbModule.value && props.type !== constants.INTEGRATION_CONNECTOR
      ? [{ name: `${tc('ciid')}`, key: 'ciName' }]
      : []),
    { name: tc('host_name'), key: 'hostName' },
    { name: tc('ip_address'), key: 'ipAddress' },
    ...(props.hiddenColumns.indexOf('pollerId') < 0
      ? [{ name: tc('poller'), key: 'pollerId' }]
      : []),
    { name: tc('os'), key: 'osName' },
    ...(props.type === 'integration_connector'
      ? [
          {
            name: tc('version'),
            key: 'version',
          },
        ]
      : [
          {
            name: tc('version'),
            key: 'agentVersion',
            sortable: true,
          },
        ]),
    ...(props.hiddenColumns.indexOf('lastRefreshCallTime') < 0
      ? [{ name: tc('last_sync_date'), key: 'lastRefreshCallTime', sortable: true }]
      : []),
    ...(props.hiddenColumns.indexOf('usageDuration') < 0
      ? [{ name: tc('usage_duration'), key: 'usageDuration' }]
      : []),
    ...(props.hiddenColumns.indexOf('lastUsedTime') < 0
      ? [{ name: tc('last_used'), key: 'lastUsedTime' }]
      : []),
    {
      name: tc('credential_profile'),
      key: 'credentialProfileName',
    },
    ...(props.hiddenColumns.indexOf('architecture') < 0
      ? [{ name: tc('architecture'), key: 'architecture', sortable: true }]
      : []),
    ...(props.hasActions
      ? [
          {
            name: tc('action', 2),
            key: 'actions',
            width: '120px',
          },
        ]
      : []),
  ]
})

// Filter methods (replacing Vue 2 filters)
const formatDateTime = (value) => {
  return datetime(value)
}

const formatDuration = (value) => {
  return durationFilter(value)
}

const formatTimeAgo = (value) => {
  return timeagoFilter(value)
}

// Methods
const handleKeyDown = ($event) => {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef.value) {
        buttonRef.value.click()
      }
    }
  }
}

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

const getAgentServerCommunicaionPrefereces = () => {
  // Fast-path: if the session isn't valid yet, skip the request entirely
  if (!sessionValid.value) {
    loading.value = false
    optForMoreSecureCommunication.value = false
    return Promise.resolve(null)
  }
  return getAgentSettingApi().then((response) => {
    optForMoreSecureCommunication.value = response.optForMoreSecureCommunication
    loading.value = false
  })
}

const getDiscoveryAgents = (limit, offset, sortedColumn) => {
  const criterias = CloneDeep(searchCriterias.value)
  if (props.excludeItemsById.length) {
    const q = transformSearchCriteriaForServer(constants.AGENT, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludeItemsById,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }
  const q = transformBatchQualForServer(
    [
      buildRelationalQualificationStructure(
        'os_platform',
        'not_in',
        ['android', 'ios'],
        'listEnum',
        'variable'
      ),
    ],
    'and'
  )
  if (!props.excludeOsPlatformQualification) {
    criterias.quals.push(q)
  }
  if (props.fetchFn) {
    return props
      .fetchFn(
        criterias,
        filterType.value ? { [filterType.value]: true } : {},
        limit,
        offset,
        props.showSearchSelector
          ? {
              isGetAllAgents: selectedSearch.value === 'all_agents',
            }
          : {},
        sortedColumn
      )
      .then((data) => {
        const pollerIds = data.items.map((i) => i.pollerId)
        if (pollerIds.length) {
          getPollers(pollerIds)
        }
        return data
      })
  }
  return getEndpointsByQualApi(
    criterias,
    filterType.value ? { [filterType.value]: true } : {},
    limit,
    offset,
    sortedColumn
  ).then((data) => {
    const pollerIds = data.items.map((i) => i.pollerId)
    if (pollerIds.length) {
      getPollers(pollerIds)
    }
    return data
  })
}

const deleteDiscoveryAgents = ({ id }) => {
  const arr = []
  arr.push(id)
  if (props.deleteFn) {
    return props.deleteFn(arr)
  }
  return deleteDiscoveryAgentsApi(arr)
}

const handleFilterChange = (key, refreshList) => {
  filterType.value = key === 'all' ? undefined : key
  refreshList()
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

const stickActionFor = (item) => {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

const restoreAgents = (id, refreshList) => {
  const arr = []
  arr.push(id)
  if (props.restoreFn) {
    return props.restoreFn(arr).then(() => {
      refreshList()
    })
  }
  return restoreDiscoveryAgentsApi(arr).then(() => {
    refreshList()
  })
}

const getPollers = (ids) => {
  if (!sessionValid.value) {
    pollerList.value = []
    return Promise.resolve([])
  }
  return getDiscoverPollerConfigApi({ ids }).then((data) => {
    pollerList.value = data.items
  })
}

const getPollerName = (id) => {
  const data = pollerList.value.find((i) => i.id === id)
  return (data || {}).name ? (data || {}).name : '---'
}

const getAssetLink = (id) => {
  return (getDetailLinkForModule(constants.ASSET_HARDWARE, id, modules) || {}).link
}

const getCiLink = (id) => {
  return (getDetailLinkForModule(constants.CMDB, id, modules) || {}).link
}

const handleDownload = (data, sortedColumn) => {
  // Fixed, spec-defined visible columns (AGNT_001 §3); Asset/CI ID gated by license.
  const columns = [
    'name',
    ...(hasAssetModule.value ? ['agentAssetName'] : []),
    ...(hasCmdbModule.value ? ['agentCiName'] : []),
    'hostName',
    'ipAddress',
    'pollerId',
    'osName',
    'agentVersion',
    'lastRefreshCallTime',
    'credentialProfileName',
    'architecture',
  ]

  const quals = [...((searchCriterias.value || {}).quals || [])]
  if (filterType.value === 'archived') {
    quals.push(buildRelationalQualificationStructure('removed', 'equal', true, 'boolean', 'db'))
  }
  const payload = buildGridDownloadPayload({
    model: constants.AGENT,
    data,
    columns,
    quals,
    exportDisplayName: 'Agents',
    preferencePassword: attachmentPassword.value,
    propKeyPrefix: 'agent.',
    unprefixedColumns: ['agentAssetName', 'agentCiName'],
    reportDetailRest: {
      type: 'AgentReportDetailRest',
      agentType: 'agent',
      definedPropertyType: 'discovery_agent',
    },
  })
  return downloadApi(constants.AGENT, payload, sortedColumn)
}

const refreshStatsAndList = () => {
  refreshAgentStats()
  refreshAgentsList()
}

const refreshAgentStats = () => {
  if (agentStatsRef.value) {
    agentStatsRef.value.fetchKpi()
  }
}

const refreshAgentsList = () => {
  if (discoveryAgentsCrud.value) {
    discoveryAgentsCrud.value.refresh()
  }
}

// Lifecycle
onMounted(() => {
  getAgentServerCommunicaionPrefereces()
})
</script>
