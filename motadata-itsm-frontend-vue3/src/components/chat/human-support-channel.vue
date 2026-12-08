<template>
  <portal
    v-if="isSupportChannelActive && initiated && hasChatSupportedModulesInLicense"
    to="chat-container"
  >
    <div
      v-if="!showChatBox"
      class="chat-trigger flex items-center justify-center"
      @click="handleShowBox"
    >
      <img
        loading="lazy"
        v-if="chatConfig.chatLogo !== undefined && chatConfig.chatLogo.length"
        :src="chatConfig.chatLogoSrc"
        height="50"
        width="50"
        class="rounded-full"
      />
      <MBadge v-else :count="unreadCount" class="flex items-center justify-center">
        <MIcon name="comments-alt" size="2x" />
      </MBadge>
    </div>
    <ChatBox
      v-else
      :room="channel"
      :socket="socket"
      :event-prefix="eventPrefix"
      :default-unread-count="0"
      default-visible
      :can-minimize="false"
      :default-messages="[]"
      :online-users="onlineUsers"
      :owner="chatOwner"
      v-bind="
        channel
          ? {}
          : {
              createMessageFn,
            }
      "
      :chat-config="chatConfig"
      :technician-options="technicianOptions"
      @on-minimize="showChatBox = false"
      @on-close="handleCloseChatBox"
    >
      <template v-if="!connected" #connection-error>
        <ConnectionError />
      </template>
      <template #remark>
        <template v-if="message && loggedIn">
          {{ message }}
          <a
            v-if="(channel || {}).status === 'missed' || (channel || {}).status === 'completed'"
            class="cursor-pointer"
            @click="handleRestartConversation"
          >
            <br />
            {{ t('click_here_to_start_new_conversation') }}
          </a>
        </template>
        <template v-if="!loggedIn && isChatClosedByTechnician">
          <FlotoAnchorLink class="cursor-pointer" @click="handleRestartConversation">
            <br />
            {{ t('click_here_to_start_new_conversation') }}
          </FlotoAnchorLink>
        </template>
      </template>
    </ChatBox>
  </portal>
</template>

<script setup>
import { ref, computed, inject, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import io from 'socket.io-client'
import Bus from '@utils/emitter'
import { useTechnicianComputed, useTechnicianMethods } from '@/state/technician/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { useOrganizationComputed } from '@/state/organization/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import {
  getRequesterChatChannelApi,
  getGuestUserChatChannelApi,
  createRequesterChatChannelApi,
  createMessageApi,
  transformRoom,
} from './chat-api'
import ChatBox from './chat-box/chat-box.vue'
import ConnectionError from './connection-error.vue'
import { chatUserName } from './utils'
import constants from '@/constants'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/components/chat/human-support-channel.vue
// Changes: Converted to Composition API, updated state management to Pinia

defineOptions({
  name: 'HumanSupportChannel',
})

const props = defineProps({
  chatBoxWidth: { type: Number, default: 305 },
  socketPath: { type: String, required: true },
  guestUserChannel: {
    type: Object,
    default() {
      return {}
    },
  },
})

const { t } = useI18n()

// Inject context - directly inject the config ref
const chatConfig = inject('chatConfig', ref({}))

// Stores
const { loggedIn, user, accessToken } = useAuthComputed()
const { technicianOptions: technicianOptionsRef } = useTechnicianComputed()
const { initTechnicians } = useTechnicianMethods()
const { multiTenantEnvironment } = useOrganizationComputed()
const { availableModules } = useLicenseComputed()

// State
const isSupportChannelActive = ref(false)
const connected = ref(true)
const socket = ref(null)
const initiated = ref(false)
const channel = ref(undefined)
const showChatBox = ref(false)
const message = ref(null)
const welcomeMessage = ref(null)
const onlineUsers = ref([])
const unreadCount = ref(0)
const isChatClosedByTechnician = ref(false)

// Computed
const technicianOptions = computed(() => technicianOptionsRef.value || [])
// multiTenantEnvironment is already available from useOrganizationComputed()

const eventPrefix = computed(() => {
  return multiTenantEnvironment.value ? window.location.host : ''
})

const hasChatSupportedModulesInLicense = computed(() => {
  const modules = availableModules.value || []
  const hasModules = modules.indexOf(constants.REQUEST) >= 0 && modules.indexOf(constants.CHAT) >= 0

  return hasModules
})

const chatOwner = computed(() => {
  if (!loggedIn.value) {
    return {
      ...props.guestUserChannel.user,
      name: chatUserName(props.guestUserChannel.user.name, chatConfig.value),
    }
  }
  return {
    ...user.value,
    name: chatUserName(user.value.name, chatConfig.value),
  }
})

const aiBotSupport = computed(() => {
  return chatConfig.value?.botSupport
})

// Methods
const handleRestartConversation = () => {
  if (aiBotSupport.value) {
    Bus.emit('app:missed-chat')
  } else {
    handleCloseChatBox()
    nextTick(() => {
      handleShowBox()
    })
  }
}

const handleChatTransfered = () => {
  getCurrentChannel()
}

const handleShowBox = () => {
  unreadCount.value = 0
  showChatBox.value = true
}

const handleChatClosed = () => {
  if (!loggedIn.value) {
    isChatClosedByTechnician.value = true
  }
}

const roomUpdatedHandler = (payload) => {
  if (!channel.value) {
    // Channel not loaded yet when event arrived — re-fetch to pick up technician assignment
    getCurrentChannel()
    return
  }
  if (channel.value.id !== payload.id) {
    return
  }
  channel.value = transformRoom(payload)
  const config = chatConfig.value
  if (channel.value.status === 'completed') {
    message.value = t('chat_completed')
  } else if (channel.value.status === 'on_going') {
    const user = technicianOptions.value.find((tech) => payload.technicianId[0] === tech.id) || {}
    user.name = chatUserName(user.name, chatConfig.value)
    message.value = t('you_are_chatting', { user: user.name })
  } else if (channel.value.status === 'missed') {
    message.value = config.missedMessage
  }
}

const buildContainer = () => {
  const config = chatConfig.value

  if (config.enabled) {
    isSupportChannelActive.value = true
    message.value = config.welcomeMessage
    welcomeMessage.value = config.welcomeMessage
    init()
    setTimeout(() => {
      initiated.value = true
      getCurrentChannel()
    })
  } else {
    isSupportChannelActive.value = false
  }
}

const init = () => {
  // Guard: chatConfig deep watcher fires multiple times — prevent duplicate sockets
  if (socket.value) return

  const isGuestUser = !loggedIn.value

  // Token not ready yet (auth.init() still running) — accessToken watcher retries
  if (!isGuestUser && !accessToken.value) return

  const query = {
    ...(isGuestUser
      ? {
          id: props.guestUserChannel?.owner,
          name: props.guestUserChannel?.user?.name,
          isGuestUser: true,
        }
      : {
          id: user.value.id,
          name: user.value.name,
        }),
    isRequester: true,
    useDomainEventPrefix: multiTenantEnvironment.value,
    eventPrefix: multiTenantEnvironment.value ? window.location.host : '',
  }

  const URL = window.location.origin
  socket.value = io(URL, {
    path: `${import.meta.env.VITE_API_BASE_PATH || '/api'}${props.socketPath}`,
    transports: ['websocket'],
    query,
    ...(!isGuestUser && { auth: (cb) => cb({ token: accessToken.value }) }),
  })

  socket.value.on('connect', handleSocketConnected)
  socket.value.on('disconnect', handleSocketDisconnected)
  socket.value.on('connect_error', handleSocketDisconnected)
  socket.value.on(`${eventPrefix.value}-live_user_updated`, handleLiveUserUpdate)
  socket.value.on(`${eventPrefix.value}-message_notification`, handleMessageNotification)
  socket.value.on(`${eventPrefix.value}-transfer_completed`, handleChatTransfered)
  socket.value.on(`${eventPrefix.value}-chat_closed`, handleChatClosed)
}

const handleMessageNotification = (messageData) => {
  const currentUser = !loggedIn.value ? props.guestUserChannel.user : user.value
  const room = channel.value

  const isForThisUser =
    messageData.owner !== currentUser.id && (messageData.members || []).indexOf(currentUser.id) >= 0

  if (!isForThisUser || showChatBox.value) return

  // Count if room matches OR channel not yet loaded (race: transfer_completed → getCurrentChannel async)
  if (!room || room.id === messageData.roomId) {
    unreadCount.value += 1
  }
}

const handleLiveUserUpdate = (users) => {
  onlineUsers.value = users.map((i) => i.id)
}

const handleSocketDisconnected = (e) => {
  connected.value = false
}

const handleSocketConnected = () => {
  connected.value = true
  socket.value.emit(`${eventPrefix.value}-join`, user.value)
}

const createChannel = () => {
  return createRequesterChatChannelApi(user.value.id)
}

const getCurrentChannel = () => {
  if (!loggedIn.value) {
    return getGuestUserChatChannelApi(props.guestUserChannel.owner).then((data) => {
      channel.value = data
      if (channel.value.status === 'on_going') {
        const user = data.user
        user.name = chatUserName(user.name, chatConfig.value)
        message.value = t('you_are_chatting', { user: user.name })
      } else if (channel.value.status === 'pending') {
        message.value = welcomeMessage.value
      }
      return data
    })
  } else {
    return getRequesterChatChannelApi().then((data) => {
      channel.value = data
      if (channel.value.status === 'on_going') {
        const user =
          technicianOptions.value.find(
            (t) => data.members.filter((m) => m !== data.owner)[0] === t.id
          ) || {}
        user.name = chatUserName(user.name, chatConfig.value)
        message.value = t('you_are_chatting', { user: user.name })
      } else if (channel.value.status === 'pending') {
        message.value = welcomeMessage.value
      }
      return data
    })
  }
}

const createMessageFn = (msgContent, fileAttachments) => {
  return createChannel().then((newChannel) => {
    channel.value = newChannel
    return createMessageApi(newChannel.id, msgContent, fileAttachments)
  })
}

const handleCloseChatBox = () => {
  if (channel.value && ['pending', 'on_going'].indexOf(channel.value.status) === -1) {
    channel.value = undefined
    message.value = welcomeMessage.value
  }
  showChatBox.value = false
}

// Watch chatConfig like Vue 2 watches chatConfigContext.config with immediate: true
// This ensures buildContainer runs when config arrives from async API call
watch(
  chatConfig,
  () => {
    buildContainer()
  },
  { immediate: true, deep: true }
)

// Retry init() if token wasn't ready when chatConfig first fired
watch(accessToken, (token) => {
  if (token && isSupportChannelActive.value && !socket.value) {
    init()
  }
})

// Lifecycle
onMounted(() => {
  initTechnicians?.()
  Bus.on('chat_channel_updated', roomUpdatedHandler)
  // If we have a guest user channel passed as prop (from transfer), show the chat box
  if (props.guestUserChannel && props.guestUserChannel.status) {
    setTimeout(() => {
      showChatBox.value = true
    }, 1000)
  }
})

onUnmounted(() => {
  if (socket.value) {
    socket.value.off('connect', handleSocketConnected)
    socket.value.off('disconnect', handleSocketDisconnected)
    socket.value.off('connect_error', handleSocketDisconnected)
    socket.value.off(`${eventPrefix.value}-live_user_updated`, handleLiveUserUpdate)
    socket.value.off(`${eventPrefix.value}-message_notification`, handleMessageNotification)
    socket.value.off(`${eventPrefix.value}-transfer_completed`, handleChatTransfered)
    socket.value.off(`${eventPrefix.value}-chat_closed`, handleChatClosed)
    socket.value.disconnect()
  }

  Bus.off('chat_channel_updated', roomUpdatedHandler)
})

// Expose methods for parent component
defineExpose({
  handleShowBox,
  handleCloseChatBox,
})
</script>

<style scoped>
.chat-trigger {
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 60px;
  height: 60px;
  background: var(--primary-color);
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  color: var(--primary-contrast-text);
}

.chat-trigger:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}
</style>
