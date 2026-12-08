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
        <template v-slot:add-controls="{ refreshList }"> </template>
        <template v-slot:id="{ item }">
          <td class="text-ellipsis">
            {{ item.id || '---' }}
          </td>
        </template>
        <template v-slot:activeConnections="{ item }">
          <td class="text-ellipsis">
            {{ item.activeConnections || '---' }}
          </td>
        </template>
        <template v-slot:reading="{ item }">
          <td class="text-ellipsis">
            {{ item.reading || '---' }}
          </td>
        </template>
        <template v-slot:waiting="{ item }">
          <td class="text-ellipsis">
            {{ item.waiting || '---' }}
          </td>
        </template>
        <template v-slot:writing="{ item }">
          <td class="text-ellipsis">
            {{ item.writing || '---' }}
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
    <NginxTopicsDrawer :resource="viewingResource" @hide="viewingResource = null" />
  </div>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import NginxTopicsDrawer from './nginx-properties-drawer.vue'
import { getApplicationStabilityMonitoringApi } from '../../api/application-stability-monitoring'

defineOptions({ name: 'NginxTab' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  type: { type: String, required: true },
})

const viewingResource = ref(null)
const showHistory = ref(false)
const renderCount = ref(1)
const listRef = ref(null)

const tableColumns = computed(() => [
  {
    name: __tc('active_connections'),
    key: 'activeConnections',
  },
  {
    name: __tc('reading'),
    key: 'reading',
  },
  {
    name: __tc('waiting'),
    key: 'waiting',
  },
  {
    name: __tc('writing'),
    key: 'writing',
  },
  {
    name: tc('action'),
    key: 'action',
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
