<template>
  <div
    :style="{
      right: `${right || 0}px`,
      fontFamily: `${chatConfig.fontFamily}`,
      transition: 'right 0.3s ease-in-out',
    }"
    class="chat-box"
    :class="{ hidden: !isOpen }"
  >
    <div class="chat-header" @click="toggle">
      <div class="chat-header-container">
        <div class="chat-name">
          <div class="chat-name-span flex items-center">
            <FlotoUserAvatar
              v-if="room && loggedIn"
              :size="25"
              :avatar="chatHeader.avatar || 'user'"
              show-online-status
              :is-online="isOnline"
              class="mr-2 min-w-[25px]"
            />
            <div class="text-ellipsis">
              {{ chatHeader.name }}
            </div>
          </div>
        </div>
        <MBadge v-if="unreadCount > 0" :count="unreadCount" class="mr-1"> &nbsp; &nbsp; </MBadge>
      </div>
      <div class="chat-actions" @click.prevent="handleAction">
        <div v-if="canMinimize" @click.stop.prevent="toggle">
          <MIcon :name="`chevron-${isOpen ? 'down' : 'up'}`" />
        </div>
        <div @click="$emit('on-close')">
          <MIcon name="times" />
        </div>
      </div>
    </div>
    <slot v-if="isOpen" name="connection-error" />
    <div class="chat-area" :class="{ hidden: !isOpen }">
      <div class="message-container flex flex-1 flex-col min-h-0">
        <div class="flex flex-col min-h-0">
          <ChatMessages
            :key="chatMessagesKey"
            ref="chatBoxRef"
            :owner="owner"
            :socket="socket"
            :event-prefix="eventPrefix"
            :room="room"
            :chat-limit="chatLimit"
            :default-messages="defaultMessages"
            :chat-config="chatConfig"
            v-bind="
              room && room.isCollaboration
                ? {}
                : {
                    requester: room && room.user,
                  }
            "
          />
          <div v-if="isOnline" class="typing-animation-wrapper">
            <div class="typing-animation" :style="{ visibility: typerName ? 'visible' : 'hidden' }">
              <span class="dot"></span>
              <span class="dot"></span>
              <span class="dot"></span>
              <template v-if="typerName">
                {{ t('is_typing', { user: chatUserName(typerName, chatConfig) }) }}
              </template>
            </div>
          </div>
          <div v-else class="user-status">
            {{
              t('is_offline', {
                user: chatUserName(chatHeader.name, chatConfig),
              })
            }}
          </div>
          <div class="user-status">
            <div v-if="transferRemark">
              {{ transferRemark }}
            </div>
            <slot name="remark" />
          </div>
        </div>
      </div>
      <Compose
        :disabled="disabled"
        :has-file="Boolean(uploadedFile)"
        @send-message="sendMessage"
        @start-typing="onStartTyping"
        @stop-typing="onStopTyping"
      />
      <div v-if="uploadedFile" class="flex file-item items-center">
        <div class="flex-1 min-w-0 text-ellipsis">
          <MIcon name="file-alt" class="mr-1" />
          {{ uploadedFile.realName || uploadedFile.name }}
        </div>
        <MIcon name="times" class="cursor-pointer" @click="uploadedFile = null" />
      </div>
      <div v-if="shouldShowActions" class="flex justify-between px-2 py-1 pr-6 chat-actions">
        <div class="box">
          <MTooltip>
            <template #trigger="{ toggle: showTooltip }">
              <FlotoAttachment
                :show-upload-list="false"
                :max-files="1"
                :use-public-api="!(isPortalLogin() && loggedIn)"
                @change="handleFileUploaded"
              >
                <MButton
                  variant="transparent"
                  :shadow="false"
                  shape="circle"
                  @mouseenter="showTooltip"
                  @mouseleave="showTooltip"
                >
                  <MIcon name="paperclip" />
                </MButton>
              </FlotoAttachment>
            </template>
            {{ t('attach_file', 2) }}
          </MTooltip>
        </div>
        <template v-if="room && !room.isCollaboration && !isPortalLogin()">
          <div class="box">
            <MTooltip>
              <template #trigger>
                <FlotoTechnicianPicker
                  :include-ids="includedTechnicians"
                  @update:model-value="handleTransferChat"
                  @selected="handleTransferChat"
                >
                  <template #trigger="{ toggle: openDropdown }">
                    <MButton
                      variant="transparent"
                      :shadow="false"
                      shape="circle"
                      @click.prevent="openDropdown"
                    >
                      <MIcon name="user-plus" />
                    </MButton>
                  </template>
                </FlotoTechnicianPicker>
              </template>
              {{ t('transfer_chat') }}
            </MTooltip>
          </div>
          <div class="box">
            <MTooltip>
              <template #trigger="{ toggle: showTooltip }">
                <MButton
                  variant="transparent"
                  :shadow="false"
                  shape="circle"
                  @mouseenter="showTooltip"
                  @mouseleave="showTooltip"
                  @click.prevent="handleShowCreateRequestForm"
                >
                  <MIcon name="ticket-alt" />
                </MButton>
              </template>
              {{ t('create_request') }}
            </MTooltip>
          </div>
          <div class="box">
            <MTooltip>
              <template #trigger="{ toggle: showTooltip }">
                <MButton
                  variant="transparent"
                  :shadow="false"
                  shape="circle"
                  @click.prevent="handleAction({ key: 'close' })"
                  @mouseenter="showTooltip"
                  @mouseleave="showTooltip"
                >
                  <MIcon name="times" />
                </MButton>
              </template>
              {{ t('close') }}
            </MTooltip>
          </div>
        </template>
      </div>
    </div>
    <FlotoDrawerForm
      v-if="room && !room.isCollaboration && !isPortalLogin()"
      :open="showCreateRequestDrawer"
      width="65%"
      @cancel="showCreateRequestDrawer = false"
      @submit="handleCreateRequest"
    >
      <template #header>
        {{ t('create_request') }}
      </template>
      <TicketForm
        :value="requestFormData"
        :module-name="constants.REQUEST"
        :processing="processing"
        :with-submit="false"
        @templateSelected="handleTemplateSelected"
        @change="handleChangeCreatingResource"
      />
      <template #actions="{ hide, submit }">
        <MButton outline class="mr-2" :loading="processing" @click="submit">
          {{ t('create_request') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Flatten from 'lodash/flatten'
import ChatMessages from './chat-messages.vue'
import Compose from './compose.vue'
import TicketForm from '@modules/ticket/components/ticket-form.vue'
import { createApi } from '@modules/ticket/ticket-api'
import { chatUserName } from '../utils'
import { useAuthComputed } from '@/state/auth'
import { useSourceComputed } from '@/state/source/helpers'
import { createMessageApi, getChatSupportedUsersApi, updateChatRoomApi } from '../chat-api'
import { getUsersPublicApi } from '@modules/users/users-api'
import Bus from '@utils/emitter'
import { isPortalLogin } from '@utils/auth'
import datetime from '@/filters/datetime'
import constants from '@/constants'

defineOptions({
  name: 'ChatBox',
})

const props = defineProps({
  room: {
    type: Object,
    default: undefined,
  },
  forTechnician: {
    type: Boolean,
    default: false,
  },
  transferTimeout: {
    type: Number,
    default: 0,
  },
  right: {
    type: Number,
    default: 0,
  },
  socket: {
    type: Object,
    required: true,
  },
  eventPrefix: {
    type: String,
    default: '',
  },
  defaultUnreadCount: {
    type: Number,
    default: 0,
  },
  defaultVisible: {
    type: Boolean,
    default: false,
  },
  defaultMessages: {
    type: Array,
    default: () => [],
  },
  onlineUsers: {
    type: Array,
    default: () => [],
  },
  technicianOptions: {
    type: Array,
    default: () => [],
  },
  owner: {
    type: Object,
    required: true,
  },
  chatConfig: {
    type: Object,
    default: () => ({}),
  },
  canMinimize: {
    type: Boolean,
    default: true,
  },
  createMessageFn: {
    type: Function,
    default: undefined,
  },
  chatLimit: {
    type: Number,
    default: 50,
  },
})

const { user, loggedIn } = useAuthComputed()
const { sourceOptions } = useSourceComputed()
const emit = defineEmits(['on-reset-unread-count', 'on-minimize', 'on-close'])

const { t } = useI18n()

// State
const showCreateRequestDrawer = ref(false)
const requestFormData = ref({})
const processing = ref(false)
const isOpen = ref(props.defaultVisible)
const unreadCount = ref(props.defaultUnreadCount)
const typerName = ref(false)
const uploadedFile = ref(null)
const transferRemark = ref(null)
const chatMessagesKey = ref(1)
const chatSupportedUserIds = ref([])
const resolvedUsers = ref({})
// disabled is internal state (not a prop) — matches Vue 2 data()
const disabled = ref(
  props.room
    ? props.room.status &&
        ['on_going', 'pending'].indexOf(props.room.status) === -1 &&
        !props.room.isCollaboration
    : false
)

// Timer refs for transfer
let transferTimer = null

// Refs
const chatBoxRef = ref(null)

// Computed
const chatOwner = computed(() => {
  if (!loggedIn.value) {
    return props.room?.user
  }
  return user.value
})

const chatHeader = computed(() => {
  const room = props.room
  if (!room) {
    return { name: t('support_channel') }
  }
  if (!loggedIn.value) {
    return { name: t('support_channel') }
  }
  const users = (room.members || []).filter((m) => m !== props.owner.id)
  if (users.length <= 0) {
    return { name: t('support_channel') }
  }
  if (users.length === 1) {
    const otherId = users[0]
    const technician = (props.technicianOptions || []).find((tech) => tech.id === otherId)
    if (technician) {
      return {
        ...technician,
        name: chatUserName(technician.name, props.chatConfig),
      }
    }
    const resolved = resolvedUsers.value[otherId]
    if (resolved) {
      return {
        ...resolved,
        name: chatUserName(resolved.name, props.chatConfig),
      }
    }
    // Only fall back to room.user when the other party IS the room owner (requester);
    // otherwise the other party is a technician we still need to resolve.
    if (room.user && otherId === room.user.id) {
      return {
        ...room.user,
        name: chatUserName(room.user.name, props.chatConfig),
      }
    }
    return { name: chatUserName(t('technician', 1), props.chatConfig) }
  }
  return { name: `${users.length} ${t('technician', 2)}` }
})

const resolveUnknownMembers = () => {
  const room = props.room
  // Guests never render the resolved name/avatar (chatHeader returns support_channel).
  if (!room || !loggedIn.value) return
  const otherIds = (room.members || []).filter((m) => m !== props.owner.id)
  const missing = otherIds.filter((id) => {
    if (id == null) return false
    if (resolvedUsers.value[id]) return false
    if ((props.technicianOptions || []).some((tech) => tech.id === id)) return false
    if (room.user && room.user.id === id) return false
    return true
  })
  if (!missing.length) return
  getUsersPublicApi('technician', { ids: missing }, undefined, missing.length, 0)
    .then(({ items }) => {
      const next = { ...resolvedUsers.value }
      ;(items || []).forEach((item) => {
        if (item && item.id != null) {
          next[item.id] = item
        }
      })
      resolvedUsers.value = next
    })
    .catch(() => {})
}

const isOnline = computed(() => {
  const room = props.room
  if (room) {
    const otherUsers = (room.members || []).filter((m) => m !== props.owner.id)
    if (otherUsers.length <= 0) {
      return true
    }
    // Match Vue 2: check first user only
    return props.onlineUsers.indexOf(otherUsers[0]) >= 0
  }
  return true
})

const includedTechnicians = computed(() => {
  const onlineUsers = props.onlineUsers
  const currentUser = chatOwner.value
  const supportedIds = chatSupportedUserIds.value
  return onlineUsers.filter(
    (id) => id !== currentUser?.id && supportedIds.indexOf(id) >= 0 && id !== props.room?.user?.id
  )
})

const shouldShowActions = computed(() => {
  if (disabled.value && !loggedIn.value) {
    return false
  }
  const room = props.room
  if (!room) {
    return true
  }
  if (room.isCollaboration) {
    return true
  }
  if (['on_going', 'pending'].indexOf(room.status) >= 0) {
    return true
  }
  return false
})

// Methods
const toggle = () => {
  isOpen.value = !isOpen.value

  if (isOpen.value) {
    resetUnreadCount()
    nextTick(() => {
      chatBoxRef.value?.scrollToBottom?.()
    })
  } else {
    emit('on-minimize')
  }
}

const handleAction = (action) => {
  if (action.key === 'close') {
    const roomId = props.room.id
    updateChatRoomApi(props.room.id, { status: 'completed' }).then(() => {
      props.socket.emit(`${props.eventPrefix}-chat_closed`, {
        roomId,
        from: (user.value || {}).id,
      })
    })
  }
}

const resetUnreadCount = () => {
  unreadCount.value = 0
  emit('on-reset-unread-count')
}

const sendMessage = (message, fileAttachments) => {
  onStopTyping()

  const buildSocketPayload = (data) => ({
    id: data.id,
    message: data.message,
    fileAttachments: data.fileAttachments || [],
    roomId: props.room.id,
    room: props.room,
    members: props.room.members,
    owner: props.owner.id,
    ownerName: props.owner.name,
    date: data.date,
  })

  const reflectLocally = (data) => {
    chatBoxRef.value?.addMessage?.(buildSocketPayload(data))
  }

  // Support createMessageFn prop (used by human-support-channel for initial message)
  if (props.createMessageFn) {
    return props.createMessageFn(message, fileAttachments).then((data) => {
      uploadedFile.value = null
      reflectLocally(data)
      props.socket.emit(`${props.eventPrefix}-message`, buildSocketPayload(data))
    })
  }

  createMessageApi(props.room.id, message, fileAttachments).then((data) => {
    uploadedFile.value = null
    reflectLocally(data)
    props.socket.emit(`${props.eventPrefix}-message`, buildSocketPayload(data))
  })
}

const onStartTyping = () => {
  if (props.socket) {
    props.socket.emit(`${props.eventPrefix}-start_typing`, {
      roomId: props.room.id,
      userId: props.owner.id,
      name: props.owner.name,
    })
  }
}

const onStopTyping = () => {
  if (props.socket) {
    props.socket.emit(`${props.eventPrefix}-stop_typing`, {
      roomId: props.room.id,
      userId: props.owner.id,
      name: props.owner.name,
    })
  }
}

const handleFileUploaded = (event) => {
  sendMessage(undefined, event)
}

let lastTransferTargetId = null
const handleTransferChat = (technician) => {
  if (!props.socket) return
  const technicianId =
    technician && typeof technician === 'object'
      ? technician.id || technician.key || technician.value
      : technician
  if (!technicianId) return
  // Both @update:model-value and @selected fire — guard against duplicate emits.
  if (lastTransferTargetId === technicianId) return
  lastTransferTargetId = technicianId

  props.socket.emit(`${props.eventPrefix}-transfer_request`, {
    room: props.room,
    technician: technicianId,
    from: chatOwner.value?.id,
  })
  if (transferTimer) clearTimeout(transferTimer)
  transferTimer = setTimeout(() => {
    transferRemark.value = t('chat_transfer_timeout')
    lastTransferTargetId = null
  }, props.transferTimeout)
}

const handleTemplateSelected = (template) => {
  if (!Object.keys(template).length) {
    requestFormData.value = {}
  }
}

const handleChangeCreatingResource = (data) => {
  requestFormData.value = {
    ...requestFormData.value,
    ...data,
  }
}

const handleShowCreateRequestForm = () => {
  const messages = chatBoxRef.value?.getMessages?.() || []
  const roomUser = props.room?.user
  if (!roomUser) return
  const users = {
    [roomUser.id]: roomUser.name,
  }
  props.technicianOptions.forEach((tech) => (users[tech.id] = tech.name))
  const description = messages
    .filter((m) => m.message)
    .map(
      (m) =>
        `<p>${m.ownerName} ${t('at')} ${datetime(m.date, 'DD/MM/YYYY hh:mm A')}: ${m.message}</p>`
    )
    .join('')
  const files = Flatten(
    messages.filter((m) => (m.fileAttachments || []).length).map((m) => m.fileAttachments)
  )
  requestFormData.value = {
    description,
    requester: roomUser.name,
    requesterId: roomUser.id,
    fileAttachments: files,
  }
  showCreateRequestDrawer.value = true
}

const handleCreateRequest = () => {
  processing.value = true
  const sourceOption = (sourceOptions.value || []).find((s) => s.systemName === 'chat')
  const formData = {
    ...requestFormData.value,
    ...(sourceOption ? { sourceId: sourceOption.key } : {}),
  }
  Promise.resolve()
    .then(() => createApi(constants.REQUEST, formData))
    .then(() => {
      showCreateRequestDrawer.value = false
    })
    .catch(() => {})
    .finally(() => {
      processing.value = false
    })
}

const handleStartTyping = (event) => {
  if (event.roomId === props.room?.id && event.userId !== props.owner.id) {
    typerName.value = event.name
  }
}

const handleStopTyping = (event) => {
  if (event.roomId === props.room?.id && event.userId !== props.owner.id) {
    typerName.value = false
  }
}

const onMessageReceived = (message) => {
  if (props.room && props.room.id === message.roomId && message.owner !== chatOwner.value?.id) {
    if (!isOpen.value) {
      unreadCount.value += 1
    }
  }
}

const handleChatClosed = (event) => {
  if (props.room && props.room.id === event.roomId && !loggedIn.value) {
    disabled.value = true
  }
}

const handleRoomUpdate = (room) => {
  if (
    ['pending', 'on_going'].indexOf(room.status) === -1 &&
    props.room &&
    props.room.id === room.id
  ) {
    disabled.value = true
  }
}

const handleRejectedChat = (transferRequest) => {
  if (transferRequest.room.id !== props.room?.id) {
    return
  }
  if (transferRequest.from !== chatOwner.value?.id) {
    return
  }
  const technician = props.technicianOptions.find((tech) => tech.id === transferRequest.technician)
  if (technician) {
    transferRemark.value = t('chat_transfer_rejected', {
      technician: technician.name,
    })
  }
}

const getChatSupportedUsers = () => {
  getChatSupportedUsersApi().then((data) => {
    chatSupportedUserIds.value = data.map(({ id }) => id)
  })
}

const bindSocketEvents = () => {
  if (!props.socket) return
  props.socket.on(`${props.eventPrefix}-message`, onMessageReceived)
  props.socket.on(`${props.eventPrefix}-start_typing`, handleStartTyping)
  props.socket.on(`${props.eventPrefix}-chat_closed`, handleChatClosed)
  props.socket.on(`${props.eventPrefix}-stop_typing`, handleStopTyping)
}

// Watchers
watch(
  () => props.room,
  (newValue, oldValue) => {
    if (newValue && newValue.id) {
      if (!oldValue || (oldValue && oldValue.id !== newValue.id)) {
        props.socket.emit(`${props.eventPrefix}-create_room`, {
          roomId: newValue.id,
        })
        bindSocketEvents()
        chatMessagesKey.value++
      }
      resolveUnknownMembers()
    }
  },
  { deep: true }
)

watch(
  () => props.technicianOptions,
  () => {
    resolveUnknownMembers()
  }
)

watch(
  () => props.socket?.connected,
  (newValue, oldValue) => {
    if (newValue && !oldValue && props.room && props.room.id) {
      props.socket.emit(`${props.eventPrefix}-create_room`, {
        roomId: props.room.id,
      })
      bindSocketEvents()
      chatMessagesKey.value++
    }
  }
)

watch(isOpen, (newValue, oldValue) => {
  if (newValue !== oldValue && newValue && props.room) {
    resetUnreadCount()
  }
})

// Lifecycle
onMounted(() => {
  if (props.room) {
    props.socket.emit(`${props.eventPrefix}-create_room`, {
      roomId: props.room.id,
    })
    props.socket.on(`${props.eventPrefix}-transfer_rejected`, handleRejectedChat)
    bindSocketEvents()
    if (props.room && !props.room.isCollaboration && !isPortalLogin()) {
      getChatSupportedUsers()
    }
    resolveUnknownMembers()
  }
  Bus.on('chat_channel_updated', handleRoomUpdate)
})

onUnmounted(() => {
  if (transferTimer) {
    clearTimeout(transferTimer)
  }
  if (props.socket) {
    props.socket.off(`${props.eventPrefix}-message`, onMessageReceived)
    props.socket.off(`${props.eventPrefix}-start_typing`, handleStartTyping)
    props.socket.off(`${props.eventPrefix}-chat_closed`, handleChatClosed)
    props.socket.off(`${props.eventPrefix}-stop_typing`, handleStopTyping)
    props.socket.off(`${props.eventPrefix}-transfer_rejected`, handleRejectedChat)
  }
  Bus.off('chat_channel_updated', handleRoomUpdate)
})
</script>

<style scoped>
/* Additional scoped styles - main styles in chat.css */
.file-item {
  padding: 8px 12px;
  background: var(--neutral-lightest);
  border-radius: 4px;
  margin: 8px 12px;
}

.chat-actions .box {
  display: flex;
  align-items: center;
}
</style>
