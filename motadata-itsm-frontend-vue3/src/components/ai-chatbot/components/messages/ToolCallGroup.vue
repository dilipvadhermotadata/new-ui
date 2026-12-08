<template>
  <div class="flex flex-col gap-1 mt-2 mb-0 max-w-[85%]">
    <!-- Header -->
    <div class="flex items-center gap-2 select-none cursor-pointer group py-1" @click="toggle">
      <!-- Avatar Placeholder -->
      <div
        v-if="showAvatar"
        class="w-5 h-5 flex items-center justify-center flex-shrink-0 -ml-[7px]"
      >
        <AiGradientIcon name="ask-ai" class="!w-5 !h-5" />
      </div>
      <div v-else class="w-5 flex-shrink-0 -ml-[7px]" />

      <div class="reasoning-trail-header flex items-center gap-1">
        <span class="text-sm font-semibold tracking-wider text-neutral-lighter">
          {{ headerTitle }}
        </span>
        <MIcon
          name="chevron-right"
          class="transition-transform duration-300 text-neutral-lighter"
          :class="{ 'rotate-90': isOpen }"
          size="xs"
        />
      </div>
    </div>

    <!-- Body (Accordion) -->
    <div
      class="grid transition-[grid-template-rows] duration-300 ease-in-out"
      :class="isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'"
    >
      <div class="overflow-hidden">
        <!-- Inner Container: Timeline style (no card) -->
        <div class="ml-2 flex flex-col mt-2">
          <ToolCallMessage
            v-for="(step, index) in steps"
            :key="step.key"
            :message="step.message"
            :tool-call="step.toolCall"
            :show-avatar="false"
            :is-last="index === steps.length - 1"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AiGradientIcon from '@/components/ai/ai-gradient-icon.vue'
import ToolCallMessage from './ToolCallMessage.vue'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config'
import { MessageType, ToolCallStatus, toolDisplayName } from '../../types'
import { requirementKind } from '@data/ai-chat'

defineOptions({
  name: 'ToolCallGroup',
})

const props = defineProps({
  tools: {
    type: Array,
    required: true,
  },
  showAvatar: {
    type: Boolean,
    default: false,
  },
  defaultOpen: {
    type: Boolean,
    default: false,
  },
})

const { t } = useI18n()
const isOpen = ref(props.defaultOpen)

// Inject AI Chat state to access available tools
const aiChat = inject(AI_CHAT_INJECTION_KEY)
const availableTools = aiChat?.availableTools || { value: [] }

// A call the user refused (or left unanswered) never runs, so no event adds its step: it is drawn
// from the answered pause. An approved call gets its step from the tool events. A tool's question the
// user rejected is the exception: that call does run, to end itself, and its events would show it again
// as approved, so the drawn step is its only one.
const rejectedQuestions = computed(
  () =>
    new Set(
      (props.tools || [])
        .filter((msg) => msg.type === MessageType.PAUSED_RUN)
        .flatMap(({ metadata: { requirements = [], decisions = [] } = {} }) =>
          requirements.filter(
            (requirement) =>
              requirementKind(requirement) === 'tool_question' &&
              decisions?.some((d) => d.id === requirement.id && !d.confirmed)
          )
        )
        .map((requirement) => requirement.tool_execution?.tool_call_id)
    )
)

const steps = computed(() =>
  (props.tools || []).flatMap((msg) => {
    if (msg.type !== MessageType.PAUSED_RUN) {
      return rejectedQuestions.value.has(msg.metadata?.toolCallId)
        ? []
        : [{ key: msg.id, message: msg }]
    }
    const { requirements = [], decisions = [] } = msg.metadata || {}
    return requirements
      .filter((requirement) =>
        ['confirmation', 'tool_question'].includes(requirementKind(requirement))
      )
      .map((requirement) => ({
        requirement,
        decision: decisions.find((d) => d.id === requirement.id),
      }))
      .filter(({ decision }) => !decision?.confirmed)
      .map(({ requirement, decision }) => ({
        key: `${msg.id}_${requirement.id}`,
        toolCall: {
          toolName: requirement.tool_execution.tool_name,
          toolArgs: requirement.tool_execution.tool_args,
          status: ToolCallStatus.COMPLETED,
          confirmed: false,
          confirmationNote: decision?.note || null,
        },
      }))
  })
)

// Helper to get tool data (handling metadata nesting)
const getToolData = (tool) => tool.metadata || tool

// Auto-open when streaming (any tool is running or pending)
const isStreaming = computed(() => {
  return (
    props.tools &&
    props.tools.some((t) => {
      const data = getToolData(t)
      return data.status === ToolCallStatus.RUNNING
    })
  )
})

// Find the active tool being executed (last one that is running or pending)
const activeTool = computed(() => {
  if (!props.tools || props.tools.length === 0) return null

  // Look for the last tool that is running or pending
  const toolMsg = [...props.tools].reverse().find((t) => {
    const data = getToolData(t)
    return data.status === ToolCallStatus.RUNNING || data.status === ToolCallStatus.PENDING
  })

  return toolMsg || null
})

const headerTitle = computed(() => {
  if (isStreaming.value && activeTool.value) {
    const data = getToolData(activeTool.value)
    const toolName = toolDisplayName(availableTools.value, data.toolName || data.name)
    return toolName
      ? t('using_toolname', {
          toolName,
        })
      : t('reasoning_process')
  }
  return t('reasoning_process')
})

function toggle() {
  isOpen.value = !isOpen.value
}
</script>
