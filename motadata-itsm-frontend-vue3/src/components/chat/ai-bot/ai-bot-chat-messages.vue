<template>
  <div ref="aiBotMessagesContainer" class="scroll-wrapper" @scroll="handleMessagesScroll">
    <div class="users-container">
      <div v-if="loadingHistory" class="history-loader">
        <MIcon name="spinner-third" class="fa-spin" size="lg" />
      </div>
      <template v-if="(messages || []).length">
        <AIBotMessage
          v-for="message in messages"
          :key="message.id"
          :message="message"
          :attachments="message.fileAttachments"
          :sender-id="isLoggedIn() ? message.owner || 0 : 0"
          :sender-name="message.ownerName"
          :participant="owner"
          :requester="requester"
          :is-my-message="
            message.owner === (owner || {}).id || (!isLoggedIn() && message.owner === -93103)
          "
          :date="message.date"
          :confirmation-message="confirmationMessage"
          :chat-config="chatConfig"
          @send-message="$emit('send-message', $event)"
        />
      </template>
      <div v-if="!loadingHistory && showNoData && (messages || []).length <= 0">
        <FlotoNoData size="small" />
      </div>
    </div>
  </div>
</template>

<script setup>
// AIDEV-NOTE: Migrated from Vue 2 to Vue 3 Composition API
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import reverse from 'lodash/reverse'
import uniqBy from 'lodash/uniqBy'
import { chatBrainType } from '@/data/ai-bot'
import { getAIBotChatHistoryApi } from '../chat-api'
import AIBotMessage from './ai-bot-message.vue'
import { isLoggedIn } from '@/utils/auth'
import Bus from '@/utils/emitter'

defineOptions({ name: 'AiBotChatMessages' })

const props = defineProps({
  room: { type: Object, default: undefined },
  chatLimit: { type: Number, default: 50 },
  owner: { type: Object, required: true },
  requester: { type: Object, default: undefined },
  socket: { type: Object, default: undefined },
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

const emit = defineEmits(['send-message', 'confirmation-message', 'bot-name'])

// Reactive data
const aiBotMessagesContainer = ref(null)
const loadingHistory = ref(false)
const messages = ref(props.defaultMessages || [])
const lastOffset = ref(0)
const hasMoreMessages = ref(true)

// Non-reactive data
let messageBoxScrollPosition = 0

// Computed
const confirmationMessage = computed(() => {
  if (messages.value && messages.value.length) {
    return (messages.value[messages.value.length - 1] || {}).confirmationMessage
  }
  return undefined
})

// Watchers
watch(confirmationMessage, (newValue) => {
  emit('confirmation-message', newValue)
})

// Methods
const getMessages = () => {
  return messages.value
}

const handleMessagesScroll = (e) => {
  if (e.target.scrollTop === 0) {
    getChatHistory(lastOffset.value, props.chatLimit)
  }
}

const getChatHistory = (offset, limit) => {
  if (!hasMoreMessages.value || loadingHistory.value || !props.room.id) {
    return
  }
  loadingHistory.value = true
  saveMessageBoxScrollPosition(offset / limit || 1)

  getAIBotChatHistoryApi(props.room.id, offset, limit).then((data) => {
    const orderedMessages = reverse(data.messages)
    const botMessage = data.messages.find((message) => message.owner === -93101)
    if (botMessage) {
      emit('bot-name', botMessage.ownerName)
    }
    messages.value = uniqBy([...orderedMessages, ...messages.value], 'id')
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
  if (aiBotMessagesContainer.value) {
    aiBotMessagesContainer.value.scrollTop = aiBotMessagesContainer.value.scrollHeight
  }
}

const saveMessageBoxScrollPosition = (pageNo) => {
  messageBoxScrollPosition = aiBotMessagesContainer.value.scrollHeight / pageNo
}

const restoreMessageBoxScrollPosition = () => {
  aiBotMessagesContainer.value.scrollTop = messageBoxScrollPosition
}

// Event handlers - defined at module level so they can be referenced in both onMounted and onBeforeUnmount
const aiBotMessageHandler = (payload) => {
  const excludedResponseType = [
    chatBrainType.USER_INPUT_DATE,
    chatBrainType.USER_STATIC_CHOICE,
    chatBrainType.USER_REF_CHOICE,
  ]
  messages.value = [
    ...messages.value.map((i) => ({
      ...i,
      responseType: excludedResponseType.includes(i.responseType) ? null : i.responseType,
    })),
    ...payload,
  ]
  nextTick(() => resetScrollToBottom())
}

const aiBotReceiveMessageHandler = (payload) => {
  messages.value = [...messages.value, ...payload]
  nextTick(() => resetScrollToBottom())
}

// Lifecycle
onMounted(() => {
  if (props.room) {
    getChatHistory(lastOffset.value, props.chatLimit)
  }

  // Register event handlers
  Bus.on('app:send-message', aiBotMessageHandler)
  Bus.on('app:receive-message', aiBotReceiveMessageHandler)
})

// Cleanup event handlers on unmount - must be at top level, not inside onMounted
onBeforeUnmount(() => {
  Bus.off('app:send-message', aiBotMessageHandler)
  Bus.off('app:receive-message', aiBotReceiveMessageHandler)
})

// Expose methods for parent components if needed
defineExpose({
  getMessages,
})
</script>
