<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    prepend-new-item
    :fetch-fn="getAgentNomination"
    :update-fn="updateAgentNomination"
    :columns="tableColumns"
  >
    <template v-slot:form-header>{{ tc('edit_agent_nomination') }}</template>
    <template v-slot:form-items="{ item: agentData }">
      <AgentNominationForm :form-data="agentData" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, processing }">
      <MButton id="update-btn" :loading="processing" @click="submit">{{ t('update') }}</MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">{{ t('cancel') }}</MButton>
    </template>
    <template v-slot:endpointId="{ item }">
      <td class="text-ellipsis">
        {{ (endpointIdOptions.find((a) => a.key === item.endpointId) || {}).text || '---' }}
      </td>
    </template>
    <template v-slot:hostName="{ item }"
      ><td class="text-ellipsis">{{ item.hostName || '---' }}</td></template
    >
    <template v-slot:nominationCategory="{ item }"
      ><td class="text-ellipsis">{{ tc(item.nominationCategory) }}</td></template
    >
    <template v-slot:lastSyncTime="{ item }"
      ><td class="text-ellipsis">
        {{ !item.lastSyncTime ? '---' : datetime(item.lastSyncTime) }}
      </td></template
    >
    <template v-slot:repoSyncStatus="{ item }"
      ><td class="text-ellipsis">
        {{ item.repoSyncStatus ? tc(item.repoSyncStatus) : '---' }}
      </td></template
    >
    <template v-slot:actions="{ edit }">
      <td class="text-ellipsis">
        <MTooltip>
          <template v-slot:trigger
            ><MButton variant="transparent" class="small-icon-button" @click="edit"
              ><MIcon name="pencil" /></MButton
          ></template>
          {{ t('edit') }}
        </MTooltip>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import {
  getAgentNominationApi,
  updateAgentNominationApi,
  getAgentsApi,
} from '../api/agent-nomination-api'
import AgentNominationForm from '../components/agent-nomination-form.vue'

defineOptions({ name: 'AgentNominationList' })

const { t, tc } = useI18n()
const endpointIdOptions = ref([])
const tableColumns = [
  { name: tc('endpoint_id'), key: 'endpointId' },
  { name: tc('host_name'), key: 'hostName' },
  { name: tc('nomination_category'), key: 'nominationCategory' },
  { name: tc('last_sync_time'), key: 'lastSyncTime' },
  { name: tc('repo_sync_status'), key: 'repoSyncStatus' },
  { name: tc('action', 2), key: 'actions', width: '80px' },
]

function getAgentNomination(limit, offset) {
  return getAgentNominationApi(limit, offset)
}
function updateAgentNomination(data) {
  if (data.endpointId === undefined) {
    data.endpointId = 0
  }
  return updateAgentNominationApi(data)
}

// created
getAgentsApi().then((data) => {
  endpointIdOptions.value = data
})
</script>
