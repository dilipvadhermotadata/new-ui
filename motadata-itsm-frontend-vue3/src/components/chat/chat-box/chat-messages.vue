<template>
  <div ref="messagesContainer" class="scroll-wrapper" @scroll="handleMessagesScroll">
    <div class="users-container">
      <div v-if="loadingHistory" class="history-loader">
        <MIcon name="spinner-third" class="fa-spin" size="lg" />
      </div>
      <template v-if="(messages || []).length">
        <Message
          v-for="message in messages"
          :key="message.id"
          :message="message"
          :attachments="message.fileAttachments"
          :sender-id="message.owner"
          :participant="owner"
          :requester="requester"
          :is-my-message="
            !isPortalLogin && message.owner === -93101
              ? true
              : !loggedIn && message.owner === 3
                ? true
                : message.owner === owner.id
          "
          :date="message.date"
          :chat-config="chatConfig"
        />
      </template>
      <div v-if="!loadingHistory && showNoData && (messages || []).length <= 0">
        <FlotoNoData size="small" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import Reverse from 'lodash/reverse'
import UniqBy from 'lodash/uniqBy'
import { useAuthComputed } from '@/state/auth/helpers'
import { getChatHistoryApi } from '../chat-api'
import Message from './message.vue'

defineOptions({
  name: 'ChatMessages',
})

const props = defineProps({
  room: { type: Object, default: undefined },
  chatLimit: { type: Number, default: 50 },
  owner: { type: Object, required: true },
  requester: { type: Object, default: undefined },
  socket: { type: Object, default: undefined },
  eventPrefix: { type: String, default: '' },
  defaultMessages: {
    type: Array,
    default: () => [],
  },
  showNoData: { type: Boolean, default: false },
  chatConfig: {
    type: Object,
    default: () => ({}),
  },
})

const { loggedIn, isPortalLogin } = useAuthComputed()

// Non-reactive instance data
let messageBoxScrollPosition = 0

// State — match Vue 2 data() exactly
const loadingHistory = ref(false)
const messages = ref(props.defaultMessages || [])
const lastOffset = ref(0)
const hasMoreMessages = ref(true)
const messagesContainer = ref(null)

// Methods — match Vue 2 exactly
const getMessages = () => {
  return messages.value
}

const handleMessagesScroll = (e) => {
  if (e.target.scrollTop === 0) {
    getChatHistory(lastOffset.value, props.chatLimit)
  }
}

const getChatHistory = (offset, limit) => {
  if (!hasMoreMessages.value || loadingHistory.value) {
    return
  }
  loadingHistory.value = true
  saveMessageBoxScrollPosition(offset / limit || 1)
  getChatHistoryApi(props.room.id, offset, limit).then((data) => {
    const orderedMessages = Reverse(data.messages)
    messages.value = UniqBy([...orderedMessages, ...messages.value], 'id')
    loadingHistory.value = false
    lastOffset.value = offset + limit
    hasMoreMessages.value = data.total > offset + limit
    nextTick(() => {
      // if first time loading we scroll to bottom
      if (offset === 0) {
        resetScrollToBottom()
      } else {
        restoreMessageBoxScrollPosition()
      }
    })
  })
}

const resetScrollToBottom = () => {
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

const saveMessageBoxScrollPosition = (pageNo) => {
  messageBoxScrollPosition = messagesContainer.value.scrollHeight / pageNo
}

const restoreMessageBoxScrollPosition = () => {
  messagesContainer.value.scrollTop = messageBoxScrollPosition
}

// Socket message handler
const onSocketMessage = (message) => {
  if (props.room && props.room.id === message.roomId) {
    messages.value = UniqBy([...messages.value, message], 'id')
    nextTick(() => resetScrollToBottom())
  }
}

// Optimistic local append (used by chat-box on send). Deduped via UniqBy
// when the socket echoes the same id back.
const addMessage = (message) => {
  if (!message) return
  const normalized = {
    ...message,
    roomId: props.room?.id,
  }
  messages.value = UniqBy([...messages.value, normalized], 'id')
  nextTick(() => resetScrollToBottom())
}

// Lifecycle — match Vue 2 mounted()
onMounted(() => {
  if (props.room) {
    getChatHistory(lastOffset.value, props.chatLimit)
  }
  if (props.socket) {
    props.socket.on(`${props.eventPrefix}-message`, onSocketMessage)
  }
})

onUnmounted(() => {
  if (props.socket) {
    props.socket.off(`${props.eventPrefix}-message`, onSocketMessage)
  }
})

// Expose methods for parent
defineExpose({
  getMessages,
  addMessage,
  resetScrollToBottom,
  scrollToBottom: resetScrollToBottom,
})
</script>
