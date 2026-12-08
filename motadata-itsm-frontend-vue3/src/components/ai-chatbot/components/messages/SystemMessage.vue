<template>
  <div
    class="flex items-center gap-2 px-3 py-2 rounded-lg mx-auto max-w-[90%] ml-[27px]"
    :class="messageClasses"
  >
    <div class="flex-shrink-0" :class="iconClass">
      <MIcon :name="iconName" size="sm" />
    </div>
    <div class="text-xs leading-snug" :class="textClass">
      {{ displayContent }}
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'SystemMessage',
})

const props = defineProps({
  message: {
    type: Object,
    required: true,
  },
})

const { t } = useI18n()

// Determine message type from metadata
const messageType = computed(() => props.message?.metadata?.type || 'info')
const isError = computed(() => messageType.value === 'error' || props.message?.metadata?.isError)
const isCancelled = computed(() => messageType.value === 'cancelled')

// Dynamic display content with translations
const displayContent = computed(() => {
  // If there's content, use it
  if (props.message?.content) {
    return isError.value ? `⚠️ ${t('error')}: ${props.message.content}` : props.message.content
  }

  // Otherwise use translated defaults based on type
  if (isError.value) {
    return `⚠️ ${t('error')}: ${t('unknown_error_occurred')}`
  }
  if (isCancelled.value) {
    return t('run_was_cancelled')
  }

  return ''
})

// Dynamic styling based on message type
const messageClasses = computed(() => {
  if (isError.value) {
    return 'bg-[color-mix(in_srgb,var(--secondary-red)_8%,transparent)] border border-[color-mix(in_srgb,var(--secondary-red)_30%,transparent)]'
  }
  return 'bg-[var(--primary-faded-bg)]'
})

const iconClass = computed(() => {
  if (isError.value) {
    return 'text-[var(--secondary-red)]'
  }
  return 'text-primary'
})

const textClass = computed(() => {
  if (isError.value) {
    return 'text-[var(--page-text-color)]'
  }
  return 'text-[var(--neutral-regular)]'
})

const iconName = computed(() => {
  if (isError.value) {
    return 'times-circle'
  }
  if (isCancelled.value) {
    return 'ban'
  }
  return 'info-circle'
})
</script>
