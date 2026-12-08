<template>
  <div v-if="resultComponent && isRecord && !isError" class="flex items-start gap-1.5">
    <!-- Ask AI Icon - Only shown for first message in sequence -->
    <div v-if="showAvatar" class="w-5 h-5 flex items-center justify-center flex-shrink-0 -ml-[7px]">
      <AiGradientIcon name="ask-ai" class="!w-5 !h-5" />
    </div>

    <!-- Spacer when no avatar (to maintain alignment) -->
    <div v-else class="w-5 flex-shrink-0 -ml-[7px]" />

    <div class="max-w-[90%] flex-1">
      <!-- <ErrorResultRenderer v-if="isError" :result="result" /> -->
      <component
        :is="resultComponent"
        v-if="resultComponent && isRecord && !isError"
        :result="result"
        @view-ticket="handleViewTicket"
      />
      <!-- No fallback display for unknown tools - only show errors or supported tools -->
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { ToolType, ToolCallStatus, isResultError } from '../../types'
import { useI18n } from '@/composables/useI18n'
import AiGradientIcon from '@/components/ai/ai-gradient-icon.vue'
import TicketResultRenderer from './tool-results/TicketResultRenderer.vue'
import TaskResultRenderer from './tool-results/TaskResultRenderer.vue'
import ErrorResultRenderer from './tool-results/ErrorResultRenderer.vue'

defineOptions({
  name: 'ToolResultMessage',
})

const props = defineProps({
  message: {
    type: Object,
    default: () => ({}),
  },
  showAvatar: {
    type: Boolean,
    default: true,
  },
})

const { t } = useI18n()

onMounted(() => {
  // Component mounted
})

// Extract result data from message metadata
const toolType = computed(() => props.message?.metadata?.toolType || ToolType.GENERIC)
const result = computed(() => props.message?.metadata?.result)

// Check if this is an error - uses shared utility from types
const isError = computed(() => isResultError(result.value))
// A card shows a record. A tool answers in plain text when it did not make the call (the user rejected a
// question it asked) or has nothing to show, and that text belongs to the agent's reply, not a card.
const isRecord = computed(() => {
  const value = result.value
  if (value && typeof value === 'object') return true
  try {
    const parsed = JSON.parse(value)
    return Boolean(parsed) && typeof parsed === 'object'
  } catch {
    return false
  }
})

// Select result component based on tool type
const resultComponent = computed(() => {
  const components = {
    [ToolType.CREATE_TICKET]: TicketResultRenderer,
    [ToolType.UPDATE_TICKET]: TicketResultRenderer,
    [ToolType.CREATE_INCIDENT]: TicketResultRenderer,
    [ToolType.UPDATE_INCIDENT]: TicketResultRenderer,
    [ToolType.CREATE_SERVICE_REQUEST]: TicketResultRenderer,
    [ToolType.UPDATE_SERVICE_REQUEST]: TicketResultRenderer,
    [ToolType.CREATE_TASK]: TaskResultRenderer,
    [ToolType.UPDATE_TASK]: TaskResultRenderer,
  }
  return components[toolType.value] || null // No fallback to prevent JSON display
})

// Handle view ticket click
const handleViewTicket = (ticketData) => {
  // View ticket action
}
</script>
