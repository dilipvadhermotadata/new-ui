<template>
  <FlotoCrudContainer
    ref="listRef"
    :fetch-fn="fetchData"
    :columns="tableColumns"
    :scrollable="false"
    as-table
  >
    <template v-slot:form><span /></template>
    <template v-slot:topicName="{ item }">
      <td class="text-ellipsis">
        {{ item.topicName || '---' }}
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'

defineOptions({ name: 'NsqTopicsList' })

const props = defineProps({
  resource: {
    type: Object,
    default() {
      return {}
    },
  },
})

const { __tc } = useI18n()

const tableColumns = computed(() => {
  return [
    {
      name: __tc('client_count'),
      key: 'clientCount',
    },
    {
      name: __tc('finish_count'),
      key: 'finishCount',
    },
    {
      name: __tc('inflight_count'),
      key: 'inFlightCount',
    },
    {
      name: __tc('message_bytes'),
      key: 'messageBytes',
    },
    {
      name: __tc('message_count'),
      key: 'messageCount',
    },
    {
      name: __tc('paused'),
      key: 'paused',
    },
    {
      name: __tc('ready_count'),
      key: 'readyCount',
    },
    {
      name: __tc('requeue_count'),
      key: 'requeueCount',
    },
    {
      name: __tc('topic_name'),
      key: 'topicName',
    },
  ]
})

function fetchData() {
  return Promise.resolve(props.resource).then((data) => {
    const items = []
    data.topics.forEach((topic) => {
      items.push({
        id: generateId(),
        topicName: topic.topicName,
        messageCount: topic.messageCount,
        messageBytes: topic.messageBytes,
        readyCount: topic.readyCount,
        requeueCount: topic.requeueCount,
        clientCount: topic.clientCount,
        finishCount: topic.finishCount,
        inFlightCount: topic.inFlightCount,
        paused: topic.paused,
      })
    })
    return {
      items: items,
      total: items.length,
    }
  })
}
</script>
