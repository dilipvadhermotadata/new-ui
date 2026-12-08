<template>
  <!-- Panel Mode: Teleport to panel container -->
  <Teleport v-if="canTeleportToPanel" to="#ai-panel-target">
    <Transition name="panel-slide">
      <div
        v-if="isOpen"
        class="flex flex-col overflow-hidden h-full w-full ai-chatbot-container relative ai-gradient-bg"
      >
        <ChatHeader
          :title="title"
          :is-minimized="isMinimized"
          :is-streaming="isStreaming"
          :is-panel-mode="isPanelMode"
          @minimize="aiChat.minimize()"
          @maximize="aiChat.maximize()"
          @close="aiChat.close()"
          @clear="aiChat.clearChat()"
          @toggle-panel-mode="aiChat.togglePanelMode()"
          @toggle-history="toggleHistory"
          @new-chat="handleNewChat"
        />

        <ChatBody
          v-show="!isMinimized"
          ref="panelChatBodyRef"
          :show-session-history="showSessionHistory"
          :is-streaming="isStreaming"
          @send="handleSend"
          @stop="aiChat.stopGeneration()"
          @close-history="showSessionHistory = false"
        />
      </div>
    </Transition>
  </Teleport>

  <!-- Float Mode: only when actually in float mode (not when panel target is temporarily missing during nav) -->
  <Transition v-else-if="!isPanelMode" name="chat-window">
    <div
      v-if="isOpen"
      class="fixed z-[1020] flex flex-col overflow-hidden ai-chatbot-container ai-gradient-bg"
      :class="floatWindowClasses"
      :style="floatWindowStyle"
    >
      <ChatHeader
        :title="title"
        :is-minimized="isMinimized"
        :is-streaming="isStreaming"
        :is-panel-mode="isPanelMode"
        @minimize="aiChat.minimize()"
        @maximize="aiChat.maximize()"
        @close="aiChat.close()"
        @clear="aiChat.clearChat()"
        @toggle-panel-mode="aiChat.togglePanelMode()"
        @toggle-history="toggleHistory"
        @new-chat="handleNewChat"
      />

      <ChatBody
        v-show="!isMinimized"
        ref="floatChatBodyRef"
        :show-session-history="showSessionHistory"
        :is-streaming="isStreaming"
        @send="handleSend"
        @stop="aiChat.stopGeneration()"
        @close-history="showSessionHistory = false"
      />
    </div>
  </Transition>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useAiChat } from '../composables/useAiChat'
import { useAuthComputed } from '@/state/auth/helpers'
import { sendAgentInitToWebSocket } from '../utils/websocket-helpers'
import { CHAT_WINDOW, FLOATING_BUTTON } from '../constants/index'
import ChatBody from './ChatBody.vue'
import ChatHeader from './ChatHeader.vue'

defineOptions({
  name: 'AiChatWindow',
})

const props = defineProps({
  title: {
    type: String,
    default: '',
  },
})

const aiChat = useAiChat()

// Session history visibility
const showSessionHistory = ref(false)

// Refs for ChatBody components
const panelChatBodyRef = ref(null)
const floatChatBodyRef = ref(null)

// Track if panel target element exists
const panelTargetReady = ref(false)

// Check for panel target on mount
onMounted(() => {
  checkPanelTarget()

  const observer = new MutationObserver(() => {
    checkPanelTarget()
  })

  observer.observe(document.body, { childList: true, subtree: true })

  onUnmounted(() => {
    observer.disconnect()
  })
})

function checkPanelTarget() {
  const target = document.getElementById('ai-panel-target')
  // Update ready state in both directions so switching portals (which swaps
  // the layout and thus the target DOM node) shows the float UI until the
  // new layout’s #ai-panel-target exists again.
  panelTargetReady.value = !!target
}

// Computed
const isOpen = computed(() => aiChat.isOpen.value)
const isMinimized = computed(() => aiChat.isMinimized.value)
const isStreaming = computed(() => aiChat.isStreaming.value)
const isPanelMode = computed(() => aiChat.isPanelMode?.value ?? false)
const canTeleportToPanel = computed(() => isPanelMode.value && panelTargetReady.value)

// Focus input when streaming ends
watch(isStreaming, (newValue, oldValue) => {
  if (oldValue === true && newValue === false) {
    nextTick(() => {
      const bodyRef = isPanelMode.value ? panelChatBodyRef.value : floatChatBodyRef.value
      bodyRef?.focus()
    })
  }
})

// Float mode classes
const floatWindowClasses = computed(() => {
  return [
    'rounded-2xl shadow-xl',
    'border border-[var(--neutral-lighter)]',
    isMinimized.value ? '!h-auto' : '',
  ]
})

// Float mode style
const floatWindowStyle = computed(() => {
  const btnPos = aiChat.position
  const margin = FLOATING_BUTTON.margin

  if (btnPos.x !== null && btnPos.y !== null) {
    const windowX = Math.min(btnPos.x, window.innerWidth - CHAT_WINDOW.width - margin)
    const windowY = Math.max(margin, btnPos.y - CHAT_WINDOW.height - margin)

    return {
      left: `${windowX}px`,
      top: `${windowY}px`,
      width: `${CHAT_WINDOW.width}px`,
      height: isMinimized.value ? 'auto' : `${CHAT_WINDOW.height}px`,
    }
  }

  return {
    right: `${margin}px`,
    bottom: `${margin + FLOATING_BUTTON.size + 16}px`,
    width: `${CHAT_WINDOW.width}px`,
    height: isMinimized.value ? 'auto' : `${CHAT_WINDOW.height}px`,
  }
})

// Methods
function handleSend(message) {
  aiChat.sendMessage(message)
}

function toggleHistory() {
  showSessionHistory.value = !showSessionHistory.value
}

async function handleNewChat() {
  aiChat.startNewSession()
  aiChat.webSocket?.clearElicitation?.()
  showSessionHistory.value = false

  // Send init to ensure MCP tools are cached
  const { isPortalLogin } = useAuthComputed()
  await sendAgentInitToWebSocket(aiChat, isPortalLogin.value)
}
</script>
