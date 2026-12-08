<template>
  <!-- Sentiment popover - shown for both valid sentiments and error statuses -->
  <MPopover
    v-if="sentiment"
    placement="bottom"
    trigger="hover"
    :overlay-class-name="overlayClassName"
  >
    <template #trigger>
      <span
        class="inline-flex text-lg cursor-pointer mx-1.5 transition-transform duration-200 hover:scale-110"
      >
        <MIcon v-if="isErrorStatus" name="exclamation-triangle" size="sm" class="text-warning" />
        <span v-else class="text-lg">{{ sentimentIcon }}</span>
      </span>
    </template>
    <template #content>
      <div
        :class="[
          'p-3 rounded-lg bg-[var(--page-background-color)] relative',
          { 'w-[380px]': showRegenerateReasonButton || showRetryButton },
        ]"
      >
        <div
          class="flex items-center gap-3 font-semibold text-lg"
          style="color: var(--ai-color-primary)"
        >
          <span>{{ t(isOverallSentiment ? 'overall_sentiment' : 'sentiment') }}</span>
        </div>
        <div class="pt-4">
          <div
            v-if="!isErrorStatus"
            class="flex items-center gap-4"
            :class="{ 'mb-4': sentimentReason || showRegenerateReasonButton }"
          >
            <span class="text-4xl leading-none">{{ sentimentIcon }}</span>
            <div>
              <span class="text-2xl font-bold capitalize" :style="{ color: sentimentColor }">
                {{ t(displayText) }}
              </span>
            </div>
          </div>
          <!-- Error message text for error statuses -->
          <div
            v-if="isErrorStatus"
            class="text-sm leading-6 mb-4"
            style="color: var(--page-text-color)"
          >
            {{ t(displayText) }}
            {{ isGuardrailsViolation ? `(${t('pii_violation')})` : '' }}
          </div>
          <div
            v-if="sentimentReason && !isErrorStatus"
            class="text-base leading-7 mb-4"
            style="color: var(--page-text-color)"
          >
            {{ sentimentReason }}
          </div>
          <!-- Message when sentiment reason is missing -->
          <div
            v-if="showRegenerateReasonButton && !isErrorStatus"
            class="text-sm leading-6 mb-4"
            style="color: var(--page-text-color)"
          >
            {{ t('failed_to_generate_sentiment_reason') }}
          </div>
          <!-- Retry Sentiment Button - shown when sentiment is error status -->
          <div
            v-if="showRetryButton"
            class="mt-3 pt-3 border-t border-[var(--border-color)] flex w-full justify-end"
          >
            <MButton
              variant="primary"
              size="small"
              :loading="retrying"
              :disabled="!isRetryEnabled"
              class="w-fit"
              @click.stop="handleRetrySentiment"
            >
              <span>{{ t('try_again') }}</span>
            </MButton>
          </div>
          <!-- Regenerate Sentiment Reason Button - shown when ticket is closed and no reason -->
          <div
            v-if="showRegenerateReasonButton"
            class="mt-3 pt-3 border-t border-[var(--border-color)] flex w-full justify-end"
          >
            <MButton
              variant="primary"
              size="small"
              :loading="regeneratingReason"
              :disabled="!isRetryEnabled"
              class="w-fit"
              @click.stop="handleRegenerateSentimentReason"
            >
              <span>{{ t('try_again') }}</span>
            </MButton>
          </div>
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { SENTIMENT_CONFIG } from '@/data/ticket'
import {
  retrySentimentApi,
  retrySentimentReasonApi,
} from '@/modules/ai-management/ai-management-api'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'
import constants from '@/constants'

defineOptions({
  name: 'SentimentIndicator',
})

const { t } = useI18n()

const props = defineProps({
  sentiment: {
    type: String,
    default: undefined,
  },
  sentimentReason: {
    type: String,
    default: undefined,
  },
  isOverallSentiment: {
    type: Boolean,
    default: false,
  },
  model: {
    type: String,
    default: undefined,
  },
  resourceId: {
    type: Number,
    default: undefined,
  },
  isTicketClosed: {
    type: Boolean,
    default: false,
  },
})

const { isEnabled: isRetryEnabled } = useAiTextIntelligenceComputed(constants.AI_SENTIMENT_ANALYSIS)

const emit = defineEmits(['retry-success', 'regenerate-reason-success'])

const retrying = ref(false)
const regeneratingReason = ref(false)

// Error statuses that should trigger retry button
const ERROR_STATUSES = ['common_error', 'guardrails_violation']

// Check if sentiment is an error status
const isErrorStatus = computed(() => {
  if (!props.sentiment) return false
  const sentimentLower = props.sentiment.toLowerCase()
  return ERROR_STATUSES.includes(sentimentLower)
})

const isGuardrailsViolation = computed(() => {
  if (!props.sentiment) return false
  const sentimentLower = props.sentiment.toLowerCase()
  return sentimentLower === 'guardrails_violation'
})

// Only show sentiment popover for valid sentiment values (not errors)
const isValidSentiment = computed(() => {
  return props.sentiment && !isErrorStatus.value
})

// Show retry button when sentiment is an error status
const showRetryButton = computed(() => {
  return isErrorStatus.value && props.model && props.resourceId !== undefined
})

// Show regenerate reason button when:
// 1. Has valid sentiment but no reason
// 2. Ticket is closed (for overall sentiment) OR always show for regular sentiment
// 3. Model and resourceId are available
const showRegenerateReasonButton = computed(() => {
  if (!props.isOverallSentiment) return false
  return (
    isValidSentiment.value &&
    !props.sentimentReason &&
    props.model &&
    props.resourceId !== undefined &&
    props.isTicketClosed
  )
})

const sentimentIcon = computed(() => {
  if (!props.sentiment) return null
  const sentiment = props.sentiment.toLowerCase()
  return SENTIMENT_CONFIG[sentiment]?.icon || SENTIMENT_CONFIG.neutral.icon
})

const sentimentColor = computed(() => {
  if (!props.sentiment) return null
  const sentiment = props.sentiment.toLowerCase()
  return SENTIMENT_CONFIG[sentiment]?.color || SENTIMENT_CONFIG.neutral.color
})

const sentiment = computed(() => {
  if (!props.sentiment) return null
  return props.sentiment
})

// Display text for sentiment - show error messages for error statuses
const displayText = computed(() => {
  if (isErrorStatus.value) {
    return !showRegenerateReasonButton.value
      ? 'failed_to_generate_sentiment'
      : 'failed_to_generate_justification'
  }
  return sentiment.value
})

// Overlay class name for the popover
const overlayClassName = computed(() => {
  const widthClass = isErrorStatus.value
    ? 'max-w-[420px]'
    : !props.sentimentReason && !showRegenerateReasonButton.value
      ? '!max-w-xs !w-max'
      : 'max-w-[420px]'

  return `${widthClass} !bg-transparent !shadow-none`
})

const handleRetrySentiment = async () => {
  if (!props.model || props.resourceId === undefined) return

  retrying.value = true
  try {
    const result = await retrySentimentApi(props.model, props.resourceId)
    emit('retry-success', true)
  } catch (error) {
    console.error('Failed to retry sentiment:', error)
  } finally {
    retrying.value = false
  }
}

const handleRegenerateSentimentReason = async () => {
  if (!props.model || props.resourceId === undefined) return

  regeneratingReason.value = true
  try {
    const result = await retrySentimentReasonApi(props.model, props.resourceId)
    emit('regenerate-reason-success', true)
  } catch (error) {
  } finally {
    regeneratingReason.value = false
  }
}
</script>
