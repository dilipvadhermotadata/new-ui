<template>
  <div v-if="isSupportChannelActive && initiated">
    <AIBotSupportChannel
      v-if="
        aiBotSupport &&
        (!channel.status || ['ai_bot', 'ai_bot_completed'].indexOf(channel.status) >= 0)
      "
      :ongoing-chat="Boolean(channel.status)"
      :channel="channel"
      :history-messages="defaultMessages"
      :missed-chat="missedChat"
      @start-new-conversation="handleStartNewConversation"
    />
    <HumanSupportChannel
      v-if="
        (humanChatSupport && !aiBotSupport) ||
        (channel.status && ['ai_bot', 'ai_bot_completed'].indexOf(channel.status) === -1)
      "
      ref="humanSupportChannelRef"
      :guest-user-channel="channel"
      :socket-path="socketPath"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, nextTick, onUnmounted } from 'vue'
import Reverse from 'lodash/reverse'
import Bus from '@utils/emitter'
import HumanSupportChannel from './human-support-channel.vue'
import AIBotSupportChannel from './ai-bot/ai-bot-support-channel.vue'
import { isLoggedIn } from '@utils/auth'

import {
  getRequesterChatSessionApi,
  createRequesterChatSessionApi,
  clearOldAndCreateNewChatSessionApi,
  guestUserChatWithTechnicianCreateNewChatSessionApi,
} from './chat-api'

defineOptions({
  name: 'SupportChannel',
})

// Props
const props = defineProps({
  chatBoxWidth: { type: Number, default: 305 },
  socketPath: { type: String, required: true },
})

// Inject - directly inject the config ref
const chatConfig = inject('chatConfig', ref({}))

// Refs
const humanSupportChannelRef = ref(null)

// Reactive state
const isSupportChannelActive = ref(false)
const initiated = ref(false)
const channel = ref({})
const defaultMessages = ref([])
const missedChat = ref(false)

// Computed
const aiBotSupport = computed(() => {
  return chatConfig.value?.botSupport
})

const humanChatSupport = computed(() => {
  return chatConfig.value?.enabled
})

// Methods
const buildContainer = () => {
  const config = chatConfig.value
  if (config && config.enabled) {
    isSupportChannelActive.value = true
    nextTick(() => {
      initiated.value = true
      getCurrentChannel()
    })
  } else {
    isSupportChannelActive.value = false
  }
}

const getCurrentChannel = () => {
  if (isLoggedIn()) {
    return getRequesterChatSessionApi()
      .then((data) => {
        channel.value = data
        return data
      })
      .catch(() =>
        createRequesterChatSessionApi().then((data) => {
          channel.value = data.channel
          defaultMessages.value = Reverse(data.history || [])
          return data.channel
        })
      )
  }
  return clearOldAndCreateNewChatSessionApi().then((data) => {
    channel.value = data.channel
    defaultMessages.value = Reverse(data.history || [])
    return data.channel
  })
}

const handleTransferToTechnician = () => {
  if (isLoggedIn()) {
    return getCurrentChannel()
  } else {
    return guestUserChatWithTechnician()
  }
}

const guestUserChatWithTechnician = () => {
  return guestUserChatWithTechnicianCreateNewChatSessionApi(channel.value.id).then((data) => {
    channel.value = data
    defaultMessages.value = Reverse(data.history || [])
    return data
  })
}

const handleStartNewConversation = (data) => {
  channel.value = data.channel
  defaultMessages.value = Reverse(data.history || [])
}

// Watch - watch the config ref directly (matches Vue 2's chatConfigContext.config watcher)
watch(
  chatConfig,
  () => {
    buildContainer()
  },
  { immediate: true, deep: true }
)

// Event handlers — Vue 2 uses created() which is equivalent to top-level script setup
const chatHandler = (payload) => {
  handleTransferToTechnician().then(() => {
    if (humanSupportChannelRef.value) {
      humanSupportChannelRef.value.handleShowBox()
    }
  })
}

const missedChatHandler = () => {
  buildContainer()
  missedChat.value = true
}

Bus.on('app:transfer-chat', chatHandler)
Bus.on('app:missed-chat', missedChatHandler)

onUnmounted(() => {
  Bus.off('app:transfer-chat', chatHandler)
  Bus.off('app:missed-chat', missedChatHandler)
})
</script>
