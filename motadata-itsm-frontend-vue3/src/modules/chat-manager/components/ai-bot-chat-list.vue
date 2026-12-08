<template>
  <MRow class="h-full" :gutter="0">
    <FlotoCrudContainer ref="paginatedCrudRef" :fetch-fn="fetchFn" :columns="columns" as-table>
      <template v-slot:add-controls="{ refreshList }">
        <MRow>
          <MCol class="mb-2">
            <FlotoDropdownPicker :options="filterOptions" v-model="filterType" class="mx-2">
              <template #trigger="{ toggle }">
                <MButton
                  id="all-btn"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="pr-1 flex items-center"
                  @click="toggle"
                >
                  {{
                    filterType
                      ? (filterOptions.find((f) => f.key === filterType) || {}).text
                      : t('all')
                  }}
                  <MIcon name="filter" size="lg" />
                </MButton>
              </template>
            </FlotoDropdownPicker>
          </MCol>
        </MRow>
      </template>
      <template v-slot:requester="{ item }">
        <td>
          <FlotoUserAvatar size="small" :avatar="item.user?.avatar" class="mr-2" />
          {{ item.user?.name || '---' }}
        </td>
      </template>
      <template v-slot:status="{ item }">
        <td>
          {{
            (filterOptions.find((f) => f.key === item.status) || {}).text || t('technician_chat')
          }}
        </td>
      </template>
      <template v-slot:action="{ item }">
        <td>
          <MButton variant="transparent" class="small-icon-button" @click="activeRoom = item">
            <MIcon name="eye" />
          </MButton>
        </td>
      </template>
    </FlotoCrudContainer>
    <ChatHistory v-if="activeRoom" :room="activeRoom" ai-bot @hide="activeRoom = null" />
  </MRow>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getChatChannelsApi } from '@/components/chat/chat-api'
import ChatHistory from './chat-history.vue'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/modules/chat-manager/components/ai-bot-chat-list.vue
// Changes: Converted to Composition API

defineOptions({
  name: 'AIBotChatList',
})

const props = defineProps({
  ids: {
    type: Array,
    default: () => [],
  },
  additionalStatuesForQual: {
    type: Array,
    default: () => [],
  },
})

const { t, tc } = useI18n()

// State
const activeRoom = ref(null)
const filterType = ref(undefined)
const paginatedCrudRef = ref(null)

// Columns definition
const columns = [
  { key: 'requester', name: tc('requester') },
  { key: 'status', name: tc('source') },
  { key: 'action', name: tc('action', 2), width: '250px' },
]

// Computed
const filterOptions = computed(() => {
  return [
    { text: t('all'), key: 'all' },
    ...(props.additionalStatuesForQual.length
      ? [
          {
            text: t('technician_chat'),
            key: 'all_technician_chat',
          },
        ]
      : []),
    { text: tc('ai_bot'), key: 'ai_bot_completed' },
    { text: tc('slack'), key: 'slack' },
    { text: tc('teams'), key: 'teams' },
    { text: tc('telegram'), key: 'telegram' },
    { text: t('facebook_messenger'), key: 'facebook_messenger' },
    { text: tc('whatsapp'), key: 'whatsapp' },
    { text: tc('viber'), key: 'viber' },
    { text: tc('line'), key: 'line' },
    { text: tc('google_chat'), key: 'google_chat' },
  ]
})

const supportedStatuses = computed(() => {
  return filterOptions.value
    .map((f) => f.key)
    .filter((f) => ['all', 'all_technician_chat'].indexOf(f) === -1)
})

watch(filterType, () => {
  handleFilterChange(filterType.value, paginatedCrudRef.value.refresh)
})

// Methods
const handleFilterChange = (key, refreshList) => {
  filterType.value = key === 'all' ? undefined : key
  refreshList()
}

const fetchFn = (limit, offset) => {
  const filter = {}
  if (filterType.value) {
    filter.status =
      filterType.value === 'all_technician_chat'
        ? props.additionalStatuesForQual
        : [filterType.value]
  } else {
    filter.status = [...supportedStatuses.value, ...(props.additionalStatuesForQual || [])]
  }

  if (props.ids.length) {
    filter.ids = props.ids
    if (filterType.value === 'ai_bot_completed') {
      filter.status = [...(filter.status || []), 'ai_bot']
    }
    if (!filterType.value) {
      filter.status = [...(filter.status || []), 'ai_bot']
    }
  }

  return getChatChannelsApi(filter, limit, offset)
}
</script>
