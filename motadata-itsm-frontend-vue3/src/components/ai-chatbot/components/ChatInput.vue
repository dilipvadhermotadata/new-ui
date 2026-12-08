<template>
  <div class="p-4 ai-chatbot-container">
    <div
      class="chat-input-wrapper relative flex flex-col gap-2 bg-[var(--nav-panel-bg)] rounded-xl px-3.5 py-3"
    >
      <!-- Input field -->
      <textarea
        ref="inputRef"
        v-model="message"
        class="w-full border-none bg-transparent resize-none text-[15px] leading-relaxed text-[var(--page-text-color)] outline-none min-h-[40px] placeholder:text-[var(--neutral-light)] disabled:opacity-60 disabled:cursor-not-allowed overflow-y-auto"
        :placeholder="placeholder || defaultPlaceholder"
        :disabled="disabled || isStreaming"
        @keydown="handleKeydown"
      />

      <!-- Bottom toolbar -->
      <div class="flex items-center justify-between">
        <!-- Left: Agent/Team picker -->
        <div class="flex items-center gap-1">
          <AgentTeamPicker
            v-model="selectedAgentUuid"
            v-model:selected-type="selectedType"
            class="inline-flex"
            @change="handleAgentChange"
          />
        </div>

        <!-- Right: Send button -->
        <MTooltip :key="isStreaming ? 'stop' : 'send'">
          <template #trigger>
            <MButton
              shape="circle"
              class="send-btn flex-shrink-0 !w-8 !h-8 !min-w-0 transition-all duration-200 active:scale-95"
              :class="sendBtnClass"
              :disabled="
                (!message.trim() && !isStreaming) ||
                disabled ||
                !selectedAgentUuid ||
                (!isStreaming && agentInitReady !== true)
              "
              @click="handleAction"
            >
              <MIcon v-if="isStreaming" name="stop" size="sm" />
              <MIcon v-else name="arrow-up" size="sm" />
            </MButton>
          </template>
          {{
            !selectedAgentUuid ? tc('select_agent_to_send') : isStreaming ? tc('stop') : tc('send')
          }}
        </MTooltip>
      </div>
    </div>

    <!-- Character count (optional) -->
    <div
      v-if="showCharCount && message.length > 0"
      class="text-[11px] text-[var(--neutral-regular)] text-right mt-1"
    >
      {{ message.length }} / {{ maxLength }}
    </div>
    <p class="text-neutral-regular text-center text-[11px] font-thin -mb-2 pt-1">
      {{ t('ai_warning_message') }}
    </p>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { MESSAGE_LIMITS } from '../constants/index'
import { useAiChat } from '../composables/useAiChat'
import { useAuthComputed } from '@/state/auth/helpers'
import AgentTeamPicker from './AgentTeamPicker.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'AiChatInput',
})

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false,
  },
  isStreaming: {
    type: Boolean,
    default: false,
  },
  placeholder: {
    type: String,
    default: undefined,
  },
  showCharCount: {
    type: Boolean,
    default: false,
  },
  maxLength: {
    type: Number,
    default: MESSAGE_LIMITS.maxLength,
  },
})

const emit = defineEmits(['send', 'stop', 'attach', 'quick-actions'])

// Composables
const aiChat = useAiChat()
const { tc, t } = useI18n()
const { isPortalLogin } = useAuthComputed()

// State
const message = ref('')
const inputRef = ref(null)

// Default placeholder using translation
const defaultPlaceholder = computed(() => tc('chat_input_placeholder'))

// Watch for pending input (from retry button)
watch(
  () => aiChat.pendingInput?.value,
  async (newValue) => {
    if (newValue) {
      message.value = newValue
      aiChat.clearPendingInput?.()
      await nextTick()
      autoResize()
      inputRef.value?.focus()
    }
  }
)

// Watch message to auto-resize (handles typing, pasting, clearing, and programmatic updates)
watch(message, () => {
  autoResize()
})

onMounted(() => {
  autoResize()
})

function autoResize() {
  nextTick(() => {
    const el = inputRef.value
    if (!el) return

    el.style.height = 'auto'

    if (!message.value.trim()) {
      el.style.height = ''
      return
    }

    // Set height based on scrollHeight
    const maxHeight = 200
    const newHeight = Math.min(el.scrollHeight, maxHeight)

    el.style.height = `${newHeight}px`
  })
}

// Agent init readiness: null=pending, true=ready, false=failed
const agentInitReady = computed(() => aiChat.agentInitReady?.value ?? null)

// Selected agent/team - synced with provider
const selectedAgentUuid = computed({
  get: () => aiChat.selectedAgentUuid.value,
  set: (value) => aiChat.setSelectedAgentUuid(value),
})

const selectedType = computed({
  get: () => aiChat.selectedType.value,
  set: (value) => aiChat.setSelectedType(value),
})

// Handle agent/team change - store full agent object and send to WebSocket
const handleAgentChange = async ({ uuid, type, item }) => {
  if (item && aiChat.setSelectedAgent) {
    aiChat.setSelectedAgent(item)
  }

  // Start a new session when agent/team changes
  if (aiChat.startNewSession) {
    aiChat.startNewSession()
    aiChat.webSocket?.clearElicitation?.()
  }

  // Send agent/team selection to WebSocket with portal type
  if (uuid && type && aiChat.webSocket?.sendAgentSelection) {
    // Wait for connection if not connected
    if (!aiChat.webSocket.isConnected.value) {
      await aiChat.webSocket.connect().catch(() => {
        // Connection failed, init will not be sent
      })
    }
    aiChat.webSocket.sendAgentSelection(uuid, type, isPortalLogin.value)
  }
}

// Send button class based on state
const sendBtnClass = computed(() => {
  if (props.isStreaming) {
    return 'bg-secondary-red text-white-regular hover:bg-secondary-red-dark'
  }
  if (message.value.trim() && selectedAgentUuid.value) {
    return 'send-btn-active text-white-regular'
  }
  return 'bg-neutral-lighter text-neutral-regular'
})

// Methods
function handleKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    sendMessage()
  }
}

function handleAction() {
  if (props.isStreaming) {
    emit('stop')
  } else {
    sendMessage()
  }
}

function sendMessage() {
  const trimmed = message.value.trim()
  if (
    !trimmed ||
    props.disabled ||
    props.isStreaming ||
    !selectedAgentUuid.value ||
    agentInitReady.value !== true
  )
    return

  emit('send', trimmed)
  message.value = ''
}

function focus() {
  inputRef.value?.focus()
}

defineExpose({ focus })
</script>
