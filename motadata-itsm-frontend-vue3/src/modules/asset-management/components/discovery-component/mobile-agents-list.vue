<template>
  <FlotoCrudContainer
    as-table
    :selectable="selectable"
    prepend-new-item
    :fetch-fn="getMobileAgents"
    :delete-fn="deleteMobileAgents"
    :columns="tableColumns"
    v-bind="$attrs"
    @selection-change="emit('selection-change', $event)"
  >
    <template v-slot:add-controls="{ refreshList, sortedColumn }">
      <MRow :gutter="0" class="mb-2">
        <MCol :size="hideSettingBtn ? 12 : 6">
          <div v-if="searchable" class="flex-1">
            <FlotoSearchBar
              ref="searchBar"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="false"
              :module-name="Constants.AGENT"
              :exclude-search-params="mobileAgentExcludeSearchParams"
              :addition-search-params="[
                {
                  key: generateId(),
                  name: tc('platform'),
                  paramName: 'os_platform',
                  inputType: 'dropdown',
                  paramType: 'variable',
                  valueType: 'enum',
                  exclusive: true,
                  operators: [...operatorMaps.list],
                  options: dropdownTypeMap.mobile_platform().options,
                  allowedModules: [Constants.AGENT],
                },
              ]"
              @change="applyCriteria($event, refreshList)"
            />
          </div>
        </MCol>
        <MCol :size="6" class="!flex items-center justify-end">
          <ExportButton
            :button-text="t('download')"
            :header="t('download')"
            class="mx-1"
            :file-name="t('mobile_agent', 2)"
            :options="[
              { text: t('excel'), value: 'excel' },
              { text: t('csv'), value: 'csv' },
            ]"
            :default-data="{ exportFormat: 'excel' }"
            :download-fn="(data) => handleDownload(data, sortedColumn)"
          >
            <template v-slot:trigger>
              <MTooltip>
                <template v-slot:trigger>
                  <MButton
                    id="mobile-agent-download-btn"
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
          <MobileAgentSettingsDrawer />
        </MCol>
      </MRow>
    </template>
    <template v-if="allowBulkAction" v-slot:bulk-actions="slotData">
      <BulkActions
        :filter="filterType"
        v-bind="slotData"
        :bulk-delete-fn="bulkDeleteMobileAgents"
        type="mobile_agents"
      />
    </template>
    <template v-slot:name="{ item }">
      <td class="resource-link">
        <FlotoDot
          :bg="item.active ? '#6bda7b' : '#ffe000'"
          class="cursor-pointer mr-2"
          :size="12"
        />
        {{ item.name }}
      </td>
    </template>
    <template v-slot:lastRefreshCallTime="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.lastRefreshCallTime) }}
      </td>
    </template>
    <template v-slot:usageDuration="{ item }">
      <td class="text-ellipsis">
        {{ durationFilter(item.usageDuration) }}
      </td>
    </template>
    <template v-slot:lastUsedTime="{ item }">
      <td class="text-ellipsis">
        <template v-if="item.lastUsedTime">
          {{ datetime(item.lastUsedTime) }} ({{ timeagoFilter(item.lastUsedTime) }})
        </template>
        <template v-else>---</template>
      </td>
    </template>
    <template v-slot:actions="{ item, remove, toggleSelectAll }">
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
          :stick-action="() => stickActionFor(item)"
          :unstick-action="() => unStickActionFor(item)"
        >
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :message="
              t('confirm_delete_item', {
                item: props.type ? t(props.type) : t('discovery_agent'),
              })
            "
            @confirm="remove"
          />
        </slot>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import datetime from '@/filters/datetime.js'
import durationFilter from '@/filters/duration.js'
import timeagoFilter from '@/filters/timeago.js'
import { generateId } from '@/utils/id'
import { dropdownTypeMap } from '@/data/qualification'
import { getOperatorMaps } from '@/data/form'
import { mobileAgentExcludeSearchParams } from '@/components/search/sources'
import CloneDeep from 'lodash/cloneDeep'
import Uniq from 'lodash/uniq'
import { transformSearchCriteriaForServer } from '@/data/search'
import { getMobileAgentsApi, deleteDiscoveryAgentsApi } from '../../api/discovery-agents-api'
import BulkActions from './bulk-actions.vue'
import MobileAgentSettingsDrawer from './mobile-agent-settings-drawer.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { downloadApi } from '@/modules/reports/reports-api'
import { buildGridDownloadPayload } from '../../helpers/grid-download'

defineOptions({ name: 'MobileAgentsList' })

const { t, tc } = useI18n()
const operatorMaps = getOperatorMaps()
const { attachmentPassword } = usePreferenceComputed()

const props = defineProps({
  hideSettingBtn: { type: Boolean, default: false },
  fetchFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  allowBulkAction: { type: Boolean, default: false },
  hiddenColumns: {
    type: Array,
    default: () => ['lastUsedTime', 'usageDuration'],
  },
  hoverableActions: { type: Boolean, default: false },
  excludeItemsById: {
    type: Array,
    default: () => [],
  },
  type: { type: String, default: undefined },
})

const emit = defineEmits(['selection-change'])

const searchBar = ref(null)
const filterType = ref('undefined')
const searchCriterias = ref({
  quals: [],
})
const actionSticked = ref([])

const tableColumns = computed(() => [
  { name: `${tc('id')}`, key: 'name', sortable: true },
  { name: `${tc('ip_address')}`, key: 'ipAddress' },
  { name: `${tc('os')}`, key: 'osName' },
  {
    name: `${tc('version')}`,
    key: 'agentVersion',
    sortable: true,
  },
  ...(props.hiddenColumns.indexOf('lastRefreshCallTime') < 0
    ? [{ name: tc('last_sync_date'), key: 'lastRefreshCallTime', sortable: true }]
    : []),
  ...(props.hiddenColumns.indexOf('usageDuration') < 0
    ? [{ name: tc('usage_duration'), key: 'usageDuration' }]
    : []),
  ...(props.hiddenColumns.indexOf('lastUsedTime') < 0
    ? [{ name: tc('last_used'), key: 'lastUsedTime' }]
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

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

const getMobileAgents = (limit, offset, sortedColumn) => {
  const criterias = CloneDeep(searchCriterias.value)
  if (props.excludeItemsById.length) {
    const q = transformSearchCriteriaForServer(Constants.AGENT, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludeItemsById,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }
  if (props.fetchFn) {
    return props.fetchFn(criterias, limit, offset, sortedColumn)
  }
  return getMobileAgentsApi(criterias, limit, offset, sortedColumn)
}

const handleDownload = (data, sortedColumn) => {
  // Fixed, spec-defined visible columns (AGNT_004 §3).
  const columns = ['name', 'ipAddress', 'osName', 'agentVersion', 'lastRefreshCallTime']
  const payload = buildGridDownloadPayload({
    model: Constants.AGENT,
    data,
    columns,
    quals: (searchCriterias.value || {}).quals || [],
    exportDisplayName: 'MobileAgents',
    preferencePassword: attachmentPassword.value,
    propKeyPrefix: 'agent.',
    reportDetailRest: {
      type: 'AgentReportDetailRest',
      agentType: 'agent',
      definedPropertyType: 'mobile_agent',
    },
  })
  return downloadApi(Constants.AGENT, payload, sortedColumn)
}

const deleteMobileAgents = ({ id }) => {
  const arr = []
  arr.push(id)
  if (props.deleteFn) {
    return props.deleteFn(arr)
  }
  return deleteDiscoveryAgentsApi(arr, true)
}

const bulkDeleteMobileAgents = (selectedItemIds) => {
  return deleteDiscoveryAgentsApi(selectedItemIds, true)
}

const stickActionFor = (item) => {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}
</script>
