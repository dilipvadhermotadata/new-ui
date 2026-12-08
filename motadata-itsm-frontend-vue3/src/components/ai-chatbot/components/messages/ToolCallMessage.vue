<template>
  <div class="flex gap-3 relative group">
    <!-- Left Column: Timeline & Icon -->
    <div class="flex flex-col items-center flex-shrink-0 w-6 relative">
      <!-- Vertical Line (connects to next item) -->
      <div v-if="!isLast" class="absolute top-6 bottom-[-4px] w-[2px] bg-neutral-lighter"></div>

      <!-- Icon Container -->
      <div
        class="w-6 h-6 rounded-full bg-page-background border border-neutral-light flex items-center justify-center z-10 shadow-sm"
      >
        <!-- Custom Tool Icon if available, else generic -->
        <MIcon :name="toolIconName" class="text-neutral" size="md" />
      </div>
    </div>

    <!-- Right Column: Content -->
    <div class="flex flex-col flex-grow min-w-0" :class="isLast ? 'pb-0' : 'pb-4'">
      <!-- Header: Name & Status -->
      <div class="flex items-center gap-2">
        <span class="text-sm font-semibold text-neutral leading-none truncate">
          {{ displayToolName }}
        </span>

        <span
          v-if="toolData.confirmed != null"
          class="text-xs leading-none"
          :class="toolData.confirmed ? 'text-secondary-green' : 'text-secondary-red'"
          data-test="answer"
        >
          {{ t(toolData.confirmed ? 'accepted' : 'declined') }}
        </span>

        <!-- Status Indicator -->
        <div v-if="isRunning" class="flex items-center gap-1">
          <span
            class="w-2 h-2 bg-secondary-orange rounded-full animate-pulse"
            style="animation-duration: 1s"
          ></span>
        </div>
      </div>

      <!-- Body: Arguments or Reason -->
      <div class="mt-1 text-xs text-neutral whitespace-pre-wrap break-words opacity-80 pl-0.5">
        <!-- Show args summary or reason -->
        <span v-if="toolReason" class="italic font-sans">{{ toolReason }}</span>
        <span v-else>{{ argsSummary }}</span>
        <div
          v-if="toolData.confirmationNote"
          class="mt-1 pl-2 border-0 border-l-2 border-solid border-neutral-lighter"
          data-test="answer-note"
        >
          <span class="font-semibold">{{ tc('note') }}:</span> {{ toolData.confirmationNote }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import { ToolCallStatus, ToolType, detectToolType, findTool, toolDisplayName } from '../../types'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config' // Import key
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ToolCallMessage',
})

const props = defineProps({
  toolCall: {
    type: Object,
    default: null,
  },
  message: {
    type: Object,
    default: null,
  },
  showAvatar: {
    type: Boolean,
    default: true,
  },
  isLast: {
    type: Boolean,
    default: false,
  },
})

const { t, tc } = useI18n()

// Inject AI Chat state to access available tools
const aiChat = inject(AI_CHAT_INJECTION_KEY)
const availableTools = aiChat?.availableTools || { value: [] }

// Unified access to tool data
const toolData = computed(() => props.toolCall || props.message?.metadata || {})
const status = computed(() => toolData.value.status || ToolCallStatus.PENDING)
const toolName = computed(() => toolData.value.toolName || toolData.value.name || t('tool'))

// Safe access to toolArgs
const toolArgs = computed(() => {
  const args = toolData.value.toolArgs || toolData.value.args
  if (!args) return {}
  if (typeof args === 'string') {
    try {
      return JSON.parse(args)
    } catch (e) {
      return {}
    }
  }
  return args
})

const toolReason = computed(() => {
  if (toolName.value?.includes(ToolType.SEARCH_KNOWLEDGE_BASE) && toolArgs.value.query) {
    return toolArgs.value.query
  }
  return toolArgs.value.tool_call_reason || toolArgs.value.reason || null
})

const argsSummary = computed(() => {
  const args = toolArgs.value
  // Filter out large/internal args
  // _mcp_answer carries the user's answer to a tool's question back to that tool, not an argument the agent chose
  const keys = Object.keys(args).filter(
    (k) => !['tool_call_reason', 'reason', '_mcp_answer'].includes(k)
  )
  if (keys.length === 0) return ''
  return keys.map((k) => `${k}: ${JSON.stringify(args[k])}`).join(', ')
})

const knownTool = computed(() => findTool(availableTools.value, toolName.value))

const displayToolName = computed(() => toolDisplayName(availableTools.value, toolName.value))

// Icon selection logic
const toolIconName = computed(() => {
  return knownTool.value?.icon || 'cog'
})

// Status checks
const isRunning = computed(() => status.value === ToolCallStatus.RUNNING)
const isCompleted = computed(() => status.value === ToolCallStatus.COMPLETED)
const isFailed = computed(() => status.value === ToolCallStatus.FAILED)
</script>

<style scoped>
/* No extra styles needed with Tailwind */
</style>
