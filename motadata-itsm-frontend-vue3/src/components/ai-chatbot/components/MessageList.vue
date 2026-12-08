<template>
  <div
    ref="containerRef"
    class="flex-1 overflow-hidden flex flex-col min-h-0 relative ai-chatbot-container"
  >
    <!-- Sticky Date Header (same style as inline) -->
    <Transition name="sticky-date">
      <div
        v-if="stickyDate && messages.length > 0"
        class="absolute top-0 left-0 right-0 z-10 flex items-center justify-center py-2 pr-1.5 pointer-events-none"
      >
        <span
          class="text-xs font-semibold px-3.5 py-1.5 rounded-full border shadow-sm pointer-events-auto date-pill"
        >
          {{ stickyDate }}
        </span>
      </div>
    </Transition>

    <div
      ref="scrollContainerRef"
      class="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth scrollbar-thin"
      @scroll="handleScroll"
    >
      <div class="p-4 flex flex-col gap-3 min-h-full">
        <!-- Welcome message with agent info - only show when no messages -->
        <template v-if="messages.length === 0 && !currentStreamingMessage">
          <div class="flex-1 flex flex-col justify-end">
            <WelcomeMessage
              v-if="selectedAgent"
              :agent="selectedAgent"
              :is-team="selectedType === 'team'"
              :disabled="!canSend"
              @action-click="handleActionClick"
            />

            <!-- Fallback welcome message when no agent selected -->
            <div
              v-else
              class="flex flex-col items-center justify-center text-center py-10 px-5 w-full"
            >
              <div class="mb-4 opacity-90">
                <AiGradientIcon name="chat" class="text-[48px]" />
              </div>
              <h3 class="text-lg font-semibold text-[var(--neutral-dark)] m-0 mb-2">
                {{ t('chat_welcome_title') }}
              </h3>
              <p class="text-sm text-[var(--neutral-regular)] m-0 max-w-[280px] leading-relaxed">
                {{ t('chat_welcome_subtitle') }}
              </p>
            </div>
          </div>
        </template>

        <!-- Messages Grouped by Date -->
        <div v-if="messages.length > 0">
          <div
            v-for="(group, index) in groupedMessages"
            :key="group.date"
            :ref="(el) => setDateGroupRef(el, index)"
            :data-date="group.date"
            class="date-group"
          >
            <!-- Date Separator (inline) - hidden when in sticky zone -->
            <div
              class="flex items-center justify-center py-2 mb-1 mt-2 date-separator"
              :class="{ 'date-separator-hidden': hiddenDateIndexes.has(index) }"
            >
              <span
                class="text-xs font-semibold px-3.5 py-1.5 rounded-full border shadow-sm date-pill"
              >
                {{ group.date }}
              </span>
            </div>

            <!-- Messages in group -->
            <TransitionGroup name="message-list" tag="div" class="flex flex-col gap-3">
              <component
                :is="getMessageComponent(msg)"
                v-for="(msg, msgIndex) in group.displayedMessages"
                :key="msg.id"
                :message="msg.type !== 'TOOL_GROUP' ? msg : undefined"
                :tools="msg.type === 'TOOL_GROUP' ? msg.messages : undefined"
                :show-avatar="shouldShowAvatar(msg, msgIndex, group.displayedMessages)"
              />
            </TransitionGroup>
          </div>
        </div>

        <!-- Current streaming message - show when streaming is active BUT NOT when tool calls are running -->
        <StreamingMessage
          v-if="
            (isStreaming || (currentStreamingMessage && currentStreamingMessage.role !== 'tool')) &&
            (!hasActiveToolCalls ||
              (currentStreamingMessage &&
                currentStreamingMessage.content &&
                currentStreamingMessage.content.length > 0))
          "
          :message="currentStreamingMessage || { content: '', id: 'streaming' }"
          :show-avatar="shouldShowStreamingAvatar"
        />

        <!-- Elicitation Request (from WebSocket) -->
        <ElicitationMessage v-if="currentElicitation" :request="currentElicitation" />

        <!-- Scroll anchor -->
        <div ref="scrollAnchor" class="h-px" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue'
import { useAiChat } from '../composables/useAiChat'
import { MessageRole, MessageType } from '../types'
import AiGradientIcon from '@/components/ai/ai-gradient-icon.vue'
import AssistantMessage from './messages/AssistantMessage.vue'
import StreamingMessage from './messages/StreamingMessage.vue'
import SystemMessage from './messages/SystemMessage.vue'
import ToolCallMessage from './messages/ToolCallMessage.vue'
import UserMessage from './messages/UserMessage.vue'
import WelcomeMessage from './messages/WelcomeMessage.vue'
import PausedRunMessage from './messages/PausedRunMessage.vue'
import { useI18n } from '@/composables/useI18n'
import moment from 'moment'
import { formatRelativeDate } from '@/utils/date'
import { requirementKind } from '@data/ai-chat'

const { t } = useI18n()

// Lazy load heavy components
const ToolResultMessage = defineAsyncComponent(() => import('./messages/ToolResultMessage.vue'))
const ElicitationMessage = defineAsyncComponent(() => import('./messages/ElicitationMessage.vue'))
const ToolCallGroupCmp = defineAsyncComponent(() => import('./messages/ToolCallGroup.vue'))

defineOptions({
  name: 'AiChatMessageList',
})

const aiChat = useAiChat()

// Refs
const containerRef = ref(null)
const scrollContainerRef = ref(null)
const scrollAnchor = ref(null)
const dateGroupRefs = ref([])
const stickyDate = ref(null)
const hiddenDateIndexes = ref(new Set()) // Track which inline dates to hide
let scrollTimeout = null

// Only auto-scroll when user is near bottom; allows scrolling up while content is generating
const NEAR_BOTTOM_THRESHOLD = 120
const userIsNearBottom = ref(true)
const SCROLL_CATCH_UP_THRESHOLD = 50

// Set date group ref for tracking
function setDateGroupRef(el, index) {
  if (el) {
    dateGroupRefs.value[index] = el
  }
}

// Handle scroll to update sticky date
function handleScroll() {
  const el = scrollContainerRef.value
  if (el) {
    const { scrollTop, scrollHeight, clientHeight } = el
    userIsNearBottom.value = scrollHeight - scrollTop - clientHeight <= NEAR_BOTTOM_THRESHOLD
  }

  if (scrollTimeout) return

  scrollTimeout = setTimeout(() => {
    scrollTimeout = null
    updateStickyDate()
  }, 16) // ~60fps for smooth updates
}

// Update sticky date based on scroll position
function updateStickyDate() {
  if (!scrollContainerRef.value || !dateGroupRefs.value.length) {
    stickyDate.value = null
    hiddenDateIndexes.value = new Set()
    return
  }

  const containerTop = scrollContainerRef.value.getBoundingClientRect().top
  const scrollTop = scrollContainerRef.value.scrollTop
  const stickyZone = 10 // Only hide when inline date is within 10px of top (actually overlapping)

  // Only show sticky date if scrolled down a bit
  if (scrollTop < 30) {
    stickyDate.value = null
    hiddenDateIndexes.value = new Set()
    return
  }

  // Find the date group that's currently at the top and track hidden separators
  let currentDate = null
  const toHide = new Set()

  for (let i = 0; i < dateGroupRefs.value.length; i++) {
    const el = dateGroupRefs.value[i]
    if (!el) continue

    const rect = el.getBoundingClientRect()
    const relativeTop = rect.top - containerTop

    // Hide inline date only when it's actually at/behind the sticky position
    if (relativeTop < stickyZone) {
      currentDate = el.dataset.date
      toHide.add(i) // Hide this inline date
    }
  }

  stickyDate.value = currentDate
  hiddenDateIndexes.value = toHide
}

// Computed
const messages = computed(() => aiChat.sortedMessages.value)
const currentStreamingMessage = computed(() => aiChat.currentStreamingMessage.value)
const isStreaming = computed(() => aiChat.isStreaming.value)
const hasActiveToolCalls = computed(() => aiChat.toolCalls?.hasActiveToolCalls?.value ?? false)
const selectedAgent = computed(() => aiChat.selectedAgent?.value)
const selectedType = computed(() => aiChat.selectedType?.value || 'team')
const currentElicitation = computed(() => aiChat.webSocket?.currentElicitation?.value ?? null)

const isAnsweredPause = (msg) => msg.type === MessageType.PAUSED_RUN && !!msg.metadata?.decisions

const drawsNothing = (msg) =>
  isAnsweredPause(msg) &&
  !(msg.metadata.requirements || []).some((r) =>
    ['confirmation', 'tool_question'].includes(requirementKind(r))
  )

// Group messages by date AND by consecutive tool calls
const groupedMessages = computed(() => {
  const groups = []
  let currentGroup = null

  // Helper to process messages for grouping tool calls
  const processMessagesForGrouping = (msgs) => {
    const result = []
    let toolSequenceBuffer = [] // Buffer for both calls and results

    const flushToolSequenceBuffer = () => {
      if (toolSequenceBuffer.length > 0) {
        const calls = []
        const results = []

        // Separate calls and results
        toolSequenceBuffer.forEach((m) => {
          if (m.type === MessageType.TOOL_CALL || isAnsweredPause(m)) {
            calls.push(m)
          } else {
            // Treat everything else (results, or raw tool content) as a result to be shown after
            results.push(m)
          }
        })

        // 1. Push grouped calls
        if (calls.length > 0) {
          result.push({
            id: `group_${calls[0].id}`,
            type: 'TOOL_GROUP',
            role: MessageRole.ASSISTANT,
            messages: calls,
            timestamp: calls[0].timestamp,
          })
        }

        // 2. Push results after the group
        results.forEach((r) => result.push(r))

        toolSequenceBuffer = []
      }
    }

    for (const msg of msgs) {
      if (drawsNothing(msg)) continue
      const isToolRelated =
        msg.type === MessageType.TOOL_CALL ||
        msg.type === MessageType.TOOL_RESULT ||
        msg.role === 'tool' ||
        isAnsweredPause(msg)

      if (isToolRelated) {
        toolSequenceBuffer.push(msg)
      } else {
        flushToolSequenceBuffer()
        result.push(msg)
      }
    }
    flushToolSequenceBuffer()
    return result
  }

  messages.value.forEach((msg) => {
    const dateKey = formatRelativeDate(msg.timestamp)

    if (!currentGroup || currentGroup.date !== dateKey) {
      if (currentGroup) {
        // Process the finished group's messages
        currentGroup.displayedMessages = processMessagesForGrouping(currentGroup.messages)
      }
      currentGroup = {
        date: dateKey,
        messages: [],
        displayedMessages: [], // This will hold the grouped items
      }
      groups.push(currentGroup)
    }

    // Filter out raw tool outputs (role='tool' without TOOL_RESULT type)
    // REMOVED: Since we now handle all 'tool' role messages in the grouping logic (appending them as results),
    // we should NOT filter them out here, otherwise Team Streaming content (which might be role=tool type=text) gets lost.
    /*
    if (msg.role === "tool" && msg.type !== MessageType.TOOL_RESULT) {
      return;
    }
    */

    currentGroup.messages.push(msg)
  })

  // Process the last group
  if (currentGroup) {
    currentGroup.displayedMessages = processMessagesForGrouping(currentGroup.messages)
  }

  return groups
})

const canSend = computed(() => {
  return (
    !isStreaming.value && aiChat.selectedAgentUuid?.value && aiChat.agentInitReady?.value === true
  )
})

// Handle suggested action click - send the prompt as a message
const handleActionClick = (prompt) => {
  if (!prompt || !canSend.value || !aiChat.sendMessage) return
  aiChat.sendMessage(prompt)
}

// Get appropriate component for message type
function getMessageComponent(message) {
  if (message.type === 'TOOL_GROUP') {
    return ToolCallGroupCmp
  }
  if (message.type === MessageType.TOOL_CALL) {
    return ToolCallMessage
  }
  if (message.type === MessageType.TOOL_RESULT) {
    return ToolResultMessage
  }
  if (message.type === MessageType.PAUSED_RUN) {
    return PausedRunMessage
  }

  switch (message.role) {
    case MessageRole.USER:
      return UserMessage
    case MessageRole.ASSISTANT:
      return AssistantMessage
    case MessageRole.SYSTEM:
      return SystemMessage
    default:
      return AssistantMessage
  }
}

// Determine if avatar should be shown - only for first message in consecutive AI sequence
function shouldShowAvatar(message, index, messages) {
  // User messages never show avatar
  if (message.role === MessageRole.USER) {
    return false
  }

  // First message always shows avatar
  if (index === 0) {
    return true
  }

  const previousMessage = messages[index - 1]

  // Show avatar if previous was from user (new AI sequence)
  if (previousMessage.role === MessageRole.USER) {
    return true
  }

  // Hide avatar if previous was also AI (same sequence)
  // Tool groups count as AI/Assistant role
  return false
}

// Determine if streaming message should show avatar
const shouldShowStreamingAvatar = computed(() => {
  // If there are no messages yet, show avatar
  if (messages.value.length === 0) {
    return true
  }

  // Get the last message
  const lastMessage = messages.value.findLast((msg) => !drawsNothing(msg))

  // Show avatar only if last message was from user (new AI sequence)
  return lastMessage?.role === MessageRole.USER
})

// Auto-scroll to bottom
function scrollToBottom() {
  if (!userIsNearBottom.value) return

  nextTick(() => {
    const el = scrollContainerRef.value
    if (!el) return

    const { scrollTop, scrollHeight, clientHeight } = el
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight

    // Only scroll when new content pushed the bottom down (we're behind). Skip if already at bottom.
    if (distanceFromBottom <= SCROLL_CATCH_UP_THRESHOLD) return

    el.scrollTop = scrollHeight - clientHeight
  })
}

// Watch for new messages and scroll
watch(
  () => messages.value.length,
  () => scrollToBottom(),
  { flush: 'post' }
)

// Watch streaming content changes
watch(
  () => currentStreamingMessage.value?.content,
  () => scrollToBottom(),
  { flush: 'post' }
)
</script>
