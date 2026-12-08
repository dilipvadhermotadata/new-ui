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
    <template v-slot:status="{ item }">
      <td class="text-ellipsis">
        {{ item.status || '---' }}
      </td>
    </template>
    <template v-slot:pid="{ item }">
      <td class="text-ellipsis">
        {{ item.pid || '---' }}
      </td>
    </template>
    <template v-slot:cpuPercentage="{ item }">
      <td class="text-ellipsis">
        {{ !item.cpuPercentage ? '0%' : `${item.cpuPercentage}%` }}
      </td>
    </template>
    <template v-slot:memoryPercentage="{ item }">
      <td class="text-ellipsis">
        {{ !item.memoryPercentage ? '0%' : `${item.memoryPercentage}%` }}
      </td>
    </template>
  </FlotoCrudContainer>
</template>
<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'

defineOptions({ name: 'NginxPropertiesList' })

const { tc, __tc } = useI18n()

const props = defineProps({
  resource: {
    type: Object,
    default() {
      return {}
    },
  },
})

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
    name: tc('status'),
    key: 'status',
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
    const addItem = (property) => {
      items.push({
        id: generateId(),
        name: property.name,
        state: property.state,
        status: property.status,
        pid: property.pid,
        cpuPercentage: property.cpuPercentage,
        memoryPercentage: property.memoryPercentage,
      })
    }

    if (Array.isArray(data.properties)) {
      data.properties.forEach((property) => {
        addItem(property)
      })
    } else {
      addItem(data.properties)
    }

    return {
      items: items,
      total: items.length,
    }
  })
}
</script>
