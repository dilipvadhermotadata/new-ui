<template>
  <component :is="notificationHolder" />
  <portal v-if="initiated" to="chat-container">
    <ChatBox
      v-for="(chatRoom, index) in openedRooms"
      :key="chatRoom.id"
      :room="chatRoom"
      for-technician
      :transfer-timeout="transferTimeout"
      :right="chatBoxWidth * (index + 1) + aiPanelOffset"
      :disabled="!connected"
      :socket="socketIOClientContext.socket"
      :event-prefix="socketIOClientContext.eventPrefix"
      :default-unread-count="unreadCount[chatRoom.id]"
      :default-visible="chatRoom.defaultVisible"
      :default-messages="chatRoom.defaultMessages"
      :online-users="onlineUsers"
      :technician-options="technicianOptions"
      :owner="user"
      :chat-config="chatConfigContext.config"
      @on-reset-unread-count="onResetUnReadCount(chatRoom, $event || 0)"
      @on-minimize="onChatBoxMinimized(chatRoom)"
      @on-close="removeChatBoxRoom(chatRoom)"
    >
      <template v-if="!connected" #connection-error>
        <ConnectionError />
      </template>
    </ChatBox>
    <UsersList
      :disabled="!connected"
      :has-collaboration="isCollaborationAvailable"
      :can-support="chatEnabled"
      :online-users="availableUsers"
      :outgoing-online-users="onlineUsers"
      :exclude-ids="[user.id]"
      :socket="socketIOClientContext.socket"
      :event-prefix="socketIOClientContext.eventPrefix"
      :chat-config="chatConfigContext.config"
      :right="aiPanelOffset"
      @click="addChatBoxUser"
      @room-click="handleRoomClick($event)"
    >
      <template v-if="!connected" #connection-error>
        <ConnectionError />
      </template>
    </UsersList>
  </portal>
</template>

<script setup>
import {
  ref,
  computed,
  inject,
  watch,
  onMounted,
  onUnmounted,
  nextTick,
  h,
  resolveComponent,
} from 'vue'
import { useI18n } from '@/composables/useI18n'
import IntersectionWith from 'lodash/intersectionWith'
import IsEqual from 'lodash/isEqual'
import { useTechnicianComputed, useTechnicianMethods } from '@/state/technician/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import Bus from '@utils/emitter'
import UsersList from './chat-users-list.vue'
import ChatBox from './chat-box/chat-box.vue'
import ConnectionError from './connection-error.vue'
import {
  getRoomBetweenTechnicianApi,
  getChatRoomByIdApi,
  transformRoom,
  claimChatApi,
  tranferChatApi,
} from './chat-api'
import { notification as antNotification } from 'ant-design-vue'
import { useAiPanelMode } from '@/components/ai-chatbot/composables/useAiPanelMode'

const TRANSFER_TIME_OUT = 60000

defineOptions({
  name: 'CollaborationContainer',
})

// Use notification bound to the main app context so MButton/MIcon/useI18n work inside description
const [notification, notificationHolder] = antNotification.useNotification()

// Resolve once in setup() — resolveComponent only works in setup/render context
const MIcon = resolveComponent('MIcon')

const props = defineProps({
  maxChatBoxes: { type: Number, default: undefined },
  chatBoxWidth: { type: Number, default: 405 },
})

const { t } = useI18n()

// Inject contexts
// Vue 3 ChatProvider provides 'chatConfig' as a ref, but we need to match Vue 2 structure
const chatConfigRef = inject('chatConfig', ref({}))
const chatConfigContext = computed(() => ({
  config: chatConfigRef.value || {},
}))
const socketIOClientContextRef = inject('socketIOClientContext', null)

// Since socketIOClientContext is a computed ref, we need to access its value
const socketIOClientContext = computed(() => {
  return socketIOClientContextRef?.value || { socket: undefined, connected: false }
})

// Stores
const { user, isRtl } = useAuthComputed()
const { technicianOptions } = useTechnicianComputed()
const { initTechnicians } = useTechnicianMethods()
const { chatEnabled } = usePreferenceComputed()
// State
const isCollaborationAvailable = ref(false)
const onlineUsers = ref([])
const openedRooms = ref([])
const unreadCount = ref({})
const chatNotifications = ref([])
const connected = ref(true)
const maxAllowedChatBoxes = ref(
  props.maxChatBoxes || Math.max(1, Math.floor(window.innerWidth / props.chatBoxWidth) - 1)
)
// AI Panel Integration
const { isOpen: isAiOpen, isPanelMode: isAiPanelMode } = useAiPanelMode()
const aiPanelOffset = computed(() => {
  // Explicitly access vals to ensure reactivity
  const active = isAiOpen.value && isAiPanelMode.value
  // Chat boxes are right-anchored, and in RTL the panel opens on the left — shifting them
  // there just walks them off the panel's side for no reason.
  return active && !isRtl.value ? 450 : 0
})

const initiated = ref(false)

// Timer refs
let transferTimer = null
const transferTimeout = TRANSFER_TIME_OUT

// Computed
const availableUsers = computed(() => {
  const config = chatConfigContext.value.config || {}
  const configUserIds = config.userIds || []

  // Match Vue 2: IntersectionWith returns empty array if userIds is empty
  return IntersectionWith(onlineUsers.value, configUserIds, IsEqual)
})

// Methods
const handleChatChannelUpdate = (payload) => {
  const channel = transformRoom(payload)
  if (channel.status === 'pending') {
    return
  }
  if (channel.status === 'on_going' && channel.members.indexOf(user.value.id) >= 0) {
    if (channel && !channel.isCollaboration && channel.owner === user.value.id) {
      return
    }
    addChatByRoomId(channel.id, true)
    return
  }
  const openedRoomIds = openedRooms.value.map(({ id }) => id)
  const index = openedRoomIds.indexOf(payload.id)
  if (index >= 0) {
    openedRooms.value = [
      ...openedRooms.value.slice(0, index),
      channel,
      ...openedRooms.value.slice(index + 1),
    ]
  }
}

const buildContainer = () => {
  const isChatEnabled = chatEnabled?.value
  if (!isChatEnabled) {
    isCollaborationAvailable.value = false
    initiated.value = false
    return
  }

  // Access config - chatConfigContext is a computed that returns { config: ... }
  const chatConfig = chatConfigContext.value.config || {}

  // Match Vue 2: check if enabled is truthy (not just !== false)
  if (chatConfig.enabled) {
    // Match Vue 2: use truthy check for collaborationSupport
    isCollaborationAvailable.value = chatConfig.collaborationSupport
    init()

    nextTick(() => {
      // Match Vue 2 logic exactly
      if (isChatEnabled || chatConfig.collaborationSupport) {
        initiated.value = true
      }
    })
  } else {
    initiated.value = false
    isCollaborationAvailable.value = false
  }
}

const init = () => {
  if (socketIOClientContext.value.connected) {
    handleSocketConnected()
  }
  if (socketIOClientContext.value.socket) {
    const prefix = socketIOClientContext.value.eventPrefix || ''

    // Connection events
    socketIOClientContext.value.socket.on('connect', handleSocketConnected)

    socketIOClientContext.value.socket.on('connect_error', handleSocketDisconnected)

    // Chat events with prefix
    const events = [
      { name: 'live_user_updated', handler: handleLiveUserUpdated },
      { name: 'message_notification', handler: handleMessageNotification },
      { name: 'transfer_request', handler: initiateChatTransfer },
      { name: 'transfter_accepted', handler: handleAcceptedChat }, // Note: typo in event name
      { name: 'transfer_completed', handler: handleChatTransferCompleted },
    ]

    events.forEach(({ name, handler }) => {
      const eventName = `${prefix}-${name}`
      socketIOClientContext.value.socket.on(eventName, handler)
    })
  }
}

const handleSocketConnected = () => {
  connected.value = true
  if (socketIOClientContext.value?.socket) {
    const eventPrefix = socketIOClientContext.value.eventPrefix || ''
    const joinEvent = eventPrefix ? `${eventPrefix}-join` : 'join'
    socketIOClientContext.value.socket.emit(joinEvent, user.value)
  }
}

const handleSocketDisconnected = () => {
  connected.value = false
}

const handleLiveUserUpdated = (users) => {
  onlineUsers.value = users.map((i) => i.id)
}

const handleMessageNotification = (message) => {
  if (message.room && !message.room.isCollaboration && message.room.owner === user.value.id) {
    return
  }

  if (message.owner !== user.value.id && (message.members || []).indexOf(user.value.id) >= 0) {
    const openedRoomIds = openedRooms.value.map(({ id }) => id)

    if (openedRoomIds.indexOf(message.roomId) >= 0) {
      return
    }

    unreadCount.value = {
      ...unreadCount.value,
      [message.roomId]: 1,
    }
    addChatByRoomId(message.roomId, false)
  }
}

const initiateChatTransfer = (transferRequest) => {
  const isChatEnabled = chatEnabled?.value ?? true
  if (transferRequest.technician === user.value.id && isChatEnabled) {
    const technician = technicianOptions.value.find((tech) => tech.id === transferRequest.from)
    const key = `${transferRequest.room.id}-${transferRequest.technician}`
    chatNotifications.value = [...chatNotifications.value, key]

    let transferHandled = false
    notification.open({
      message: `${t('chat_transfer_request')}`,
      key,
      duration: 0,
      onClose: () => {
        if (!transferHandled) {
          rejectChatTransfer(transferRequest)
        }
      },
      description: () => {
        return h('div', { class: 'flex flex-col justify-center mt-2' }, [
          h(
            'div',
            {},
            t('new_chat_transfer_request', {
              technician: technician?.name,
              requester: transferRequest.room.user.name,
            })
          ),
          h('div', { class: 'mt-2' }, [
            h(
              'button',
              {
                class: 'chat-notif-btn chat-notif-btn--success mr-2',
                onClick: (e) => {
                  e.stopPropagation()
                  transferHandled = true
                  transferChat(transferRequest)
                },
              },
              [h(MIcon, { name: 'check', class: 'mr-1' }), t('approve')]
            ),
            h(
              'button',
              {
                class: 'chat-notif-btn chat-notif-btn--danger',
                onClick: (e) => {
                  e.stopPropagation()
                  transferHandled = true
                  rejectChatTransfer(transferRequest)
                },
              },
              [h(MIcon, { name: 'times', class: 'mr-1' }), t('reject')]
            ),
          ]),
        ])
      },
    })

    transferTimer = setTimeout(() => {
      notification.destroy(`${transferRequest.room.id}-${transferRequest.technician}`)
    }, TRANSFER_TIME_OUT)
  }
}

const transferChat = (transferRequest) => {
  const key = `${transferRequest.room.id}-${transferRequest.technician}`
  notification.destroy(key)
  chatNotifications.value = chatNotifications.value.filter((id) => id !== key)
  if (socketIOClientContext.value.socket) {
    socketIOClientContext.value.socket.emit(
      `${socketIOClientContext.value.eventPrefix}-transfter_accepted`,
      transferRequest
    )
  }
}

const rejectChatTransfer = (transferRequest) => {
  const key = `${transferRequest.room.id}-${transferRequest.technician}`
  notification.destroy(key)
  chatNotifications.value = chatNotifications.value.filter((id) => id !== key)
  if (socketIOClientContext.value.socket) {
    socketIOClientContext.value.socket.emit(
      `${socketIOClientContext.value.eventPrefix}-transfer_rejected`,
      transferRequest
    )
  }
}

const handleAcceptedChat = (transferRequest) => {
  if (transferRequest.from === user.value.id) {
    return tranferChatApi(transferRequest.room.id, transferRequest.technician).then((data) => {
      if (socketIOClientContext.value.socket) {
        socketIOClientContext.value.socket.emit(
          `${socketIOClientContext.value.eventPrefix}-transfer_completed`,
          {
            ...transferRequest,
            room: {
              ...transferRequest.room,
              members: [
                ...transferRequest.room.members.filter((id) => id !== transferRequest.from),
                transferRequest.technician,
              ],
            },
          }
        )
      }
    })
  }
}

const handleChatTransferCompleted = (transferRequest) => {
  if (transferRequest.technician === user.value.id) {
    addNewRoom(transferRequest.room)
  } else if (transferRequest.from === user.value.id) {
    if (socketIOClientContext.value.socket) {
      socketIOClientContext.value.socket.emit(
        `${socketIOClientContext.value.eventPrefix}-leave_room`,
        transferRequest.room
      )
    }
    removeChatBoxRoom(transferRequest.room)
  }
}

const addChatByRoomId = (roomId, defaultVisible) => {
  getChatRoomByIdApi(roomId).then((room) => {
    addNewRoom(room, defaultVisible)
  })
}

const addChatBoxUser = (userId) => {
  if (!userId || userId === 0) {
    return
  }

  if (userId === user.value.id) {
    return
  }

  getRoomBetweenTechnicianApi(user.value.id, userId)
    .then((room) => {
      if (!room) {
        return
      }

      if (room && room.id) {
        addNewRoom(room)
      }
    })
    .catch((error) => {})
}

const handleRoomClick = (room) => {
  // Direct pass-through to addNewRoom matching Vue 2
  addNewRoom(room)
}

const addNewRoom = (room, defaultVisible = true) => {
  const openedBoxIds = openedRooms.value.map((i) => i.id)
  let chatBoxUsers = [...openedRooms.value]

  // if the box is already visible and closed then open it
  const alreadyOpenedIndex = openedBoxIds.indexOf(room.id)
  if (alreadyOpenedIndex >= 0) {
    chatBoxUsers = [
      ...chatBoxUsers.slice(0, alreadyOpenedIndex),
      { ...chatBoxUsers[alreadyOpenedIndex], defaultVisible },
      ...chatBoxUsers.slice(alreadyOpenedIndex + 1),
    ]
  } else {
    chatBoxUsers = [...chatBoxUsers, { ...room, defaultVisible }]
  }

  // Handle max chat boxes - keep only the last N boxes
  if (chatBoxUsers.length > maxAllowedChatBoxes.value && maxAllowedChatBoxes.value > 0) {
    chatBoxUsers = [...chatBoxUsers.slice(chatBoxUsers.length - maxAllowedChatBoxes.value)]
  }

  openedRooms.value = chatBoxUsers
}

const onResetUnReadCount = (room, value) => {
  unreadCount.value = {
    ...unreadCount.value,
    [room.id]: value || 0,
  }
}

const removeChatBoxRoom = (room) => {
  openedRooms.value = openedRooms.value.filter((i) => i.id !== room.id)
}

const onChatBoxMinimized = (room) => {
  const i = openedRooms.value.map(({ id }) => id).indexOf(room.id)
  if (i >= 0) {
    openedRooms.value = [
      ...openedRooms.value.slice(0, i),
      { ...openedRooms.value[i], defaultVisible: false },
      ...openedRooms.value.slice(i + 1),
    ]
  }
}

const cleanNotification = (id) => {
  notification.destroy(id)
  chatNotifications.value = chatNotifications.value.filter((x) => x !== id)
}

const claimChat = (room) => {
  cleanNotification(room.id)
  return claimChatApi(room.id, user.value.id)
}

const chatRoomCreatedHandler = (payload) => {
  const transformed = transformRoom(payload)
  // if it is collaboration don't show notification
  if (transformed.isCollaboration) {
    return
  }
  const isChatEnabled = chatEnabled?.value ?? true
  if (!isChatEnabled) {
    return
  }
  if (payload.status !== 'pending') {
    cleanNotification(payload.id)
    return
  }
  if (chatNotifications.value.length >= 3) {
    const firstId = chatNotifications.value[0]
    cleanNotification(firstId)
  }
  chatNotifications.value = [...chatNotifications.value, payload.id]

  return notification.open({
    message: t('new_chat'),
    key: payload.id,
    duration: 0,
    description: () => {
      const tags = payload.contextList || []
      return h('div', { class: 'flex flex-col justify-center mt-2' }, [
        h('div', {}, t('new_chat_request', { user: payload.user.name })),
        ...(tags.length > 0
          ? [
              h('div', { class: 'flex flex-wrap flex-col min-w-0' }, [
                h('b', {}, t('chat_context')),
                h(
                  'ul',
                  { style: 'max-height:384px;overflow-y:auto;width:100%' },
                  tags.map((tag) => h('li', { key: tag }, tag))
                ),
              ]),
            ]
          : []),
        h('div', { class: 'mt-2' }, [
          h(
            'button',
            {
              class: 'chat-notif-btn chat-notif-btn--success',
              onClick: (e) => {
                e.stopPropagation()
                claimChat(payload)
              },
            },
            [h(MIcon, { name: 'check', class: 'mr-1' }), t('claim')]
          ),
        ]),
      ])
    },
  })
}

// Watch for config changes - watch the injected ref directly
watch(
  chatConfigRef,
  (newConfig) => {
    buildContainer()
  },
  { immediate: true, deep: true }
)

// Watch for chatEnabled preference changes
watch(
  () => chatEnabled?.value,
  () => {
    buildContainer()
  }
)

// Watch for socket availability
watch(
  () => socketIOClientContext.value?.socket,
  (newSocket, oldSocket) => {
    if (newSocket && !oldSocket) {
      init()
    }
  }
)

// Lifecycle
const logoutHandler = () => {
  chatNotifications.value.forEach((id) => {
    notification.destroy(id)
  })
}

onMounted(() => {
  // Don't force initiation - let buildContainer() control it
  // buildContainer() is called via watchers with immediate: true

  initTechnicians?.()
  Bus.on('auth:logout', logoutHandler)
  // Register once here, not in buildContainer() — deep watcher fires multiple times
  // causing handler accumulation → chatRoomCreatedHandler fires 3+ times per event
  // → chatNotifications fills with duplicates → cleanNotification closes popup immediately
  Bus.on('chat_channel_updated', handleChatChannelUpdate)
  Bus.on('chat_channel_updated', chatRoomCreatedHandler)
})

onUnmounted(() => {
  if (transferTimer) {
    clearTimeout(transferTimer)
  }

  Bus.off('auth:logout', logoutHandler)
  Bus.off('chat_channel_updated', handleChatChannelUpdate)
  Bus.off('chat_channel_updated', chatRoomCreatedHandler)

  if (socketIOClientContext.value.socket) {
    socketIOClientContext.value.socket.off(
      `${socketIOClientContext.value.eventPrefix}-transfer_request`,
      initiateChatTransfer
    )
    socketIOClientContext.value.socket.off(
      `${socketIOClientContext.value.eventPrefix}-transfter_accepted`,
      handleAcceptedChat
    )
    socketIOClientContext.value.socket.off(
      `${socketIOClientContext.value.eventPrefix}-transfer_completed`,
      handleChatTransferCompleted
    )
    socketIOClientContext.value.socket.off(
      `${socketIOClientContext.value.eventPrefix}-message_notification`,
      handleMessageNotification
    )
    socketIOClientContext.value.socket.off(
      `${socketIOClientContext.value.eventPrefix}-live_user_updated`,
      handleLiveUserUpdated
    )
    socketIOClientContext.value.socket.off('connect', handleSocketConnected)
    socketIOClientContext.value.socket.off('connect_error', handleSocketDisconnected)
    socketIOClientContext.value.socket.disconnect()
  }
})
</script>

<style>
.chat-notif-btn {
  padding: 4px 16px;
  font-weight: 500;
  border-radius: 6px;
  cursor: pointer;
  color: var(--page-bg);
  transition: all 0.3s ease;
}
.chat-notif-btn--success,
.chat-notif-btn--success:focus {
  background: var(--success-button-bg);
  border: 1px solid var(--success-button-bg);
  color: var(--page-bg);
}
.chat-notif-btn--success:hover {
  opacity: 0.9;
  transform: translateY(-1px);
  box-shadow: 0 2px 4px var(--success-button-hover-bg);
}
.chat-notif-btn--danger,
.chat-notif-btn--danger:focus {
  background: var(--error-button-bg);
  border: 1px solid var(--error-button-bg);
  color: var(--page-bg);
}
.chat-notif-btn--danger:hover {
  opacity: 0.9;
  transform: translateY(-1px);
  box-shadow: 0 2px 4px var(--error-button-hover-bg);
}
.chat-notif-btn:active {
  transform: translateY(0);
}
</style>
