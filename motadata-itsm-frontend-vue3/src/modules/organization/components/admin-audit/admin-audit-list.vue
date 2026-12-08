<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    prepend-new-item
    :scrollable="true"
    :fetch-fn="fetchFn"
    :columns="tableColumns"
    :use-padding="false"
  >
    <template #form><span /></template>
    <template #eventName="{ item }">
      <td class="text-ellipsis" :title="item.eventName">
        {{ item.eventName }}
      </td>
    </template>
    <template #createdAt="{ item }">
      <td class="text-ellipsis" :title="formatDate(item.createdAt)">
        {{ formatDate(item.createdAt) }}
      </td>
    </template>
    <template #moduleName="{ item }">
      <td class="text-ellipsis">
        {{ item.moduleName ? tc(item.moduleName) : '' }}
      </td>
    </template>
    <template #userName="{ item }">
      <td class="text-ellipsis">
        <FlotoUserDrawer v-if="item.technicianId" :user-id="item.technicianId" />
      </td>
    </template>
    <template #text="{ item }">
      <td class="break-all" :style="{ 'word-break': 'break-all' }">
        {{ item.text }}
      </td>
    </template>
    <template #ipAddress="{ item }">
      <td>
        {{ item.ipAddress }}
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'AdminAuditList',
})

const props = defineProps({
  fetchFn: { type: Function, required: true },
  hiddenColumns: {
    type: Array,
    default() {
      return ['moduleName']
    },
  },
})

// Composables
const { t, tc } = useI18n()

// Template refs
const listRef = ref(null)

// Computed
const tableColumns = computed(() => [
  {
    name: `${tc('event')}`,
    key: 'eventName',
    width: '180px',
  },
  {
    name: `${t('event_time')}`,
    key: 'createdAt',
    width: '230px',
  },
  ...(props.hiddenColumns.indexOf('moduleName') < 0
    ? [{ name: tc('module'), key: 'moduleName', width: '100px' }]
    : []),
  { name: `${tc('user')}`, key: 'userName', width: '150px' },
  {
    name: `${t('change_summary')}`,
    key: 'text',
    minWidth: '550px',
  },
  ...(props.hiddenColumns.indexOf('ipAddress') < 0
    ? [{ name: tc('ip_address'), key: 'ipAddress', width: '100px' }]
    : []),
])

// Methods
const formatDate = (timestamp) => {
  return datetime(timestamp)
}

const refresh = () => {
  listRef.value?.refresh()
}

// Expose for parent
defineExpose({
  refresh,
})
</script>
