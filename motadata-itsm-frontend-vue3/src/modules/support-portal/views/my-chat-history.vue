<template>
  <div class="flex h-100 flex-col flex-1">
    <FlotoCrudContainer
      :key="filterType"
      ref="paginatedCrudRef"
      :fetch-fn="fetchFn"
      :columns="columns"
      as-table
    >
      <template #add-controls="{ refreshList }">
        <FlotoPageHeader use-divider>
          <template #title>
            {{ tc('my_chat_history') }}
          </template>
          <template #title-append>
            <FlotoDropdownPicker
              :options="filterOptions"
              :model-value="filterType || 'all'"
              class="header-selector search-selector"
              @update:model-value="handleFilterChange($event, refreshList)"
            >
              <template #trigger>
                <div
                  id="all-btn"
                  ref="buttonRef"
                  tabindex="0"
                  role="button"
                  class="inline-block ml-4 text-neutral cursor-pointer md-text-base font-normal"
                  @keydown="handleKeyDown"
                >
                  {{
                    filterType
                      ? (filterOptions.find((f) => f.key === filterType) || {}).text
                      : t('all')
                  }}
                  <MIcon name="chevron-down" class="ms-1" />
                </div>
              </template>
            </FlotoDropdownPicker>
          </template>
        </FlotoPageHeader>
        <div class="px-4">
          <h5 class="inline-block">
            {{ tc('date') }}
          </h5>
          <MRow class="items-center" :gutter="0">
            <div class="flex flex-1 items-center">
              <FlotoForm ref="formRef" class="flex items-center" @submit="refreshList">
                <MCol auto-size class="pr-2">
                  <FlotoFormItem
                    id="from-picker"
                    :model-value="startDate"
                    :label="t('from')"
                    :rules="{
                      max_date: endDate,
                    }"
                  >
                    <FlotoDatePicker v-model="startDate" :allow-clear="false" :max-date="endDate" />
                  </FlotoFormItem>
                </MCol>
                <MCol auto-size class="px-2">
                  <FlotoFormItem
                    id="to-picker"
                    :model-value="endDate"
                    :rules="{
                      min_date: startDate,
                    }"
                    :label="t('to')"
                  >
                    <FlotoDatePicker v-model="endDate" :allow-clear="false" :min-date="startDate" />
                  </FlotoFormItem>
                </MCol>
                <template #submit>
                  <span />
                </template>
              </FlotoForm>

              <MButton
                id="search-btn"
                class="mt-2 ml-3"
                :loading="searchLoading"
                @click="submitForm"
              >
                {{ t('search') }}
              </MButton>
              <MButton id="reset-btn" variant="default" class="mt-2 ml-3" @click="resetForm">
                {{ t('reset') }}
              </MButton>
            </div>
          </MRow>
        </div>
      </template>
      <template #requester="{ item }">
        <td>
          <FlotoUserAvatar size="small" :avatar="item.user.avatar" class="me-2" />
          {{ item.user.name }}
        </td>
      </template>
      <template #status="{ item }">
        <td>
          {{ (filterOptions.find((f) => f.key === item.status) || {}).text }}
        </td>
      </template>
      <template #createdAt="{ item }">
        <td>{{ datetime(item.createdAt) }} ({{ timeago(item.createdAt) }})</td>
      </template>
      <template #action="{ item }">
        <td>
          <MButton
            :shadow="false"
            shape="circle"
            variant="neutral-lighter"
            class="mr-2"
            @click="activeRoom = item"
          >
            <MIcon name="eye" />
          </MButton>
        </td>
      </template>
    </FlotoCrudContainer>
    <ChatHistory
      v-if="activeRoom"
      :room="activeRoom"
      :ai-bot="['completed'].indexOf(activeRoom.status) === -1"
      my-chat-history
      @hide="activeRoom = null"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@/state/auth/authStore'
import { getChatChannelsApi } from '@/components/chat/chat-api'
import ChatHistory from '@/modules/chat-manager/components/chat-history.vue'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'

defineOptions({
  name: 'MyChatHistory',
})

const props = defineProps({
  ids: {
    type: Array,
    default() {
      return []
    },
  },
})

const { t, tc } = useI18n()
const authStore = useAuthStore()

const user = computed(() => authStore.user)

const filterOptions = [
  { text: t('all'), key: 'all' },
  { text: tc('technician_chat'), key: 'completed' },
  { text: tc('ai_bot'), key: 'ai_bot_completed' },
  { text: tc('slack'), key: 'slack' },
  { text: tc('teams'), key: 'teams' },
  { text: tc('telegram'), key: 'telegram' },
  { text: tc('facebook_messenger'), key: 'facebook_messenger' },
  { text: tc('whatsapp'), key: 'whatsapp' },
  { text: tc('viber'), key: 'viber' },
  { text: tc('line'), key: 'line' },
  { text: tc('google_chat'), key: 'google_chat' },
]

const columns = [
  { key: 'requester', name: tc('requester') },
  { key: 'createdAt', name: tc('date') },
  { key: 'status', name: tc('source') },
  { key: 'action', name: tc('action', 2), width: '250px' },
]

const supportedStatuses = computed(() => filterOptions.map((f) => f.key).filter((f) => f !== 'all'))

const activeRoom = ref(null)
const filterType = ref(undefined)
const startDate = ref(Moment().subtract(6, 'months').startOf('day').unix() * 1000)
const endDate = ref(Moment().endOf('day').unix() * 1000)
const searchLoading = ref(false)
const formRef = ref(null)
const buttonRef = ref(null)

const handleKeyDown = ($event) => {
  if ($event instanceof KeyboardEvent && $event.key === ' ') {
    $event.preventDefault()
    if (buttonRef.value) {
      buttonRef.value.click()
    }
  }
}

const submitForm = () => {
  if (searchLoading.value) {
    return
  }
  formRef.value.submit()
}

const resetForm = () => {
  startDate.value = Moment().subtract(6, 'months').startOf('day').unix() * 1000
  endDate.value = Moment().endOf('day').unix() * 1000
  setTimeout(() => {
    formRef.value.submit()
  })
}

const handleFilterChange = (key, refreshList) => {
  filterType.value = key === 'all' ? undefined : key
  refreshList()
}

const fetchFn = (limit, offset) => {
  searchLoading.value = true
  const filter = {
    userId: [user.value.id],
    startDate: startDate.value,
    endDate: endDate.value,
  }
  if (filterType.value) {
    filter.status = [filterType.value]
  } else {
    filter.status = supportedStatuses.value
  }
  if (props.ids.length) {
    filter.ids = props.ids
  }
  return getChatChannelsApi(filter, limit, offset).finally(() => (searchLoading.value = false))
}
</script>
