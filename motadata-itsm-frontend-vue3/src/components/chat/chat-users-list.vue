<template>
  <div
    class="chat-box"
    :class="{ hidden: !isOpen }"
    :style="{
      ...(chatConfig?.fontFamily ? { fontFamily: `${chatConfig.fontFamily}` } : {}),
      right: `${right || 0}px`,
      transition: 'right 0.3s ease-in-out',
    }"
  >
    <div class="chat-header" @click="isOpen = !isOpen">
      <div class="items-center flex">
        <MIcon name="comments-alt" class="mr-2" /> {{ t('chat') }}
      </div>
      <div v-if="isOpen" class="chat-actions">
        <div @click.stop="isOpen = false">
          <MIcon name="times" />
        </div>
      </div>
    </div>
    <slot v-if="isOpen" name="connection-error" />
    <div class="chat-area page-background-color" :class="{ hidden: !isOpen }">
      <MTab v-model:activeKey="currentTab" class="m-2">
        <MTabPane v-if="hasCollaboration" key="users" :tab="t('technician', 2)" />
        <MTabPane v-if="canSupport" key="ongoing" :tab="`${t('ongoing_chat')}`" />
      </MTab>
      <div class="scroll-wrapper">
        <div :key="currentTab">
          <div v-if="currentData.length" class="users-container" :class="{ disabled }">
            <div
              v-for="u in currentData"
              :key="u.id"
              class="user-item"
              @click="handleUserClicked(u)"
            >
              <FlotoUserAvatar
                :size="30"
                class="min-w-[30px]"
                :avatar="u.user ? u.user.avatar : u.avatar"
                show-online-status
                :is-online="outgoingOnlineUsers.indexOf(u.user ? u.user.id : u.id) >= 0"
              />
              <div class="text-ellipsis ml-2">
                {{ chatUserNameLocal(u.user ? u.user.name : u.name, chatConfig) }}
              </div>
            </div>
          </div>
          <div v-else>
            <FlotoNoData />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import Bus from '@utils/emitter'
import { getOngoingChatApi, transformRoom } from './chat-api'
import { chatUserName } from './utils'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/components/chat/chat-users-list.vue
// Changes: Converted to Composition API, updated state management to Pinia
// Verified: User list display, tab switching, ongoing chats

defineOptions({
  name: 'ChatUsersList',
})

const props = defineProps({
  socket: { type: Object, required: false },
  disabled: { type: Boolean, default: false },
  eventPrefix: { type: String, default: '' },
  excludeIds: {
    type: Array,
    default: () => [],
  },
  onlineUsers: {
    type: Array,
    default: () => [],
  },
  outgoingOnlineUsers: {
    type: Array,
    default: () => [],
  },
  left: { type: Number, default: 0 },
  right: { type: Number, default: 0 },
  hasCollaboration: { type: Boolean, default: false },
  canSupport: { type: Boolean, default: false },
  chatConfig: {
    type: Object,
    default: () => ({}),
  },
  pendingRooms: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['click', 'room-click'])

const { t } = useI18n()

// Stores
const { user } = useAuthComputed()
const { technicianOptions } = useTechnicianComputed()

// State
const isOpen = ref(false)
const currentTab = ref(props.hasCollaboration ? 'users' : 'ongoing')
const ongoingChats = ref([])

const allowedTechnicians = computed(() => {
  const excludedIds = props.excludeIds
  const onlineUsers = props.onlineUsers

  // Filter technicians based on excluded IDs and online status
  return technicianOptions.value.filter(
    (i) => i.id !== 0 && excludedIds.indexOf(i.id) === -1 && onlineUsers.indexOf(i.id) >= 0
  )
})

const currentData = computed(() => {
  const tab = currentTab.value

  if (tab === 'users') {
    return allowedTechnicians.value
  }
  return ongoingChats.value
})

// Methods
const getOngoingChats = () => {
  getOngoingChatApi(user.value.id).then((data) => {
    ongoingChats.value = data
  })
}

const handleUserClicked = (data) => {
  if (props.disabled) return

  // Match Vue 2 behavior exactly
  if (data.user) {
    emit('room-click', data)
    return
  }
  emit('click', data.id)
}

const chatChannelHandler = (payload) => {
  const channel = transformRoom(payload)
  if (channel.members.indexOf(user.value.id) === -1) {
    return
  }
  if (channel.status === 'on_going') {
    ongoingChats.value = [...ongoingChats.value, channel]
  } else {
    ongoingChats.value = ongoingChats.value.filter((r) => r.id !== channel.id)
  }
}

// Watch
watch(
  () => props.hasCollaboration,
  (newValue) => {
    if (newValue === false && currentTab.value === 'users') {
      currentTab.value = 'ongoing'
    }
  }
)

// Lifecycle — Vue 2 uses created() which is equivalent to top-level script setup
getOngoingChats()
Bus.on('chat_channel_updated', chatChannelHandler)

if (props.socket) {
  props.socket.on(`${props.eventPrefix}-transfer_completed`, getOngoingChats)
}

onBeforeUnmount(() => {
  Bus.off('chat_channel_updated', chatChannelHandler)
  if (props.socket) {
    props.socket.off(`${props.eventPrefix}-transfer_completed`, getOngoingChats)
  }
})

// Make chatUserName available in template
const chatUserNameLocal = chatUserName
</script>

<style scoped>
/* Styles will be loaded from chat.css and chat-styles.css */
</style>
