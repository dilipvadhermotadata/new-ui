<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    prepend-new-item
    :columns="tableColumns"
    :fetch-fn="getAgentTaskHistory"
  >
    <template v-slot:add-controls="{ refreshList, create }">
      <MRow :gutter="0">
        <MCol :size="12">
          <FlotoSearchBar
            ref="searchBarRef"
            :module-name="Constants.AGENT_TASK_HISTORY"
            :allow-save-search="false"
            :persist-criteria="false"
            :allow-keywords="false"
            prevent-supported-api
            @change="applyCriteria($event, refreshList)"
          />
        </MCol>
      </MRow>
    </template>
    <template v-slot:name="{ item }">
      <td class="text-ellipsis">
        <ResourceListTitle v-if="item.name" :name="item.name" />
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:executionStatus="{ item }">
      <td class="text-ellipsis">
        <ExecutionStatusCell :status="item.executionStatus" />
      </td>
    </template>
    <template v-slot:agentActionType="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.agentActionType" :title="tc(item.agentActionType)">{{
          tc(item.agentActionType)
        }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:lastStateChangeTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.lastStateChangeTime">{{ datetime(item.lastStateChangeTime) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:result="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.result" :title="item.result">{{ item.result }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:parentId="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.parentId" :title="item.parentId">{{ item.parentId }}</span>
        <span v-else>---</span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import datetime from '@/filters/datetime.js'
import { agentTaskHistoryApi } from '@/modules/asset-management/api/discovery-agents-api'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import ExecutionStatusCell from '@/components/item-selection-list/execution-status-cell.vue'

defineOptions({ name: 'AgentTaskHistoryDrawer' })

const { t, tc } = useI18n()

const props = defineProps({
  resource: { type: Object, required: true },
  type: {
    type: String,
    default: 'agent',
  },
})

const listRef = ref(null)
const searchBarRef = ref(null)

const searchCriterias = ref({
  quals: [],
  type: 'FlatQualificationRest',
})

const tableColumns = [
  {
    name: `${tc('id')}`,
    key: 'name',
  },
  {
    name: `${tc('parent_id')}`,
    key: 'parentId',
  },
  {
    name: `${tc('type')}`,
    key: 'agentActionType',
  },
  {
    name: `${tc('status')}`,
    key: 'executionStatus',
  },
  {
    name: `${tc('last_updated_date')}`,
    key: 'lastStateChangeTime',
  },
  {
    name: `${tc('result')}`,
    key: 'result',
  },
]

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

function refresh() {
  listRef.value.refresh()
}

function getAgentTaskHistory(limit, offset) {
  return agentTaskHistoryApi(props.resource.id, searchCriterias.value, limit, offset).then(
    (data) => {
      return data
    }
  )
}

defineExpose({ refresh })
</script>
