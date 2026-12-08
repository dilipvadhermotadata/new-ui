<template>
  <div class="flex items-start gap-1.5">
    <!-- Ask AI Icon -->
    <div v-if="showAvatar" class="w-5 h-5 flex items-center justify-center flex-shrink-0 -ml-[7px]">
      <AiGradientIcon name="ask-ai" class="!w-5 !h-5" />
    </div>

    <!-- Content with conditional left margin to align with messages that have avatars -->
    <div class="flex-1 relative min-w-0 max-w-[90%]" :class="showAvatar ? '' : 'ml-[19px]'">
      <div v-if="message.content" class="message-text" v-html="renderedContent" />

      <!-- Typing indicator -->
      <div v-else class="flex items-center gap-2 py-0.5">
        <div class="loading-spinner" />
        <span class="text-sm text-[var(--neutral-regular)]">{{ t('analyzing') }}</span>
      </div>

      <!-- Cursor blink -->
      <span v-if="message.content" class="cursor" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { renderMarkdownSimple } from '../../utils/markdown'
import { useI18n } from '@/composables/useI18n'
import AiGradientIcon from '@/components/ai/ai-gradient-icon.vue'

defineOptions({
  name: 'StreamingMessage',
})

const props = defineProps({
  message: {
    type: Object,
    required: true,
  },
  showAvatar: {
    type: Boolean,
    default: true,
  },
})

const { t } = useI18n()

// Render markdown
const renderedContent = computed(() => renderMarkdownSimple(props.message.content))
</script>

<style scoped>
/* Cursor blink animation */
.cursor {
  display: inline-block;
  width: 2px;
  height: 16px;
  background: var(--primary);
  margin-left: 2px;
  vertical-align: text-bottom;
  animation: blink 0.8s step-end infinite;
}

@keyframes blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0;
  }
}

/* Loading spinner */
.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--neutral-lighter);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
