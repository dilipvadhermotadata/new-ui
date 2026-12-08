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
        <template v-slot:id="{ item }">
          <td class="text-ellipsis">
            {{ item.id || '---' }}
          </td>
        </template>
        <template v-slot:hostname="{ item }">
          <td class="text-ellipsis">
            {{ item.hostname || '---' }}
          </td>
        </template>
        <template v-slot:broadcastAddress="{ item }">
          <td class="text-ellipsis">
            {{ item.broadcastAddress || '---' }}
          </td>
        </template>
        <template v-slot:httpPort="{ item }">
          <td class="text-ellipsis">
            {{ item.httpPort }}
          </td>
        </template>
        <template v-slot:startTime="{ item }">
          <td class="text-ellipsis">
            {{ datetime(item.startTime) }}
          </td>
        </template>
        <template v-slot:status="{ item }">
          <td class="text-ellipsis">
            {{ item.status || '---' }}
          </td>
        </template>
        <template v-slot:tcpPort="{ item }">
          <td class="text-ellipsis">
            {{ item.tcpPort }}
          </td>
        </template>
        <template v-slot:version="{ item }">
          <td class="text-ellipsis">
            {{ item.version || '---' }}
          </td>
        </template>
        <template v-slot:action="{ item }">
          <td class="text-ellipsis">
            <MButton variant="default" @click="viewingResource = item">
              {{ tc('topic', 2) }}
            </MButton>
          </td>
        </template>
      </FlotoCrudContainer>
    </div>
    <NsqTopicsDrawer :resource="viewingResource" @hide="viewingResource = null" />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import NsqTopicsDrawer from './nsq-topics-drawer.vue'
import { getApplicationStabilityMonitoringApi } from '../../api/application-stability-monitoring'

defineOptions({ name: 'NsqTab' })

const props = defineProps({
  type: { type: String, required: true },
})

const { t, tc, __tc } = useI18n()

const viewingResource = ref(null)
const showHistory = ref(false)
const renderCount = ref(1)
const listRef = ref(null)

const tableColumns = computed(() => {
  return [
    {
      name: __tc('broadcast_address'),
      key: 'broadcastAddress',
    },
    {
      name: __tc('hostname'),
      key: 'hostname',
    },
    {
      name: __tc('http_port'),
      key: 'httpPort',
    },
    {
      name: __tc('start_time'),
      key: 'startTime',
    },
    {
      name: __tc('status'),
      key: 'status',
    },
    {
      name: __tc('tcp_port'),
      key: 'tcpPort',
    },
    {
      name: __tc('version'),
      key: 'version',
    },
    {
      name: tc('action'),
      key: 'action',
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
