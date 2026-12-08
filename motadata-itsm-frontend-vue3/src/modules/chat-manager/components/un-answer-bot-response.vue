<template>
  <MRow class="h-full flex flex-1 flex-col min-h-0" :gutter="0">
    <MCol class="flex-1 flex">
      <FlotoCrudContainer ref="paginatedCrudRef" :fetch-fn="fetchFn" :columns="columns" as-table>
        <template v-slot:message="{ item }">
          <td class="text-ellipsis">{{ item.message }}</td>
        </template>
        <template v-slot:chatInfoIds="{ item }">
          <td>
            <UnAnswerBotResponseDrawer :item="item" />
          </td>
        </template>
      </FlotoCrudContainer>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getUnAnswerBotResponseApi } from '@/components/chat/chat-api'
import UnAnswerBotResponseDrawer from './un-answer-bot-response-drawer.vue'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-02-24
// Original: /vue2-code/src/modules/chat-manager/components/un-answer-bot-response.vue
// Changes: Converted to Composition API

defineOptions({
  name: 'UnAnswerBotResponse',
})

const { t, tc } = useI18n()

// Refs
const paginatedCrudRef = ref(null)

// Columns definition
const columns = [
  { key: 'message', name: tc('message', 2) },
  { key: 'chatInfoIds', name: tc('count', 2), width: '120px' },
]

// Methods
const fetchFn = (limit, offset) => {
  return getUnAnswerBotResponseApi(limit, offset)
}
</script>
