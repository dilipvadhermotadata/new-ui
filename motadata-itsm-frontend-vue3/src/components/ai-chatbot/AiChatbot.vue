<template>
  <AiChatProvider
    ref="providerRef"
    :api-url="apiUrl"
    :agent-id="agentId"
    :base-url="baseUrl"
    :get-headers="getHeaders"
    :initial-messages="initialMessages"
    :socket-url="socketUrl"
    :page-context="currentPageContext"
  >
    <!-- Floating Button -->
    <FloatingButton v-if="showFloatingButton" :show-pulse="showPulse" :unread-count="unreadCount" />
    <!-- Chat Window -->
    <ChatWindow :title="title">
      <template #header-extra>
        <slot name="header-extra" />
      </template>
    </ChatWindow>

    <!-- Additional slot for custom components -->
    <slot />
  </AiChatProvider>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import AiChatProvider from './AiChatProvider.vue'
import FloatingButton from './components/FloatingButton.vue'
import ChatWindow from './components/ChatWindow.vue'
import { usePageContext } from './composables/usePageContext'

defineOptions({
  name: 'AiChatbot',
})

const props = defineProps({
  /**
   * Chat window title
   */
  title: {
    type: String,
    default: '',
  },
  /**
   * API endpoint for chat streaming (overrides agentId)
   */
  apiUrl: {
    type: String,
    default: null,
  },
  /**
   * Agent ID for the AI (used with baseUrl if apiUrl not provided)
   */
  agentId: {
    type: String,
    default: null,
  },
  /**
   * Base URL for the AI API
   */
  baseUrl: {
    type: String,
    default: null,
  },
  /**
   * Function to get additional headers
   */
  getHeaders: {
    type: Function,
    default: () => ({}),
  },
  /**
   * Initial messages to populate the chat
   */
  initialMessages: {
    type: Array,
    default: () => [],
  },
  /**
   * Socket URL for human-in-loop
   */
  socketUrl: {
    type: String,
    default: null,
  },
  /**
   * Show floating button
   */
  showFloatingButton: {
    type: Boolean,
    default: true,
  },
  /**
   * Show pulse animation on button
   */
  showPulse: {
    type: Boolean,
    default: true,
  },
  /**
   * Unread message count (for badge)
   */
  unreadCount: {
    type: Number,
    default: 0,
  },
  /**
   * Auto-open chat on mount
   */
  autoOpen: {
    type: Boolean,
    default: false,
  },
})

// Page context from global composable
const {
  pageContext,
  hasContext,
  contextSummary,
  setPageContext,
  updatePageContext,
  clearPageContext,
  setRouteContext,
} = usePageContext()

// Computed page context for provider
const currentPageContext = computed(() => pageContext.value)

// Refs
const providerRef = ref(null)

// Expose provider methods
const open = () => providerRef.value?.open()
const close = () => providerRef.value?.close()
const toggle = () => providerRef.value?.toggle()
const sendMessage = (msg) => providerRef.value?.sendMessage(msg)
const clearChat = () => providerRef.value?.clearChat()

defineExpose({
  open,
  close,
  toggle,
  sendMessage,
  clearChat,
  provider: providerRef,
  // Page context methods
  setPageContext,
  updatePageContext,
  clearPageContext,
  setRouteContext,
  hasContext,
  contextSummary,
})

// Auto-open if configured
onMounted(() => {
  if (props.autoOpen) {
    open()
  }
})
</script>
