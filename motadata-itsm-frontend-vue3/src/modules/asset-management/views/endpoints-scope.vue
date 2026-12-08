<template>
  <FlotoFixedView>
    <div class="flex flex-1 flex-col min-h-0">
      <FlotoContentLoader :loading="loading">
        <FlotoCrudContainer
          ref="listRef"
          as-table
          scrollable
          selectable
          :fetch-fn="fetchFn"
          :delete-fn="deleteFn"
          :columns="tableColumns"
          :show-no-data="true"
          :use-padding="false"
          :module-name="'endpoints-scope'"
          :resource-name="tc('end_points_scope')"
        >
          <template #add-controls="{ refreshList }">
            <MRow :gutter="0">
              <MCol :size="12">
                <MRow>
                  <MCol :size="6"></MCol>
                  <MCol :size="6">
                    <div class="flex justify-end !mt-1 text-right">
                      <h5 class="!mt-1 mr-1">{{ tc('total_end_points') }} :</h5>
                      <h5 class="mr-2 !mt-1">
                        {{ license?.usedEndpointScope || 0 }}/{{
                          license?.assignedEndpointScopeCount || license?.endpointScopeCount || 0
                        }}
                      </h5>

                      <MTooltip>
                        <template #trigger>
                          <MButton
                            variant="neutral-lighter"
                            shape="circle"
                            :shadow="false"
                            class="!mr-2"
                            :aria-label="t('refresh')"
                            @click="refreshList"
                          >
                            <MIcon name="sync" size="md" />
                          </MButton>
                        </template>
                        {{ t('refresh') }}
                      </MTooltip>
                      <AddComputerDrawer
                        :hidden-columns="['loggedOnUser', 'patchEnabled', 'healthType']"
                        show-agent-id
                        show-last-sync-date
                        show-endpoint-group
                        has-update
                        allow-bulk-action
                        :exclude-search-params="endpointcomputerExcludeSearchParams"
                        :module-name="Constants.AGENT"
                        @computers-added="refreshList"
                        @bulk-update-error="handleBulkUpdateErrors"
                        @bulk-delete-success="handleBulkDeleteSuccess"
                      />
                    </div>
                  </MCol>
                </MRow>
              </MCol>
            </MRow>
            <MRow v-if="bulkUpdateErrors?.length" :gutter="0" class="!mb-4">
              <MCol :size="12">
                <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
                  <span class="ml-3 text-secondary-red">
                    {{
                      t('bulk_update_error', {
                        resource: tc('end_points_scope', bulkUpdateErrors.length),
                      })
                    }}
                  </span>
                  <BulkUpdateErrorDrawer :errors="bulkUpdateErrors" :module-name="Constants.AGENT">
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
            <MRow :gutter="0" class="items-center">
              <MCol :size="12" class="flex items-center !mb-4">
                <div class="flex-1">
                  <FlotoSearchBar
                    ref="searchBarRef"
                    :allow-keywords="false"
                    :allow-save-search="false"
                    :persist-criteria="true"
                    :module-name="Constants.AGENT"
                    :exclude-search-params="[...excludedSearchParams, 'tags']"
                    :addition-search-params="agentIdSearchParams"
                    @change="applyCriteria($event, refreshList)"
                  />
                </div>
              </MCol>
            </MRow>
          </template>
          <template #bulk-actions="slotData">
            <BulkActions
              v-bind="slotData"
              @bulk-delete-success="handleBulkDeleteSuccess"
              @bulk-action-error="handleBulkUpdateErrors"
            />
          </template>
          <template #form>
            <span />
          </template>
          <template #name="{ item }">
            <td class="resource-link">
              <ResourceListTitle
                :name="item.name"
                external-link
                internal-link
                :link="
                  modulesStore.getModuleRoute('asset-management', 'endpoint-scope-view', {
                    params: { id: item.id },
                  })
                "
              >
                <template #before-title>
                  <FlotoDot
                    :bg="item.active ? '#6bda7b' : '#ffe000'"
                    class="cursor-pointer mr-2"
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
          <template #credentialProfileName="{ item }">
            <td class="text-ellipsis">
              <div class="flex">
                {{ item.credentialProfileName || '---' }}
              </div>
            </td>
          </template>
          <template #architecture="{ item }">
            <td class="text-ellipsis">
              <ArchitecturePicker
                :model-value="item.architecture"
                :as-input="false"
                disabled
                :placeholder="'---'"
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
            <td>
              <FlotoDeleteBtn
                only-icon
                size="lg"
                :message="t('confirm_remove_item', { item: tc('endpoint') })"
                :show-tooltip="false"
                @confirm="remove"
              >
                <MTooltip>
                  <template #trigger>
                    <MButton variant="default" class="button-neutral-lighter rounded p-0">
                      <MIcon size="lg" name="trash-alt" class="text-secondary-red p-1" />
                    </MButton>
                  </template>
                  {{ t('remove') }}
                </MTooltip>
              </FlotoDeleteBtn>
            </td>
          </template>
          <template #default="slotData">
            <slot v-bind="slotData"></slot>
          </template>
        </FlotoCrudContainer>
      </FlotoContentLoader>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { useComputerGroupNames } from '@/composables/useComputerGroupNames'
import { useModulesStore } from '@/state/modulesStore'
import { useLicenseComputed, useLicenseMethods } from '@/state/license/helpers'
import { usePageComputed } from '@/state/page/helpers'
import {
  getDiscoveryAgentsApi,
  getDiscoverPollerConfigApi,
  getAgentSettingApi,
} from '@/modules/asset-management/api/discovery-agents-api'
import { deleteComputerApi } from '@/modules/patch-management/patch-management-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { transformSearchCriteriasForServer } from '@/data/search'
import datetime from '@/filters/datetime.js'
import AddComputerDrawer from '@/components/item-creation-forms/add-computer-drawer.vue'
import ArchitecturePicker from '@/components/data-picker/architecture-picker.vue'
import {
  endpointcomputerExcludeSearchParams,
  endpointAgentIdSearchParams,
  endpointGroupSearchParams,
} from '@/components/search/sources'
import { getRemoteOfficesApi } from '@/modules/patch-management/api/remote-office-api.js'
import BulkActions from '../components/endpoint-scope/bulk-actions.vue'
import BulkUpdateErrorDrawer from '@/modules/remote-deployment/components/bulk-update-error-drawer.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import SelectedItemPills from '@/components/tree-picker/selected-item-pills.vue'

defineOptions({ name: 'EndpointsScopeList' })

const { t, tc } = useI18n()
const modulesStore = useModulesStore()
const { license } = useLicenseComputed()
const { fetchLicense } = useLicenseMethods()
const pageComputed = usePageComputed()

const listRef = ref(null)
const searchBarRef = ref(null)

const loading = ref(true)
const remoteOfficeList = ref([])
const pollerList = ref([])
const { loadComputerGroupNames, getComputerGroupNames } = useComputerGroupNames()
const bulkUpdateErrors = ref(null)

// The page store persists raw UI criteria; the server only accepts qualification
// rests, so transform before they reach the payload.
const searchCriterias = computed(() =>
  transformSearchCriteriasForServer(
    Constants.AGENT,
    pageComputed[`${Constants.AGENT}SearchCriterias`]?.() || []
  )
)

const agentIdSearchParams = reactive([
  ...endpointAgentIdSearchParams(),
  ...endpointGroupSearchParams(),
])

const excludedSearchParams = computed(() => {
  return [...endpointcomputerExcludeSearchParams]
})

const tableColumns = computed(() => {
  return [
    {
      name: `${tc('endpoint_id')}`,
      key: 'name',
      minWidth: '100px',
    },
    { name: t('agent_id'), key: 'agentName', width: '150px' },
    { name: `${tc('host_name')}`, key: 'hostName' },
    { name: `${tc('ip_address')}`, key: 'ipAddress' },
    { name: `${tc('poller')}`, key: 'pollerId' },
    { name: `${tc('os_name')}`, key: 'osName' },
    {
      name: t('agent_version'),
      key: 'agentVersion',
    },
    { name: t('last_sync_date'), key: 'lastRefreshCallTime', minWidth: '180px' },
    { name: tc('endpoint_group'), key: 'endpointGroup', minWidth: '150px' },
    {
      name: `${tc('agent_credential_profile')}`,
      key: 'credentialProfileName',
    },
    { name: `${tc('service_pack')}`, key: 'servicePack' },
    { name: `${tc('architecture')}`, key: 'architecture' },
    { name: `${tc('reboot_required')}`, key: 'rebootRequired', minWidth: '120px' },
    {
      name: `${tc('remote_office')}`,
      key: 'remoteOfficeId',
      width: '150px',
    },
    {
      name: `${tc('action')}`,
      key: 'actions',
      width: '120px',
      align: 'left',
    },
  ]
})

getAgentServerCommunicaionPrefereces()

function applyCriteria(searchCriteria, refreshList) {
  refreshList()
}

function getAgentServerCommunicaionPrefereces() {
  return getAgentSettingApi().then(() => {
    loading.value = false
  })
}

function fetchFn(limit, offset) {
  const criterias = CloneDeep(searchCriterias.value)
  const q = buildRelationalQualificationStructure('endPointEnabled', 'equal', true, 'boolean', 'db')
  criterias.quals.push(q)

  // License is cached app-wide since boot; re-read it with every list load so the
  // used-count reflects endpoints added/removed by other users. Must not block the list.
  fetchLicense().catch(() => {})

  return getDiscoveryAgentsApi(criterias, {}, limit, offset).then(handleListResponse)
}

function handleListResponse(data) {
  const remoteOfficeIds = data.items.map((i) => i.remoteOfficeId)
  if (remoteOfficeIds.length) {
    getRemoteOffice(remoteOfficeIds)
  }
  const pollerIds = data.items.map((i) => i.pollerId)
  if (pollerIds.length) {
    getPollers(pollerIds)
  }
  loadComputerGroupNames(data.items)
  return data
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

function deleteFn({ id }) {
  const ids = [id]
  return deleteComputerApi(ids).then(() => {
    refresh()
  })
}

function refresh() {
  listRef.value?.refresh()
}

function handleBulkUpdateErrors(errors) {
  bulkUpdateErrors.value = errors
}

function handleBulkDeleteSuccess() {
  fetchLicense()
}
</script>
