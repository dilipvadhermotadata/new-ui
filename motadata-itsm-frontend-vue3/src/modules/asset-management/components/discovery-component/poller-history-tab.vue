<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    prepend-new-item
    :fetch-fn="getPollerUpgradeHistory"
    :columns="historyTableColumns"
    :per-page="1000"
  >
    <template v-slot:add-controls="{ refreshList }">
      <MCol :size="6">
        <MInput
          v-model="searchTerm"
          class="search-box mb-2"
          :placeholder="t('search')"
          @enterKey="refreshList"
        >
          <template v-slot:prefix>
            <MIcon name="search" />
          </template>
        </MInput>
      </MCol>
    </template>
    <template v-slot:id="{ item }">
      <td class="text-ellipsis">
        {{ item.pollerName || '---' }}
      </td>
    </template>
    <template v-slot:status="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.upgradeStatus) }}
      </td>
    </template>
    <template v-slot:updatedTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.updatedTime">{{ datetime(item.updatedTime) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:remark="{ item }">
      <td class="text-ellipsis">{{ item.remark || '---' }}</td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime.js'
import { getPollerUpgradeHistoryApi } from '../../api/discovery-agents-api'

defineOptions({ name: 'PollerHistoryTab' })

const { t, tc } = useI18n()

const list = ref(null)
const searchTerm = ref('')

const historyTableColumns = [
  { name: `${tc('id')}`, key: 'id' },
  { name: tc('status'), key: 'status' },
  {
    name: tc('updated_time'),
    key: 'updatedTime',
  },
  { name: `${tc('remark', 2)}`, key: 'remark', width: '230px' },
]

const getPollerUpgradeHistory = (limit, offset) => {
  return getPollerUpgradeHistoryApi({ name: searchTerm.value }, limit, offset)
}
</script>
