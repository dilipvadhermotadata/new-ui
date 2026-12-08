<template>
  <div class="flex flex-1 flex-col min-h-0 h-full">
    <div>
      <MTab v-model:activeKey="status">
        <MTabPane key="pending" :tab="t('pending')" />
        <MTabPane key="on_going" :tab="t('ongoing')" />
        <MTabPane key="missed" :tab="t('missed')" />
        <MTabPane key="completed" :tab="t('completed')" />
      </MTab>
    </div>
    <div class="flex-1 flex min-h-0">
      <FlotoCrudContainer
        :key="status"
        ref="paginatedCrudRef"
        :fetch-fn="fetchFn"
        :columns="columns"
        as-table
      >
        <template v-slot:requester="{ item }">
          <td>
            <FlotoUserAvatar size="small" :avatar="item.user.avatar" class="mr-2" />
            {{ item.user.name }}
          </td>
        </template>
        <template v-slot:technician="{ item }">
          <td>
            <template v-if="item.technicians.length > 1">
              <FlotoTechnicianPicker :model-value="item.technicians" multiple as-tag disabled />
            </template>
            <FlotoTechnicianPicker
              v-else-if="item.technicians.length === 1"
              :model-value="item.technicians[0]"
              disabled
            />
            <span v-else>---</span>
          </td>
        </template>
        <template v-slot:chatContext="{ item }">
          <td class="text-ellipsis">
            <MTooltip v-if="(item.contextList || []).length > 0">
              <template v-slot:trigger>
                {{ item.contextList.join(' | ') }}
              </template>
              {{ item.contextList.join(' | ') }}
            </MTooltip>
            <span v-else>---</span>
          </td>
        </template>
        <template v-slot:action="{ item }">
          <td>
            <span class="flex items-center">
              <MButton variant="transparent" class="small-icon-button" @click="activeRoom = item">
                <MIcon name="eye" />
              </MButton>
              <MButton v-if="item.status === 'pending'" @click="claimChat(item.id)">
                {{ t('claim') }}
              </MButton>
              <MButton
                v-else-if="item.status === 'on_going' && item.members.indexOf(user.id) >= 0"
                @click="closeChat(item.id)"
              >
                {{ t('close') }}
              </MButton>
            </span>
          </td>
        </template>
      </FlotoCrudContainer>
    </div>
    <ChatHistory v-if="activeRoom" :room="activeRoom" @hide="activeRoom = null" />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth'
import {
  getChatChannelsApi,
  claimChatApi,
  updateChatRoomApi,
  transformRoom,
} from '@/components/chat/chat-api'
import Bus from '@utils/emitter'
import { getUsersApi } from '@modules/users/users-api'
import ChatHistory from './chat-history.vue'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/modules/chat-manager/components/requester-chat-list.vue
// Changes: Converted to Composition API, using FlotoCrudContainer

defineOptions({
  name: 'RequesterChatList',
})

const { t } = useI18n()
const { user } = useAuthComputed()

// Refs
const paginatedCrudRef = ref(null)

// State
const status = ref('pending')
const activeRoom = ref(null)

// Columns definition
const columns = [
  { key: 'requester', name: t('requester'), width: '250px' },
  { key: 'technician', name: t('technician'), width: '250px' },
  { key: 'chatContext', name: t('chat_context') },
  { key: 'action', name: t('action'), width: '250px' },
]

// Methods
const fetchFn = (limit, offset) => {
  return getChatChannelsApi(
    {
      status: [status.value],
      ...(status.value === 'pending' ? { userIdNotIn: [user.value.id] } : {}),
    },
    limit,
    offset
  )
}

const claimChat = (roomId) => {
  return claimChatApi(roomId, user.value.id)
}

const closeChat = (roomId) => {
  return updateChatRoomApi(roomId, { status: 'completed' })
}

// Event handler
const handleChatChannelUpdate = (payload) => {
  if (payload.status === status.value) {
    const item = transformRoom(payload)
    getUsersApi('requester', { ids: [item.owner] }).then(({ items }) => {
      paginatedCrudRef.value?.addItem(item, true)
    })
  } else {
    paginatedCrudRef.value?.deleteItem(payload)
  }
}

// Lifecycle
onMounted(() => {
  Bus.on('chat_channel_updated', handleChatChannelUpdate)
})

onUnmounted(() => {
  Bus.off('chat_channel_updated', handleChatChannelUpdate)
})
</script>
