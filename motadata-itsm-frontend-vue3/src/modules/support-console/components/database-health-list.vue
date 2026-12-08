<template>
  <FlotoCrudContainer
    as-table
    :fetch-fn="getDatabaseHealth"
    :columns="tableColumns"
    :use-padding="false"
  >
    <template #masterCount="{ item }">
      <td>
        <FlotoDot v-if="item.masterCount !== item.slaveCount" :bg="colors.error" class="mr-1" />
        {{ item.masterCount }}
      </td>
    </template>
    <template #slaveCount="{ item }">
      <td>
        <FlotoDot v-if="item.masterCount !== item.slaveCount" :bg="colors.error" class="mr-1" />
        {{ item.slaveCount }}
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { colors } from '@utils/color'
import { generateId } from '@/utils/id'
import { getDatabaseHealthApi } from '../api/application-stability-monitoring'

defineOptions({ name: 'DatabaseHealthList' })

const props = defineProps({
  resource: { type: Object, default: () => ({}) },
})

const { t, tc } = useI18n()

const masterServerIp = ref('')
const slaveServerIp = ref('')

const tableColumns = computed(() => [
  { name: tc('module'), key: 'tableName' },
  {
    name: `${tc('master_count')} ${masterServerIp.value ? `(${masterServerIp.value})` : ''}`,
    key: 'masterCount',
  },
  {
    name: `${tc('slave_count')} ${slaveServerIp.value ? `(${slaveServerIp.value})` : ''}`,
    key: 'slaveCount',
  },
])

function getDatabaseHealth() {
  return getDatabaseHealthApi().then((data) => {
    const resolvedData = data || props.resource || {}
    if (resolvedData.master) {
      masterServerIp.value = resolvedData.master.ipAddress || ''
    }
    if (resolvedData.slave) {
      slaveServerIp.value = resolvedData.slave.ipAddress || ''
    }
    const masterTableProperties = resolvedData.masterServerTableProperties || []
    const slaveTableProperties = resolvedData.slaveServerTableProperties || []
    const items = masterTableProperties.map((masterItem, index) => {
      const slaveItem = slaveTableProperties[index] || {}
      return {
        id: generateId(),
        tableName: masterItem.tableName || masterItem.name,
        masterCount: masterItem.count || masterItem.rowCount || 0,
        slaveCount: slaveItem.count || slaveItem.rowCount || 0,
      }
    })
    return {
      items,
      total: items.length,
    }
  })
}
</script>
