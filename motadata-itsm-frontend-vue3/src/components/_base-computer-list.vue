<template>
  <div class="!h-full">
    <FlotoCrudContainer
      v-if="!loading"
      ref="listRef"
      :as-table="!isCardView"
      :class="{ 'card-view': isCardView, '-mx-4': !isCardView && scrollable }"
      :scrollable="scrollable"
      :module-name="parentModuleName"
      :fetch-fn="fetchTicketFn"
      :delete-fn="deleteComputerFn"
      :columns="tableColumns"
      :selectable="selectable"
      :skeleton="isCardView ? 'card' : 'table'"
      v-bind="attrs"
      @selection-change="emit('selection-change', $event)"
    >
      <template v-if="searchable" #add-controls="{ refreshList, items }">
        <!-- Flex, not an 8/4 grid: the search takes whatever the buttons leave,
             so a lone view toggle doesn't strand a third of the row empty. -->
        <div class="flex items-center gap-3 mb-4">
          <div class="flex-1 min-w-0">
            <FlotoSearchBar
              ref="searchBarRef"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="false"
              :module-name="parentModuleName"
              :exclude-search-params="handleExcludeSearchParams"
              :addition-search-params="handleAdditionSearchParams"
              @change="applyCriteria($event, refreshList)"
            />
          </div>
          <ImportFilter
            v-if="importFilterType"
            class="shrink-0"
            :model-value="importFilter"
            :type="importFilterType"
            :apply-fn="applyImportFilter"
          />
          <div
            v-if="showManualPatchControls || cardView || $slots['header-controls']"
            class="flex shrink-0 items-center gap-2"
          >
            <slot v-if="showManualPatchControls" name="add-controls" :items="items"></slot>
            <slot name="header-controls"></slot>
            <ViewModeToggle v-if="cardView" v-model="viewMode" :storage-key="viewModeStorageKey" />
          </div>
        </div>
      </template>

      <template v-if="allowBulkAction" #bulk-actions="slotData">
        <BulkActions
          v-bind="{ ...attrs, ...slotData }"
          :module-name="parentModuleName"
          :mode="mode"
          :allow-manual-patch-action="allowManualPatchAction"
          @delete="handleDelete"
        />
      </template>

      <template #form><span /></template>

      <template #name="{ item }">
        <td class="text-ellipsis">
          <ResourceListTitle
            :name="showAgentId ? item.agentName : item.name"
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
              <EntityIconBadge
                :icon="osIconName(item.osName)"
                size="md"
                icon-size="sm"
                :status-color="agentStatusColor(item)"
                :dot-size="8"
                class="mr-2"
              />
            </template>
          </ResourceListTitle>
        </td>
      </template>

      <template #hostName="{ item }"
        ><td class="text-ellipsis">{{ item.hostName || '---' }}</td></template
      >
      <template #credentialProfileName="{ item }"
        ><td class="text-ellipsis">
          <div class="flex">{{ item.credentialProfileName || '---' }}</div>
        </td></template
      >
      <template #ipAddress="{ item }"
        ><td class="text-ellipsis">{{ item.ipAddress || '---' }}</td></template
      >
      <template #pollerId="{ item }"
        ><td class="text-ellipsis">
          {{ getPollerName(item.pollerId) }}
        </td></template
      >
      <template #osName="{ item }"
        ><td class="text-ellipsis">{{ item.osName || '---' }}</td></template
      >
      <template #agentVersion="{ item }"
        ><td class="text-ellipsis">
          {{ item.agentVersion || '---' }}
        </td></template
      >
      <template #servicePack="{ item }"
        ><td class="text-ellipsis">
          {{ item.servicePack || '---' }}
        </td></template
      >
      <template #architecture="{ item }"
        ><td class="text-ellipsis">
          <ArchitecturePicker
            :model-value="item.architecture"
            :as-input="false"
            disabled
            placeholder="---"
          /></td
      ></template>
      <template #loggedOnUser="{ item }"
        ><td class="text-ellipsis">
          <FlotoUserDrawer v-if="item.loggedOnUser" :user-id="item.loggedOnUser" /><span v-else
            >---</span
          >
        </td></template
      >
      <template #patchEnabled="{ item }"
        ><td class="text-ellipsis">
          {{ item.patchEnabled || '---' }}
        </td></template
      >
      <template #healthType="{ item }"
        ><td class="text-ellipsis">
          <SystemHealthPicker
            :model-value="item.healthType"
            :as-input="false"
            disabled
            placeholder="---"
          /></td
      ></template>
      <template #rebootRequired="{ item }"
        ><td class="text-ellipsis">
          {{ item.rebootRequired ? tc('yes') : tc('no') }}
        </td></template
      >
      <template #remoteOfficeId="{ item }"
        ><td class="text-ellipsis">
          <MTag variant="neutral-lighter" :closable="false">{{
            getRemoteOfficeName(item.remoteOfficeId)
          }}</MTag>
        </td></template
      >

      <template #actions="{ item, remove }">
        <td
          :class="{
            'sticky-action': (actionSticked.value || []).indexOf(item.id) >= 0,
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

      <!-- Card view replaces the whole item-rendering region with EntityCardGrid
           (a real MRow/MCol grid, 3 cards per row) — MCol only computes its
           width when it is an actual Vue child of MRow (they talk via
           provide/inject), so this can't be done through the per-item #item
           slot FlotoCrudContainer offers for its own div-grid fallback.
           #list-items is the outer slot that wraps that whole region, so
           overriding it here leaves search/pagination/bulk-select (siblings
           of #list-items, not inside it) untouched. -->
      <!-- The swap renders every row in one blocking pass, so paint the target
           view's skeleton first; rows are already loaded, nothing refetches. -->
      <template v-if="switchingView" #list-items>
        <FlotoCardSkeleton v-if="viewMode === 'card'" />
        <FlotoTableSkeleton v-else />
      </template>
      <template
        v-else-if="isCardView"
        #list-items="{ items, toggleSelectItem, selectedItemIds, remove }"
      >
        <!-- The bulk-action bar sits flush above the grid; give the cards
             breathing room only while it is on screen. -->
        <EntityCardGrid
          :items="items"
          :class="{ 'mt-3': allowBulkAction && selectedItemIds.length }"
          #default="{ item }"
        >
          <EntityCardItem
            class="computer-card"
            :item="item"
            :columns="cardColumns"
            :display-id="showAgentId ? item.agentName : item.name"
            :title="item.hostName"
            :link="computerCardLink(item)"
            :status-color="agentStatusColor(item)"
            :selectable="selectable"
            :is-selected="selectedItemIds.indexOf(item.id) >= 0"
            @toggle-select="() => toggleSelectItem(item)"
          >
            <template #icon>
              <EntityIconBadge
                :icon="osIconName(item.osName)"
                icon-size="md"
                :status-color="agentStatusColor(item)"
              />
            </template>
            <template #field-pollerId="{ value }">
              {{ getPollerName(value) }}
            </template>
            <template #field-architecture="{ value }">
              <ArchitecturePicker
                :model-value="value"
                :as-input="false"
                disabled
                placeholder="---"
              />
            </template>
            <template #field-loggedOnUser="{ value }">
              <FlotoUserDrawer v-if="value" :user-id="value" /><span v-else>---</span>
            </template>
            <template #field-healthType="{ value }">
              <SystemHealthPicker
                :model-value="value"
                :as-input="false"
                disabled
                placeholder="---"
              />
            </template>
            <!-- Same neutral tag the list view's remoteOfficeId cell renders. -->
            <template #field-remoteOfficeId="{ value }">
              <!-- The tag is inline-flex, so the ellipsis has to live on an inner
                   span; on the tag itself the text is just cut at the column edge. -->
              <MTooltip v-if="getRemoteOfficeName(value)" :title="getRemoteOfficeName(value)">
                <template #trigger>
                  <MTag variant="neutral-lighter" :closable="false" class="max-w-full align-bottom">
                    <span class="min-w-0 text-ellipsis">{{ getRemoteOfficeName(value) }}</span>
                  </MTag>
                </template>
              </MTooltip>
              <span v-else>---</span>
            </template>
            <template v-if="hasActions" #status>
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
                  @confirm="() => remove(item)"
                />
              </slot>
            </template>
          </EntityCardItem>
        </EntityCardGrid>
      </template>

      <!-- Same illustrated empty state as every other detail tab, rather than
           the crud container's generic inline "No Data Found". -->
      <template #no-data>
        <slot name="no-data">
          <DetailEmptyState :icon="emptyIcon" :title="emptyTitleText" :subtitle="emptySubtitle" />
        </slot>
      </template>

      <template v-slot="slotData"><slot v-bind="slotData"></slot></template>
    </FlotoCrudContainer>
    <FlotoCardSkeleton v-else-if="isCardView" />
    <FlotoTableSkeleton v-else />
  </div>
</template>

<script setup>
import { ref, computed, useAttrs, onMounted } from 'vue'
import { useDeferredViewMode } from '@/composables/useDeferredViewMode'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { osIconName } from '@/components/os-icon.js'
import ImportFilter from '@components/import-filter/import-filter.vue'
import { useImportFilter } from '@components/import-filter/useImportFilter'
import { searchComputerApi } from '@modules/computer/computer-api'
import { getRemoteOfficesApi } from '@modules/patch-management/api/remote-office-api.js'
import {
  getAgentSettingApi,
  getDiscoverPollerConfigApi,
} from '@modules/asset-management/api/discovery-agents-api'
import {
  computerExcludeSearchParams,
  endpointAgentIdSearchParams,
} from '@components/search/sources'
import { getOperatorMaps } from '@data/form'
import { generateId } from '@utils/id'
import CloneDeep from 'lodash/cloneDeep'
import Uniq from 'lodash/uniq'
import Constants from '@constants'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import ArchitecturePicker from '@components/data-picker/architecture-picker.vue'
import SystemHealthPicker from '@components/data-picker/system-health-picker.vue'
import ViewModeToggle from '@/components/view-mode-toggle.vue'
import EntityCardItem from '@/components/entity-card-item.vue'
import EntityCardGrid from '@/components/entity-card-grid.vue'
import EntityIconBadge from '@/components/entity-icon-badge.vue'
import BulkActions from '@modules/computer/components/bulk-actions.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'

defineOptions({ name: 'FlotoComputerList' })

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
  excludeSearchParams: { type: Array, default: () => [] },
  hoverableActions: { type: Boolean, default: false },
  bulkDeleteFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  type: { type: String, default: undefined },
  allowBulkAction: { type: Boolean, default: false },
  mode: { type: String, default: undefined },
  allowManualPatchAction: { type: Boolean, default: false },
  disableRoute: { type: Boolean, default: false },
  itemLabel: {
    type: String,
    default: 'computer',
  },
  showAgentId: { type: Boolean, default: false },
  // Opt in to the card/list switch; `viewModeStorageKey` remembers the choice per list.
  cardView: { type: Boolean, default: false },
  viewModeStorageKey: { type: String, default: '' },
  // Passed straight through to fetchTicketFn rather than tracked here, so the
  // caller's own AutomationFilterPicker can sit outside this component's layout.
  remoteOfficeId: { type: [String, Number], default: undefined },
  emptyIcon: { type: String, default: 'computer' },
  emptyTitle: { type: String, default: undefined },
  emptySubtitle: { type: String, default: undefined },
  importFilterType: { type: String, default: undefined },
})

const emit = defineEmits(['selection-change', 'delete'])
const attrs = useAttrs()
const modulesStore = useModulesStore()
const { t, tc } = useI18n()

// Agent reachability, not system health — health already has its own column/field.
const agentStatusColor = (item) =>
  item.active ? 'var(--secondary-green)' : 'var(--secondary-yellow)'

const computerCardLink = (item) => {
  if (props.disableRoute) return ''
  return modulesStore.getModuleRoute('computer', 'view', {
    params: { id: item.id, configType: props.moduleName },
  })
}

const parentModuleName = Constants.AGENT
const computerExcludeSearchParamsLocal = computerExcludeSearchParams
// Guard the label so an empty/undefined itemLabel can't reach i18n.
const deleteItemLabel = computed(() => tc(props.itemLabel || 'computer'))
const emptyTitleText = computed(() => props.emptyTitle || t('no_endpoints_found'))
const showManualPatchControls = computed(
  () => props.allowManualPatchAction && props.mode === 'missing'
)
const optForMoreSecureCommunication = ref(false)
const loading = ref(true)
const actionSticked = ref([])
const currentSelectedSearch = ref(null)
const searchCriterias = ref({ quals: [] })
const { importFilter, applyImportFilter, trackFetch, withFilter } = useImportFilter(() => refresh())
const remoteOfficeList = ref([])
const pollerList = ref([])
const listRef = ref(null)
const viewMode = ref('card')
const { renderedMode, switchingView } = useDeferredViewMode(viewMode)

const isCardView = computed(() => props.cardView && renderedMode.value === 'card')

const tableColumns = computed(() => [
  // Agent-context lists label this column "Agent ID" and render `agentName`
  // (handled in the #name slot); endpoint lists keep "Endpoint ID" / `name`.
  { name: props.showAgentId ? t('agent_id') : t('endpoint_id'), key: 'name', width: '150px' },
  { name: `${tc('host_name')}`, key: 'hostName' },
  { name: `${tc('ip_address')}`, key: 'ipAddress', minWidth: '100px' },
  { name: `${tc('poller')}`, key: 'pollerId' },
  { name: `${tc('agent_credential_profile')}`, key: 'credentialProfileName' },
  { name: `${tc('os_name')}`, key: 'osName' },
  { name: `${tc('version')}`, key: 'agentVersion' },
  ...((props.hiddenColumns || []).indexOf('servicePack') < 0
    ? [{ name: tc('service_pack'), key: 'servicePack' }]
    : []),
  ...((props.hiddenColumns || []).indexOf('architecture') < 0
    ? [{ name: tc('architecture'), key: 'architecture' }]
    : []),
  ...((props.hiddenColumns || []).indexOf('loggedOnUser') < 0
    ? [{ name: tc('used_by'), key: 'loggedOnUser' }]
    : []),
  ...((props.hiddenColumns || []).indexOf('patchEnabled') < 0
    ? [{ name: `${t('patch_status')}`, key: 'patchEnabled' }]
    : []),
  ...((props.hiddenColumns || []).indexOf('healthType') < 0
    ? [{ name: tc('system_health'), key: 'healthType' }]
    : []),
  ...((props.hiddenColumns || []).indexOf('rebootRequired') < 0
    ? [{ name: tc('reboot_required'), key: 'rebootRequired', minWidth: '120px' }]
    : []),
  ...((props.hiddenColumns || []).indexOf('remoteOfficeId') < 0
    ? [{ name: tc('remote_office'), key: 'remoteOfficeId', width: '150px' }]
    : []),
  ...(props.hasActions ? [{ name: `${tc('action', 2)}`, key: 'actions', width: '120px' }] : []),
])

// Card view's field set in the reference prototype's two-column order; only
// the id/host (header) and patch-status columns stay table-only. hiddenColumns
// applies here as in the table, so e.g. package/registry contexts drop System
// Health in both views.
const cardColumns = computed(() =>
  [
    { name: tc('ip_address'), key: 'ipAddress' },
    { name: tc('poller'), key: 'pollerId' },
    { name: tc('os_name'), key: 'osName' },
    { name: tc('agent_credential_profile'), key: 'credentialProfileName' },
    { name: tc('version'), key: 'agentVersion' },
    { name: tc('service_pack'), key: 'servicePack' },
    { name: tc('architecture'), key: 'architecture' },
    { name: t('used_by'), key: 'loggedOnUser' },
    { name: tc('system_health'), key: 'healthType' },
    { name: tc('remote_office'), key: 'remoteOfficeId' },
  ].filter((column) => (props.hiddenColumns || []).indexOf(column.key) < 0)
)

const handleAdditionSearchParams = computed(() => [
  ...(props.showAgentId ? endpointAgentIdSearchParams() : []),
  ...modeSearchParams(),
])

function modeSearchParams() {
  if (['missing', 'installed', 'ignored'].indexOf(props.mode) >= 0) {
    return [
      {
        key: generateId(),
        name: tc('endpoint_id'),
        paramName: 'endPointName',
        inputType: 'multiStringValue',
        valueType: 'string',
        exclusive: true,
        operators: [...getOperatorMaps().listCaseInsensitive],
        allowedModules: [Constants.AGENT],
      },
      {
        key: generateId(),
        name: tc('tag', 2),
        paramName: 'agentTags',
        inputType: 'tags',
        valueType: 'string',
        exclusive: true,
        operators: [...getOperatorMaps().tag, ...getOperatorMaps().empty_not_empty],
        allowedModules: [Constants.AGENT],
      },
    ]
  }
  return []
}

const handleExcludeSearchParams = computed(() => {
  let excludedParams = []
  if (props.excludeSearchParams.length) {
    switch (props.moduleName) {
      case Constants.PACKAGES_REMOTE_DEPLOYMENT || Constants.REGISRTY_REMOTE_DEPLOYMENT:
        excludedParams = [
          ...props.excludeSearchParams,
          'healthType',
          'os_platform',
          'lastRefreshCallTime',
        ]
        break
      case Constants.ASSET_CONFIGURATION:
        excludedParams = [...props.excludeSearchParams, 'healthType']
        break
      default:
        excludedParams = props.excludeSearchParams
    }
  } else {
    if (['missing', 'installed', 'ignored'].indexOf(props.mode) >= 0) {
      excludedParams = [...computerExcludeSearchParamsLocal, 'name', 'tags']
    } else {
      excludedParams = computerExcludeSearchParamsLocal
    }
  }
  // Agent lists show `agentName` as the ID, so the default `name` ID filter never matches it.
  return props.showAgentId ? [...excludedParams, 'name'] : excludedParams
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

function handleDelete(ids) {
  emit('delete', ids)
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
  const filters = {}
  if (props.excludedIds) {
    filters.excludedIds = props.excludedIds
  }
  if (props.ids) {
    filters.ids = props.ids
  }
  if (props.includePlatformQual) {
    if (props.moduleName !== Constants.PACKAGES_COMPUTERS) filters.platform = 'windows'
  }
  if (props.platform) {
    filters.autoDeploymentPlatform = props.platform
  }
  if (props.remoteOfficeId) {
    filters.remoteOfficeId = props.remoteOfficeId
  }

  if (props.fetchFn) {
    return props.fetchFn(filters, criterias, limit, offset).then((data) => {
      const ids = data.items.map((i) => i.remoteOfficeId)
      if (ids.length) {
        getRemoteOffice(ids)
      }
      const pollerIds = data.items.map((i) => i.pollerId)
      if (pollerIds.length) {
        getPollers(pollerIds)
      }
      return data
    })
  } else {
    return searchComputerApi(filters, criterias, limit, offset).then((data) => {
      const ids = data.items.map((i) => i.remoteOfficeId)
      if (ids.length) {
        getRemoteOffice(ids)
      }
      const pollerIds = data.items.map((i) => i.pollerId)
      if (pollerIds.length) {
        getPollers(pollerIds)
      }
      return data
    })
  }
}

function refresh() {
  listRef.value && listRef.value.refresh && listRef.value.refresh()
}
function stickActionFor(item) {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}
function unStickActionFor(item) {
  actionSticked.value = (actionSticked.value || []).filter((id) => id !== item.id)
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
