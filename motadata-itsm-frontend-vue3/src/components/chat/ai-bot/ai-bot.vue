<template>
  <div class="ai-bot">
    <AIBotLanding
      v-if="!showChatBox"
      v-bind="$attrs"
      @start-chat="startChat"
      @view-conversation="startChat"
    />
    <AIBotChatBox
      v-else
      :key="renderCount"
      :room="room"
      :default-unread-count="0"
      default-visible
      :can-minimize="false"
      :default-messages="defaultMessages"
      :owner="user || {}"
      :chat-config="chatConfig"
      v-bind="$attrs"
      @on-minimize="showChatBox = false"
      @back-to-landing="showChatBox = false"
      @start-new-conversation="handleStartNewConversation"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { reverse } from 'lodash-es'
import { useAuthStore } from '@/state/auth/authStore'
import AIBotLanding from './ai-bot-landing.vue'
import AIBotChatBox from './ai-bot-chat-box.vue'
import { clearOldAndCreateNewChatSessionApi } from '../chat-api'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/components/chat/ai-bot/ai-bot.vue
// Changes: Converted to Composition API, updated imports

defineOptions({
  name: 'AIBot',
  inheritAttrs: true,
})

const props = defineProps({
  ongoingChat: { type: Boolean, default: false },
  channel: {
    type: Object,
    default: () => ({}),
  },
  historyMessages: {
    type: Array,
    default: () => [],
  },
  // Also accept history-messages (kebab-case)
  'history-messages': {
    type: Array,
    default: () => [],
  },
  chatConfig: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['start-new-conversation'])

// Store
const authStore = useAuthStore()

// State
const showChatBox = ref(true) // props.ongoingChat
const room = ref(props.channel)
const defaultMessages = ref(props.historyMessages || props['history-messages'] || [])
const renderCount = ref(1)

// Computed
const user = computed(() => authStore.user)

// Methods
const startChat = () => {
  showChatBox.value = true
}

const handleStartNewConversation = async () => {
  try {
    const data = await clearOldAndCreateNewChatSessionApi()
    room.value = data.channel
    defaultMessages.value = reverse(data.history || [])
    showChatBox.value = true
    emit('start-new-conversation', data)
  } catch (error) {
    console.error('[AIBot] Error starting new conversation:', error)
  }
}

// Watch room ID changes
watch(
  () => room.value?.id,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      renderCount.value++
    }
  }
)
</script>
