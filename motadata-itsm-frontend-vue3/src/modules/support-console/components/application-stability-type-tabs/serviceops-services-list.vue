<template>
  <FlotoCrudContainer
    ref="listRef"
    :fetch-fn="fetchData"
    :columns="tableColumns"
    :scrollable="false"
    as-table
  >
    <template v-slot:form><span /></template>
    <template v-slot:name="{ item }">
      <td class="text-ellipsis">
        {{ item.name || '---' }}
      </td>
    </template>
    <template v-slot:state="{ item }">
      <td class="text-ellipsis">
        {{ item.state || '---' }}
      </td>
    </template>
    <template v-slot:pid="{ item }">
      <td class="text-ellipsis">
        {{ item.pid || '---' }}
      </td>
    </template>
    <template v-slot:memoryPercentage="{ item }">
      <td class="text-ellipsis">
        <a
          v-if="item.memoryPercentage"
          @click="
            emit('view-chart', {
              systemMonitoringType: 'serviceops',
              field: 'memoryPercentage',
              serviceType: item.name,
              title: item.name,
            })
          "
        >
          {{ item.memoryPercentage }}
        </a>
        <span v-else>0%</span>
      </td>
    </template>
    <template v-slot:cpuPercentage="{ item }">
      <td class="text-ellipsis">
        <a
          v-if="item.cpuPercentage"
          @click="
            emit('view-chart', {
              systemMonitoringType: 'serviceops',
              field: 'cpuPercentage',
              serviceType: item.name,
              title: item.name,
            })
          "
        >
          {{ item.cpuPercentage }}
        </a>
        <span v-else>0%</span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>
<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'

defineOptions({ name: 'ServiceopsServicesList' })

const { tc, __tc } = useI18n()

const props = defineProps({
  resource: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['view-chart'])

const tableColumns = computed(() => [
  {
    name: tc('name'),
    key: 'name',
  },
  {
    name: tc('state'),
    key: 'state',
  },
  {
    name: __tc('pid'),
    key: 'pid',
  },
  {
    name: __tc('cpu_percentage'),
    key: 'cpuPercentage',
  },
  {
    name: __tc('memory_percentage'),
    key: 'memoryPercentage',
  },
])

function fetchData() {
  return Promise.resolve(props.resource).then((data) => {
    const items = []
    data.services.forEach((servic) => {
      items.push({
        id: generateId(),
        name: servic.name,
        state: servic.state,
        pid: servic.pid,
        cpuPercentage: servic.cpuPercentage,
        memoryPercentage: servic.memoryPercentage,
      })
    })
    return {
      items: items,
      total: items.length,
    }
  })
}
</script>
