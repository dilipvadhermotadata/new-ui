<template>
  <div
    class="flex items-center justify-between px-4 py-3.5 text-[var(--page-text-color)] flex-shrink-0 border-b border-[var(--border-color)]"
  >
    <!-- Left: Icon and Title -->
    <div class="flex items-center gap-2.5">
      <div class="flex items-center justify-center">
        <AiGradientIcon name="ask-ai" class="text-[24px] w-5 h-5" />
      </div>
      <span class="text-base font-semibold text-[var(--page-text-color)]">{{
        title || t('serviceops_ai')
      }}</span>
    </div>

    <!-- Right: Actions -->
    <div class="flex gap-1">
      <!-- New chat button -->
      <MTooltip>
        <template #trigger>
          <MButton
            shape="circle"
            variant="transparent"
            class="!w-7 !h-7 !min-w-0 !text-[var(--neutral-regular)] small-icon-button hover:!text-[var(--primary)] hover:!bg-[var(--primary-lightest)]"
            @click="$emit('new-chat')"
          >
            <MIcon name="add-chat" size="xl" />
          </MButton>
        </template>
        {{ t('new_chat') }}
      </MTooltip>

      <!-- History button -->
      <MTooltip>
        <template #trigger>
          <MButton
            shape="circle"
            variant="transparent"
            class="!w-7 !h-7 !min-w-0 !text-[var(--neutral-regular)] small-icon-button hover:!text-[var(--primary)] hover:!bg-[var(--primary-lightest)]"
            @click="$emit('toggle-history')"
          >
            <MIcon name="history" size="md" />
          </MButton>
        </template>
        {{ t('chat_history') }}
      </MTooltip>

      <!-- Panel/Float mode toggle - DISABLED FOR NOW -->
      <!-- <MButton
        shape="circle"
        variant="text"
        class="!w-7 !h-7 !min-w-0 !text-[var(--neutral-regular)] hover:!text-[var(--neutral-dark)] hover:!bg-[var(--neutral-lightest)]"
        :title="isPanelMode ? t('switch_to_float_mode') : t('switch_to_panel_mode')"
        @click="$emit('toggle-panel-mode')"
      >
        <MIcon :name="isPanelMode ? 'compress-alt' : 'expand-alt'" size="md" />
      </MButton> -->

      <!-- Close button -->
      <MTooltip>
        <template #trigger>
          <MButton
            shape="circle"
            variant="transparent"
            class="!w-7 !h-7 !min-w-0 !text-[var(--neutral-regular)] small-icon-button hover:!text-secondary-red hover:!bg-[var(--secondary-red-hover)]"
            @click="$emit('close')"
          >
            <MIcon name="times" size="md" />
          </MButton>
        </template>
        {{ t('close') }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import AiGradientIcon from '@/components/ai/ai-gradient-icon.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'AiChatHeader',
})

const { t } = useI18n()

defineProps({
  title: {
    type: String,
    default: '',
  },
  isMinimized: {
    type: Boolean,
    default: false,
  },
  isStreaming: {
    type: Boolean,
    default: false,
  },
  isPanelMode: {
    type: Boolean,
    default: false,
  },
})

defineEmits([
  'minimize',
  'maximize',
  'close',
  'clear',
  'toggle-panel-mode',
  'toggle-history',
  'new-chat',
])
</script>

<style scoped>
/* Streaming dots animation - keep as CSS for keyframes */
.streaming-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--primary);
  animation: bounce 1.4s ease-in-out infinite;
}

.streaming-dot.delay-1 {
  animation-delay: 0.2s;
}

.streaming-dot.delay-2 {
  animation-delay: 0.4s;
}

@keyframes bounce {
  0%,
  80%,
  100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-4px);
  }
}
</style>
