<template>
  <div class="my-4 !flex flex-col min-h-0 min-w-0">
    <MRow class="mb-4" :gutter="0">
      <MCol :size="12" class="!flex justify-end items-center">
        <MTooltip>
          <template v-slot:trigger>
            <MButton
              class="!mx-1"
              variant="neutral-lighter"
              shape="circle"
              :shadow="false"
              :aria-label="t('refresh')"
              @click="refresh"
            >
              <MIcon name="sync" size="md" />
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
    <div class="flex flex-1 min-w-0 min-h-0 h-full">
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
        <template v-slot:diskIO="{ item }">
          <td class="text-ellipsis">
            <a
              @click="
                emit('view-chart', {
                  systemMonitoringType: 'serviceops',
                  field: 'diskIO',
                  isMemory: true,
                })
              "
            >
              {{ bytes(item.diskIO, 'mb') }}
            </a>
          </td>
        </template>
        <template v-slot:freeMemory="{ item }">
          <td class="text-ellipsis">
            <a
              @click="
                emit('view-chart', {
                  systemMonitoringType: 'serviceops',
                  field: 'freeMemory',
                  isMemory: true,
                })
              "
            >
              {{ bytes(item.freeMemory, 'mb') }}
            </a>
          </td>
        </template>
        <template v-slot:totalMemory="{ item }">
          <td class="text-ellipsis">
            <a
              @click="
                emit('view-chart', {
                  systemMonitoringType: 'serviceops',
                  field: 'totalMemory',
                  isMemory: true,
                })
              "
            >
              {{ bytes(item.totalMemory, 'mb') }}
            </a>
          </td>
        </template>
        <template v-slot:freeDiskSize="{ item }">
          <td class="text-ellipsis">
            <a
              @click="
                emit('view-chart', {
                  systemMonitoringType: 'serviceops',
                  field: 'freeDiskSize',
                  isMemory: true,
                })
              "
            >
              {{ bytes(item.freeDiskSize, 'mb') }}
            </a>
          </td>
        </template>
        <template v-slot:totalDiskSize="{ item }">
          <td class="text-ellipsis">
            <a
              @click="
                emit('view-chart', {
                  systemMonitoringType: 'serviceops',
                  field: 'totalDiskSize',
                  isMemory: true,
                })
              "
            >
              {{ bytes(item.totalDiskSize, 'mb') }}
            </a>
          </td>
        </template>
        <template v-slot:userCpuPercentage="{ item }">
          <td class="text-ellipsis">
            <a
              v-if="item.userCpuPercentage"
              @click="
                emit('view-chart', {
                  systemMonitoringType: 'serviceops',
                  field: 'userCpuPercentage',
                })
              "
            >
              {{ item.userCpuPercentage }}%
            </a>
            <span v-else> 0% </span>
          </td>
        </template>
        <template v-slot:idealCpuPercentage="{ item }">
          <td class="text-ellipsis">
            <a
              v-if="item.idealCpuPercentage"
              @click="
                emit('view-chart', {
                  systemMonitoringType: 'serviceops',
                  field: 'idealCpuPercentage',
                })
              "
            >
              {{ item.idealCpuPercentage }}%
            </a>
            <span v-else> 0% </span>
          </td>
        </template>
        <template v-slot:systemCpuPercentage="{ item }">
          <td class="text-ellipsis">
            <a
              v-if="item.systemCpuPercentage"
              @click="
                emit('view-chart', {
                  systemMonitoringType: 'serviceops',
                  field: 'systemCpuPercentage',
                })
              "
            >
              {{ item.systemCpuPercentage }}%
            </a>
            <span v-else> 0% </span>
          </td>
        </template>
        <template v-slot:action="{ item }">
          <td class="text-ellipsis">
            <MButton variant="default" @click="viewingResource = item">
              {{ tc('service', 2) }}
            </MButton>
          </td>
        </template>
      </FlotoCrudContainer>
    </div>
    <ServiceopsServicesDrawer
      :resource="viewingResource"
      @hide="viewingResource = null"
      @view-chart="emit('view-chart', $event)"
    />
  </div>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import bytes from '@/filters/bytes'
import ServiceopsServicesDrawer from './serviceops-services-drawer.vue'
import { getApplicationStabilityMonitoringApi } from '../../api/application-stability-monitoring'

defineOptions({ name: 'ServiceopsTab' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  type: { type: String, required: true },
})

const emit = defineEmits(['view-chart'])

const viewingResource = ref(null)
const showHistory = ref(false)
const renderCount = ref(1)
const listRef = ref(null)

const tableColumns = computed(() => [
  {
    name: __tc('diskIO'),
    key: 'diskIO',
  },
  {
    name: __tc('hostname'),
    key: 'hostname',
  },
  {
    name: __tc('free_memory'),
    key: 'freeMemory',
  },
  {
    name: __tc('total_memory'),
    key: 'totalMemory',
  },
  {
    name: __tc('free_disk_size'),
    key: 'freeDiskSize',
  },
  {
    name: __tc('total_disk_size'),
    key: 'totalDiskSize',
  },
  {
    name: __tc('user_cpu_percentage'),
    key: 'userCpuPercentage',
  },
  {
    name: __tc('ideal_cpu_percentage'),
    key: 'idealCpuPercentage',
  },
  {
    name: __tc('system_cpu_percentage'),
    key: 'systemCpuPercentage',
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
