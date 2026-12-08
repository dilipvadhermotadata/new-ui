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
    <template #event="{ item }">
      <td class="text-ellipsis" :title="item.event">
        {{ tc(item.event) }}
      </td>
    </template>
    <template #createdAt="{ item }">
      <td class="text-ellipsis" :title="formatDate(item.createdAt)">
        {{ formatDate(item.createdAt) }}
      </td>
    </template>
    <template #emailServerName="{ item }">
      <td class="text-ellipsis" :title="item.emailServerName">
        <span v-if="item.emailServerName">
          {{ item.emailServerName }}
        </span>
        <span v-else> --- </span>
      </td>
    </template>
    <template #emails="{ item }">
      <td class="text-ellipsis" :title="item.emails">
        <span v-for="email in item.emails" :key="email">
          <MTag v-if="email" variant="neutral-lighter" :closable="false" :confirmable="false">{{
            email
          }}</MTag>
          <span v-else> --- </span>
        </span>
      </td>
    </template>
    <template #emailSubject="{ item }">
      <td class="text-ellipsis" :title="item.emailSubject">
        <span v-if="item.emailSubject">
          {{ item.emailSubject }}
        </span>
        <span v-else> --- </span>
      </td>
    </template>
    <template #emailStatus="{ item }">
      <td class="text-ellipsis" :title="item.emailStatus">
        <span v-if="item.emailStatus">
          {{ tc(item.emailStatus) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #emailMessageId="{ item }">
      <td class="text-ellipsis" :title="item.emailMessageId">
        <span v-if="item.emailMessageId">
          {{ tc(item.emailMessageId) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #text="{ item }">
      <td class="break-all" :style="{ 'word-break': 'break-all' }">
        <span v-if="item.text">
          <FlotoReadMore :height="5 * 3">
            {{ item.text }}
          </FlotoReadMore>
        </span>
        <span v-else>---</span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'

defineOptions({ name: 'EmailAuditList' })

const props = defineProps({
  fetchFn: { type: Function, required: true },
})

const { tc } = useI18n()

const listRef = ref(null)

const tableColumns = computed(() => [
  { name: `${tc('event')}`, key: 'event', width: '150px' },
  { name: `${tc('event_time')}`, key: 'createdAt', width: '230px' },
  {
    name: `${tc('email_server')}`,
    key: 'emailServerName',
    width: '150px',
  },
  { name: `${tc('sender_recipient')}`, key: 'emails', minWidth: '120px' },
  { name: `${tc('subject')}`, key: 'emailSubject', width: '130px' },
  { name: `${tc('status')}`, key: 'emailStatus', width: '130px' },
  {
    name: `${tc('message_id')}`,
    key: 'emailMessageId',
    width: '130px',
  },
  {
    name: `${tc('change_summary')}`,
    key: 'text',
    minWidth: '150px',
  },
])

function formatDate(timestamp) {
  return datetime(timestamp)
}

function refresh() {
  listRef.value?.refresh()
}

defineExpose({ refresh })
</script>
