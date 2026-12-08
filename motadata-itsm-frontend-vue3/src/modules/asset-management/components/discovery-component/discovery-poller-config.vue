<template>
  <FlotoCrudContainer
    as-table
    :selectable="selectable"
    prepend-new-item
    :fetch-fn="getDiscoverPollerConfig"
    :delete-fn="deleteDiscoveryPollerConfig"
    :columns="tableColumns"
    v-bind="$attrs"
    @selection-change="emit('selection-change', $event)"
  >
    <template v-slot:add-controls="{ refreshList, sortedColumn }">
      <MRow :gutter="0" class="mb-2 items-center">
        <MCol :size="6">
          <div v-if="searchable" class="flex-1">
            <FlotoSearchBar
              ref="searchBar"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="false"
              :module-name="Constants.POLLER"
              :exclude-search-params="excludedSearchParams"
              :addition-search-params="[]"
              @change="applyCriteria($event, refreshList)"
            />
          </div>
        </MCol>
        <MCol :size="3">
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                id="refresh-btn"
                class="mx-1"
                variant="neutral-lighter"
                shape="circle"
                :shadow="false"
                :aria-label="t('refresh')"
                @click="refreshList"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
        </MCol>
        <div class="flex ml-auto items-center">
          <ExportButton
            :button-text="t('download')"
            :header="t('download')"
            class="mx-1"
            :file-name="t('discovery_poller', 2)"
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
                    id="poller-download-btn"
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
          <PollerBuild />
          <DiscoveryPollerConfigSettingsDrawer class="flex justify-end" />
        </div>
      </MRow>
    </template>
    <template v-slot:before-list>
      <MRow v-if="bulkUpdateErrors?.length" :gutter="0" class="!mb-4">
        <MCol :size="12">
          <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
            <span class="ml-3 text-secondary-red">
              {{
                t('bulk_update_error', { resource: tc(Constants.POLLER, bulkUpdateErrors.length) })
              }}
            </span>
            <BulkUpdateErrorDrawer :module-name="Constants.POLLER" :errors="bulkUpdateErrors">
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
    <template v-if="allowBulkAction" v-slot:bulk-actions="slotData">
      <BulkActions
        v-bind="slotData"
        :bulk-delete-fn="bulkDeleteFn"
        :type="Constants.POLLER"
        @bulk-update-error="handleBulkUpdateErrors"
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
    <template v-slot:hostName="{ item }">
      <td class="text-ellipsis">
        {{ item.hostName || '---' }}
      </td>
    </template>
    <template v-slot:credentialProfileName="{ item }">
      <td class="text-ellipsis">
        <div class="flex">
          {{ item.credentialProfileName || '---' }}
        </div>
      </td>
    </template>
    <template v-slot:ipAddress="{ item }">
      <td class="text-ellipsis">
        {{ item.ipAddress || '---' }}
      </td>
    </template>
    <template v-slot:nmapStatus="{ item }">
      <td class="text-ellipsis">
        {{ item.nmapEnabled ? tc('enabled') : tc('disabled') }}
        {{ item.nmapVersion ? `(${item.nmapVersion})` : '' }}
      </td>
    </template>
    <template v-slot:osName="{ item }">
      <td class="text-ellipsis">
        {{ item.osName || '---' }}
      </td>
    </template>
    <template v-slot:pollerVersion="{ item }">
      <td class="text-ellipsis">
        {{ item.pollerVersion || '---' }}
      </td>
    </template>
    <template v-slot:lastRefreshCallTime="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.lastRefreshCallTime) }}
      </td>
    </template>
    <template v-slot:actions="{ item, remove }">
      <td
        :class="{
          'sticky-action': actionSticked.indexOf(item.id) >= 0,
        }"
      >
        <slot
          name="action"
          :item="item"
          :stick-action="() => stickActionFor(item)"
          :unstick-action="() => unStickActionFor(item)"
        >
          <span class="flex items-center">
            <AgentLogTaskDrawer :resource="item" type="poller" />
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="
                t('confirm_delete_item', {
                  item: `${tc('poller')}`,
                })
              "
              @confirm="remove"
            />
          </span>
        </slot>
      </td>
    </template>
    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import Uniq from 'lodash/uniq'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { generateId } from '@/utils/id'
import { transformSearchCriteriaForServer } from '@/data/search'
import datetime from '@/filters/datetime.js'
import BulkUpdateErrorDrawer from './bulk-update-error-drawer.vue'
import { discoveryPollerConfigExcludeSearchParams } from '@/components/search/sources'
import {
  getDiscoverPollerConfigApi,
  deleteDiscoveryPollerConfigApi,
} from '../../api/discovery-agents-api'
import BulkActions from './bulk-actions.vue'
import DiscoveryPollerConfigSettingsDrawer from './discovery-poller-config-settings-drawer.vue'
import PollerBuild from './poller-build.vue'
import AgentLogTaskDrawer from './discovery-agent/agent-log-task-drawer.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { downloadApi } from '@/modules/reports/reports-api'
import { buildGridDownloadPayload } from '../../helpers/grid-download'

defineOptions({ name: 'DiscoveryPollerConfigList' })

const { t, tc } = useI18n()
const { attachmentPassword } = usePreferenceComputed()

const props = defineProps({
  hideSettingBtn: { type: Boolean, default: false },
  fetchFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  searchable: { type: Boolean, default: false },
  isOptedAgentServerSecureCommunication: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  allowBulkAction: { type: Boolean, default: false },
  hiddenColumns: {
    type: Array,
    default() {
      return ['lastUsedTime', 'usageDuration']
    },
  },
  excludeItemsById: {
    type: Array,
    default() {
      return []
    },
  },
  bulkDeleteFn: { type: Function, default: undefined },
  type: { type: String, default: undefined },
})

const emit = defineEmits(['selection-change'])

const actionSticked = ref([])
const bulkUpdateErrors = ref(null)
const searchCriterias = ref({
  quals: [],
})
const searchBar = ref(null)

const tableColumns = computed(() => {
  return [
    { name: `${tc('id')}`, key: 'name', sortable: true },
    { name: `${tc('host_name')}`, key: 'hostName' },
    { name: `${tc('ip_address')}`, key: 'ipAddress' },
    { name: `${tc('os')}`, key: 'osName' },
    {
      name: t('poller_version'),
      key: 'pollerVersion',
      sortable: true,
    },
    {
      name: `${tc('nmap_status')}`,
      key: 'nmapStatus',
    },
    {
      name: `${tc('last_sync_date')}`,
      key: 'lastRefreshCallTime',
      sortable: true,
    },
    {
      name: `${tc('agent_credential_profile')}`,
      key: 'credentialProfileName',
    },
    {
      name: `${tc('action', 2)}`,
      key: 'actions',
      width: '120px',
    },
  ]
})

const excludedSearchParams = computed(() => {
  const searchParams = [...discoveryPollerConfigExcludeSearchParams]
  return searchParams
})

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

const getDiscoverPollerConfig = (limit, offset, sortedColumn) => {
  const criterias = CloneDeep(searchCriterias.value)
  if (props.excludeItemsById.length) {
    const q = transformSearchCriteriaForServer(Constants.POLLER, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludeItemsById,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }
  if (props.fetchFn) {
    return props.fetchFn({}, criterias, limit, offset, sortedColumn)
  }
  return getDiscoverPollerConfigApi({}, criterias, limit, offset, sortedColumn)
}

const handleDownload = (data, sortedColumn) => {
  // Fixed, spec-defined visible columns (AGNT_005 §3).
  const columns = [
    'name',
    'hostName',
    'ipAddress',
    'osName',
    'pollerVersion',
    'nmapStatus',
    'lastRefreshCallTime',
    'credentialProfileName',
  ]
  const payload = buildGridDownloadPayload({
    model: Constants.POLLER,
    data,
    columns,
    quals: (searchCriterias.value || {}).quals || [],
    exportDisplayName: 'DiscoveryPollers',
    preferencePassword: attachmentPassword.value,
    propKeyPrefix: 'poller.',
  })
  return downloadApi(Constants.POLLER, payload, sortedColumn)
}

const deleteDiscoveryPollerConfig = ({ id }) => {
  const arr = []
  arr.push(id)
  if (props.deleteFn) {
    return props.deleteFn(arr)
  }
  return deleteDiscoveryPollerConfigApi(arr)
}

const stickActionFor = (item) => {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}
</script>
