<template>
  <div
    v-if="current && kind"
    class="bg-page rounded bordered border-neutral-lighter p-3 my-1"
    data-test="pending-run-panel"
  >
    <div
      v-if="kind !== 'question' || requirements.length > 1"
      class="flex items-start justify-between gap-2"
    >
      <h6 v-if="kind !== 'question'" class="text-primary mb-0 min-w-0 break-words">
        {{ heading }}
      </h6>
      <span v-else />
      <div class="flex items-center gap-2 flex-shrink-0">
        <span v-if="requirements.length > 1" class="text-neutral-light">
          {{ t('step_count', { current: step + 1, total: requirements.length }) }}
        </span>
        <MTag
          v-if="isToolCall"
          class="cursor-default"
          :closable="false"
          :style="waitingStyle"
          data-test="waiting"
        >
          {{ t('waiting_for_your_answer') }}
        </MTag>
      </div>
    </div>
    <component
      :is="steps[kind]"
      :key="current.id"
      :requirement="current"
      :disabled="isStreaming"
      @answer="answer"
    />
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useAiChat } from '../../composables/useAiChat'
import { useI18n } from '@/composables/useI18n'
import { requirementKind } from '@data/ai-chat'
import { toolDisplayName } from '../../types'
import { getTagStyleFromColor, colors } from '@/utils/color'
import { usePreferenceComputed } from '@/state/preference'
import ConfirmationStep from './ConfirmationStep.vue'
import QuestionStep from './QuestionStep.vue'
import InputStep from './InputStep.vue'
import ToolQuestionStep from './ToolQuestionStep.vue'

defineOptions({
  name: 'PendingRunPanel',
})

const steps = {
  confirmation: ConfirmationStep,
  question: QuestionStep,
  input: InputStep,
  tool_question: ToolQuestionStep,
}
const titles = {
  question: 'ai_agent_question',
  input: 'ai_agent_needs_details',
}

const props = defineProps({
  message: { type: Object, required: true },
})

const { t, tc } = useI18n()
const aiChat = useAiChat()

const requirements = computed(() => props.message.metadata?.requirements || [])
const step = ref(0)
const answers = reactive({})
const current = computed(() => requirements.value[step.value])
const kind = computed(() => (current.value ? requirementKind(current.value) : null))
const isToolCall = computed(() => ['confirmation', 'tool_question'].includes(kind.value))
const heading = computed(() =>
  isToolCall.value
    ? toolDisplayName(aiChat.availableTools?.value, current.value.tool_execution?.tool_name) ||
      tc('action')
    : t(titles[kind.value])
)
const isStreaming = computed(() => aiChat.isStreaming?.value)
const { theme } = usePreferenceComputed()
const waitingStyle = computed(() => getTagStyleFromColor(colors.orange, theme.value) || {})

watch(
  () => props.message.id,
  () => {
    step.value = 0
    Object.keys(answers).forEach((id) => delete answers[id])
  }
)

function answer(decision) {
  answers[decision.id] = decision
  if (step.value < requirements.value.length - 1) {
    step.value += 1
    return
  }
  aiChat.continueRun(
    props.message,
    requirements.value.map((requirement) => answers[requirement.id])
  )
}
</script>
