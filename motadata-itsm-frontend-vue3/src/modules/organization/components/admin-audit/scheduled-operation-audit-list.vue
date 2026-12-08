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
    <template #operation="{ item }">
      <td class="text-ellipsis" :title="item.operation">
        {{ tc(item.operation) }}
      </td>
    </template>
    <template #childModel="{ item }">
      <td class="text-ellipsis" :title="item.childModel">
        <span v-if="item.childModel">
          {{ tc(item.childModel) }}
        </span>
        <span v-else> --- </span>
      </td>
    </template>
    <template #startDate="{ item }">
      <td class="text-ellipsis" :title="formatDate(item.startDate)">
        {{ formatDate(item.startDate) }}
      </td>
    </template>
    <template #endDate="{ item }">
      <td class="text-ellipsis" :title="formatDate(item.endDate)">
        {{ formatDate(item.endDate) }}
      </td>
    </template>
    <template #successRecords="{ item }">
      <td class="text-ellipsis" :title="item.successRecords">
        <span v-if="item.successRecords">
          <ScheduledOperationAuditHistory
            :id="item.id"
            :total-records="item.successRecords"
            :disabled="isDisabled(item.childModel)"
            success
          />
        </span>
        <span v-else> --- </span>
      </td>
    </template>
    <template #failureRecords="{ item }">
      <td class="text-ellipsis" :title="item.failureRecords">
        <span v-if="item.failureRecords">
          <ScheduledOperationAuditHistory
            :id="item.id"
            :total-records="item.failureRecords"
            :disabled="isDisabled(item.childModel)"
          />
        </span>
        <span v-else>---</span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import datetime from '@/filters/datetime'
import ScheduledOperationAuditHistory from './scheduled-operation-audit-history.vue'

defineOptions({ name: 'ScheduledOperationAuditList' })

defineProps({
  fetchFn: { type: Function, required: true },
})

const { tc } = useI18n()

const tableColumns = [
  { name: tc('operation'), key: 'operation' },
  { name: tc('module'), key: 'childModel' },
  { name: tc('execution_start_time'), key: 'startDate' },
  { name: tc('execution_complete_time'), key: 'endDate' },
  { name: tc('total_success_record'), key: 'successRecords' },
  { name: tc('total_failed_record'), key: 'failureRecords' },
]

const listRef = ref(null)

function formatDate(timestamp) {
  return datetime(timestamp)
}

function isDisabled(childModel) {
  return (
    [Constants.EMAIL_INCOMING_ADMIN_AUDIT, Constants.EMAIL_OUTGOING_ADMIN_AUDIT].indexOf(
      childModel
    ) >= 0
  )
}

function refresh() {
  listRef.value?.refresh()
}

defineExpose({ refresh })
</script>
