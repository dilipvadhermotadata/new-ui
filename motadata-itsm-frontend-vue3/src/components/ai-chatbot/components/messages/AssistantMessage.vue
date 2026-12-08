<template>
  <div class="flex items-start gap-1.5">
    <!-- Ask AI Icon - Only shown for first message in sequence -->
    <div v-if="showAvatar" class="w-5 h-5 flex items-center justify-center flex-shrink-0 -ml-[7px]">
      <AiGradientIcon name="ask-ai" class="!w-5 !h-5" />
    </div>

    <!-- Spacer when no avatar (to maintain alignment) -->
    <div v-else class="w-5 flex-shrink-0 -ml-[7px]" />

    <!-- Message Content -->
    <div class="flex-1 min-w-0 flex flex-col max-w-[90%]">
      <div ref="messageTextRef" class="message-text" v-html="renderedContent" />

      <CitationList
        class="mt-2"
        v-if="message.references?.length"
        :references="message.references"
      />

      <!-- Action buttons - only show when there's content to copy -->
      <div v-if="hasContent && isRunCompleted" class="flex flex-row items-center gap-1 mt-2">
        <MTooltip>
          <template #trigger>
            <button
              class="flex items-center justify-center w-7 h-7 p-0 text-[var(--neutral-regular)] border-none rounded bg-transparent cursor-pointer transition-colors duration-150 hover:text-[var(--page-text-color)] hover:bg-[var(--neutral-lightest)]"
              @click="handleCopyMessage"
            >
              <MIcon :name="copied ? 'check' : 'copy'" size="md" />
            </button>
          </template>
          {{ copied ? t('copied') : t('copy') }}
        </MTooltip>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, watch } from 'vue'
import { renderMarkdown, setupCopyCodeDelegation } from '../../utils/markdown'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import CitationList from './CitationList.vue'
import AiGradientIcon from '@/components/ai/ai-gradient-icon.vue'
import { useAiChat } from '../../composables/useAiChat'
import { MessageType } from '../../types'

defineOptions({
  name: 'AssistantMessage',
})

const props = defineProps({
  message: {
    type: Object,
    required: true,
  },
  showActions: {
    type: Boolean,
    default: true,
  },
  showAvatar: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['regenerate', 'copy'])

const { t } = useI18n()
const chatState = useAiChat()

const messageTextRef = ref(null)
const copied = ref(false)

// Check if message has meaningful content
const hasContent = computed(() => {
  return props.message?.content && props.message.content.trim().length > 0
})

// Determine if we should show the copy button
const isRunCompleted = computed(() => {
  if (!props.showActions || props.message.metadata?.isPartial) return false

  const msgs = chatState.messages.value
  const idx = msgs.findIndex((m) => m.id === props.message.id)

  // Hide if there's another assistant message later in this same turn
  const nextUserIdx = msgs.findIndex((m, i) => i > idx && m.role === 'user')
  const bound = nextUserIdx === -1 ? msgs.length : nextUserIdx
  if (
    msgs
      .slice(idx + 1, bound)
      .some((m) => m.role === 'assistant' && m.type !== MessageType.TOOL_CALL)
  ) {
    return false
  }

  // If this is the final turn in the chat, hide until all generation completely finishes
  if (nextUserIdx === -1) {
    const isCompleted =
      !chatState.isStreaming.value &&
      !chatState.toolCalls?.hasActiveToolCalls?.value &&
      !chatState.currentStreamingMessage.value
    if (!isCompleted) return false
  }

  return true
})

// Render markdown
const renderedContent = computed(() => renderMarkdown(props.message.content))

// Setup copy handlers once using event delegation
onMounted(() => {
  setupCopyCodeDelegation(messageTextRef.value)
})

// Re-setup if content changes significantly
watch(renderedContent, () => {
  setupCopyCodeDelegation(messageTextRef.value)
})

// Get the full concatenated text of the whole AI turn for copying
function getFullTurnContent() {
  const msgs = chatState.messages.value
  const idx = msgs.findIndex((m) => m.id === props.message.id)
  if (idx === -1) return props.message.content

  // Find boundaries of the current AI turn
  let startIdx = idx
  while (startIdx > 0 && msgs[startIdx - 1].role !== 'user') startIdx--

  let endIdx = idx
  while (endIdx < msgs.length - 1 && msgs[endIdx + 1].role !== 'user') endIdx++

  // Combine all assistant text in this turn
  const parts = msgs
    .slice(startIdx, endIdx + 1)
    .filter((m) => m.role === 'assistant' && m.type !== MessageType.TOOL_CALL && m.content)
    .map((m) => m.content)

  return parts.length > 0 ? parts.join('\n\n') : props.message.content
}

// Copy entire message to clipboard
async function handleCopyMessage() {
  try {
    const textToCopy = getFullTurnContent()
    copyToClipboard(textToCopy)
    copied.value = true
    emit('copy', true)

    // Reset copied state after 2 seconds
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    emit('copy', false)
  }
}
</script>
