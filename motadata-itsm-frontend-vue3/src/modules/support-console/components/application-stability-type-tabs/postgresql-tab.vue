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
          @change="showHistory = $event"
          size="small"
          class="mx-1"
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
        <template v-slot:archiver="{ item }">
          <td class="text-ellipsis">
            {{ item.archiver || '0' }}
          </td>
        </template>
        <template v-slot:walwriter="{ item }">
          <td class="text-ellipsis">
            {{ item.walwriter || '0' }}
          </td>
        </template>
        <template v-slot:checkpointer="{ item }">
          <td class="text-ellipsis">
            {{ item.checkpointer || '0' }}
          </td>
        </template>
        <template v-slot:clientBackend="{ item }">
          <td class="text-ellipsis">
            {{ item.clientBackend || '0' }}
          </td>
        </template>
        <template v-slot:backgroundWriter="{ item }">
          <td class="text-ellipsis">
            {{ item.backgroundWriter || '0' }}
          </td>
        </template>
        <template v-slot:autovacuumLauncher="{ item }">
          <td class="text-ellipsis">
            {{ item.autovacuumLauncher || '0' }}
          </td>
        </template>
        <template v-slot:logicalReplicationLauncher="{ item }">
          <td class="text-ellipsis">
            {{ item.logicalReplicationLauncher || '0' }}
          </td>
        </template>
        <template v-slot:add-controls="{ refreshList }"> </template>
      </FlotoCrudContainer>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getApplicationStabilityMonitoringApi } from '../../api/application-stability-monitoring'

defineOptions({ name: 'PostgresqlTab' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  type: { type: String, required: true },
})

const showHistory = ref(false)
const renderCount = ref(1)
const listRef = ref(null)

const tableColumns = computed(() => [
  {
    name: __tc('archiver'),
    key: 'archiver',
  },
  {
    name: __tc('walwriter'),
    key: 'walwriter',
  },
  {
    name: __tc('checkpointer'),
    key: 'checkpointer',
  },
  {
    name: __tc('client_backend'),
    key: 'clientBackend',
  },
  {
    name: __tc('background_writer'),
    key: 'backgroundWriter',
  },
  {
    name: __tc('autovacuum_launcher'),
    key: 'autovacuumLauncher',
  },
  {
    name: __tc('logical_replication_launcher'),
    key: 'logicalReplicationLauncher',
  },
  {
    name: __tc('flotoitsmdb'),
    key: 'flotoItsmDB',
  },
])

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
