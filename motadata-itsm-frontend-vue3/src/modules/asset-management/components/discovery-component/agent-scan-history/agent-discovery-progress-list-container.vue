<template>
  <FlotoCrudContainer as-table :fetch-fn="getDiscoveryProgress" :columns="tableColumns">
    <template v-slot:add-controls> </template>
    <template v-slot:form> </template>

    <template v-slot:networkName="{ item }">
      <td class="text-ellipsis">
        {{ item.networkName || '---' }}
      </td>
    </template>
    <template v-slot:action="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.action) || '---' }}
      </td>
    </template>
    <template v-slot:networkScanSubmittedBy="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.networkScanSubmittedBy" disabled />
      </td>
    </template>
    <template v-slot:networkScanStartDate="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.networkScanStartDate, undefined, true) }}
      </td>
    </template>
    <template v-slot:networkScanEndDate="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.networkScanEndDate, undefined, true) }}
      </td>
    </template>
    <template v-slot:status="{ item }">
      <td class="text-ellipsis">
        {{ item.status }}
      </td>
    </template>
    <template v-slot:totalCount="{ item }">
      <td class="text-ellipsis">
        {{ item.totalCount || 0 }}
      </td>
    </template>
    <template v-slot:successCount="{ item }">
      <td class="text-ellipsis">
        {{ item.successCount || 0 }}
      </td>
    </template>
    <template v-slot:failedCount="{ item }">
      <td class="text-ellipsis">
        {{ item.failedCount || 0 }}
      </td>
    </template>
    <template v-slot:credentialProfileName="{ item }">
      <td class="text-ellipsis">
        <div class="flex">
          {{ item.credentialProfileName || '---' }}
        </div>
      </td>
    </template>
    <template v-slot:actions="{ item }">
      <td>
        <div class="flex justify-left items-center">
          <FlotoDrawer
            :open="currentSelectedItemId === item.id"
            class="flex"
            width="75%"
            @hide="currentSelectedItemId = null"
          >
            <template v-slot:title>
              {{ t('history_of_name', { name: item.networkName }) }}
            </template>
            <template v-slot:trigger>
              <MButton
                variant="default"
                size="small"
                class="mr-2"
                @click="currentSelectedItemId = item.id"
              >
                {{ t('view_history') }}
              </MButton>
            </template>
            <AgentProgressHistory :item="item" />
            <template v-slot:actions="{ hide }">
              <MButton v-if="item.report.refFileName" variant="primary" class="mr-2">
                <FlotoDownloadLink
                  :file-name="item.report.realName"
                  :url="`/download/file/${item.report.refFileName}`"
                >
                  <MIcon name="download" class="mr-2"></MIcon>
                  {{ t('download_history') }}
                </FlotoDownloadLink>
              </MButton>
              <MButton variant="default" @click="hide">
                {{ t('done') }}
              </MButton>
            </template>
          </FlotoDrawer>
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { getAgentDiscoveryProgressApi } from '@/modules/asset-management/api/agent-discovery-progress-api.js'
import { getAgentSettingApi } from '@/modules/asset-management/api/discovery-agents-api.js'
import datetime from '@/filters/datetime.js'
import AgentProgressHistory from './agent-progress-history.vue'

defineOptions({ name: 'AgentDiscoveryProgressListContainer' })

const { t, tc } = useI18n()
const { user } = useAuthComputed()

const props = defineProps({
  status: { type: String, required: true },
  parentId: { type: Number, default: undefined },
})

const currentSelectedItemId = ref(null)
const optForMoreSecureCommunication = ref(false)

const tableColumns = computed(() => [
  {
    name: t('scan_name'),
    key: 'networkName',
  },
  {
    name: `${tc('agent_credential_profile')}`,
    key: 'credentialProfileName',
  },
  {
    name: `${tc('action')}`,
    key: 'action',
  },
  {
    name: t('start_date'),
    key: 'networkScanStartDate',
  },
  {
    name: t('end_date'),
    key: 'networkScanEndDate',
  },
  {
    name: t('submitted_by'),
    key: 'networkScanSubmittedBy',
  },
  {
    name: `${tc('status')}`,
    key: 'status',
  },
  {
    name: t('total_count'),
    key: 'totalCount',
  },
  {
    name: t('success_count'),
    key: 'successCount',
  },
  {
    name: t('failed_count'),
    key: 'failedCount',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '150px',
  },
])

function getAgentServerCommunicaionPrefereces() {
  return getAgentSettingApi().then((response) => {
    optForMoreSecureCommunication.value = response.optForMoreSecureCommunication
  })
}

function getDiscoveryProgress(limit, offset) {
  let statuses = []
  if (props.status === 'running') {
    statuses = ['running']
  }
  if (props.status === 'completed') {
    statuses = ['scheduled', 'completed', 'stopped', 'failed']
  }
  return getAgentDiscoveryProgressApi(
    { statuses, pollerId: props.parentId > 0 ? [props.parentId] : [0] },
    limit,
    offset
  )
}

onMounted(() => {
  getAgentServerCommunicaionPrefereces()
})
</script>
