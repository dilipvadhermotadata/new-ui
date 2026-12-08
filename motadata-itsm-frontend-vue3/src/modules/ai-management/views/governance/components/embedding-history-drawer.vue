<template>
  <div class="inline-block">
    <MButton id="view-logs" variant="neutral-lighter" class="mx-1" @click="isDrawerOpen = true">
      {{ tc('view_embedding_log', 2) }}
    </MButton>

    <FlotoDrawer v-model:open="isDrawerOpen" width="50%" @hide="isDrawerOpen = false">
      <template #title> {{ tc('embedding_log', 2) }} </template>

      <FlotoCrudContainer
        ref="crudContainerRef"
        as-table
        :fetch-fn="fetchLogs"
        :columns="tableColumns"
      >
        <template #aiModelProvider="{ item }">
          <td class="text-ellipsis">
            {{ item.aiModelProvider ? t(item.aiModelProvider) : '---' }}
          </td>
        </template>
        <template #userId="{ item }">
          <td v-if="item.userId" class="text-ellipsis">
            <FlotoUserDrawer :user-id="item.userId" />
          </td>
          <td v-else>---</td>
        </template>
        <template #moduleName="{ item }">
          <td class="text-ellipsis">
            {{ item.moduleName ? tc(item.moduleName) : '---' }}
          </td>
        </template>
        <template #status="{ item }">
          <td class="text-ellipsis">
            {{ item.status ? tc('success') : tc('failed') }}
          </td>
        </template>
        <template #date="{ item }">
          <td class="text-ellipsis">
            {{ formatDateTime(item.date) }}
          </td>
        </template>
        <template #remarks="{ item }">
          <td class="text-ellipsis">
            <MTooltip>
              <template #trigger>
                <span class="text-ellipsis"> {{ item.remarks || '---' }}</span>
              </template>
              {{ item.remarks || '---' }}
            </MTooltip>
          </td>
        </template>
      </FlotoCrudContainer>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useTechnicianMethods } from '@/state/technician'
import { getEmbedingHistoryApi } from '../../../ai-management-api'
import moment from 'moment'

defineOptions({
  name: 'EmbeddingHistoryDrawer',
})

const { fetchTechnicians } = useTechnicianMethods()
const { t, tc } = useI18n()

const isDrawerOpen = ref(false)
const crudContainerRef = ref(null)

const tableColumns = computed(() => [
  { name: tc('module'), key: 'moduleName', width: '100px' },
  { name: tc('user'), key: 'userId', width: '100px' },
  {
    name: tc('status'),
    key: 'status',
    width: '100px',
  },
  {
    name: `${tc('embedding_generation_date')}`,
    key: 'date',
    width: '200px',
  },
  {
    name: tc('remark', 2),
    key: 'remarks',
    width: '400px',
  },
])

const fetchLogs = (limit, offset) => {
  return getEmbedingHistoryApi(limit, offset).then(async (data) => {
    await fetchTechnicians()
    return data
  })
}

const formatDateTime = (timestamp) => {
  if (!timestamp) return '---'
  return moment(timestamp).format('DD MMM YYYY, HH:mm')
}
</script>
