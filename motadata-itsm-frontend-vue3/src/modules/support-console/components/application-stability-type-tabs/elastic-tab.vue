<template>
  <div class="my-4 flex flex-col min-h-0 min-w-0">
    <MRow class="mb-4" :gutter="0">
      <MCol :size="12" class="!flex justify-end items-center">
        <MTooltip>
          <template v-slot:trigger>
            <MButton
              class="mx-1"
              variant="neutral-lighter"
              shape="circle"
              :shadow="false"
              :aria-label="t('refresh')"
              @click="refresh"
            >
              <MIcon name="sync" />
            </MButton>
          </template>
          {{ tc('refresh') }}
        </MTooltip>
        <MSwitch
          id="history"
          :checked="showHistory"
          size="small"
          class="mx-1"
          @change="(val) => (showHistory = val)"
        />
        {{ t('history') }}
      </MCol>
    </MRow>
    <div class="flex flex-1 min-w-0 min-h-0">
      <FlotoCrudContainer
        :key="renderCount"
        ref="listRef"
        :fetch-fn="getApplicationStabilityMonitoring"
        :columns="tableColumns"
        :scrollable="false"
        :searchable="false"
        :per-page="showHistory ? undefined : 1"
        as-table
      >
        <template v-slot:form><span /></template>
        <template v-slot:add-controls="{ refreshList }"> </template>
        <template v-slot:status="{ item }">
          <td class="text-ellipsis">
            {{ item.status || '---' }}
          </td>
        </template>
        <template v-slot:clusterName="{ item }">
          <td class="text-ellipsis">
            {{ item.clusterName || '---' }}
          </td>
        </template>
        <template v-slot:taskMaxWaitingInQueueMillis="{ item }">
          <td class="text-ellipsis">
            {{ (item.taskMaxWaitingInQueueMillis || 0) + ' ms' }}
          </td>
        </template>
        <template v-slot:timedOut="{ item }">
          <td class="text-ellipsis">
            {{ item.timedOut ? 'Yes' : 'No' }}
          </td>
        </template>
        <template v-slot:activeShardsPercentAsNumber="{ item }">
          <td class="text-ellipsis">
            {{ !item.activeShardsPercentAsNumber ? '0%' : `${item.activeShardsPercentAsNumber}%` }}
          </td>
        </template>
        <template v-slot:action="{ item }">
          <td class="text-ellipsis">
            <MButton variant="default" @click="viewingResource = item">
              {{ tc('property', 2) }}
            </MButton>
          </td>
        </template>
      </FlotoCrudContainer>
    </div>
    <ElasticServicesDrawer :resource="viewingResource" @hide="viewingResource = null" />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ElasticServicesDrawer from './elastic-services-drawer.vue'
import { getApplicationStabilityMonitoringApi } from '../../api/application-stability-monitoring'

defineOptions({ name: 'ElasticTab' })

const props = defineProps({
  type: { type: String, required: true },
})

const { t, tc, __t, __tc } = useI18n()

const viewingResource = ref(null)
const showHistory = ref(false)
const renderCount = ref(1)
const listRef = ref(null)

const tableColumns = computed(() => {
  return [
    {
      name: __t('cluster_name'),
      key: 'clusterName',
    },
    {
      name: __t('status'),
      key: 'status',
    },
    {
      name: __t('active_shards'),
      key: 'activeShards',
    },
    {
      name: __tc('number_of_nodes'),
      key: 'numberOfNodes',
    },
    {
      name: __tc('relocating_shards'),
      key: 'relocatingShards',
    },
    {
      name: __tc('unassigned_shards'),
      key: 'unassignedShards',
    },
    {
      name: __tc('initializing_shards'),
      key: 'initializingShards',
    },
    {
      name: __tc('number_of_data_nodes'),
      key: 'numberOfDataNodes',
    },
    {
      name: __tc('active_primary_shards'),
      key: 'activePrimaryShards',
    },
    {
      name: __tc('number_of_pending_tasks'),
      key: 'numberOfPendingTasks',
    },
    {
      name: __tc('delayed_unassigned_shards'),
      key: 'delayedUnassignedShards',
    },
    {
      name: __tc('number_of_in_flight_fetch'),
      key: 'numberOfInFlightFetch',
    },
    {
      name: __tc('active_shards_percentage'),
      key: 'activeShardsPercentAsNumber',
    },
    {
      name: __tc('task_max_waiting_in_queue_millis'),
      key: 'taskMaxWaitingInQueueMillis',
    },
    {
      name: __tc('timed_out'),
      key: 'timedOut',
    },
    {
      name: tc('action'),
      key: 'action',
      minWidth: '120px',
    },
  ]
})

watch(showHistory, () => {
  setTimeout(() => {
    renderCount.value++
  }, 500)
})

function getApplicationStabilityMonitoring(limit, offset) {
  return getApplicationStabilityMonitoringApi(props.type, showHistory.value ? limit : 1, offset)
}

function refresh() {
  listRef.value.refresh()
}
</script>
