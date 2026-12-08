<template>
  <div class="flex-1 flex min-h-0 overflow-hidden">
    <!-- Main Chat View -->
    <div class="flex-1 flex flex-col min-h-0 overflow-hidden">
      <!-- Messages Area -->
      <MessageList />

      <!-- Input Area -->
      <ChatInput
        ref="chatInputRef"
        :placeholder="waitingRun ? t('type_to_skip_pending') : undefined"
        :is-streaming="isStreaming"
        @send="$emit('send', $event)"
        @stop="$emit('stop')"
      />
    </div>

    <!-- Session History Sidebar -->
    <Transition name="slide-left">
      <div v-if="showSessionHistory" class="absolute inset-0 z-10 bg-[var(--nav-panel-bg)]">
        <SessionHistory :visible="showSessionHistory" @close="$emit('close-history')" />
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useAiChat } from '../composables/useAiChat'
import { useI18n } from '@/composables/useI18n'
import { findWaitingRun } from '@data/ai-chat'
import ChatInput from './ChatInput.vue'
import MessageList from './MessageList.vue'
import SessionHistory from './SessionHistory.vue'

defineOptions({
  name: 'ChatBody',
})

const props = defineProps({
  showSessionHistory: {
    type: Boolean,
    default: false,
  },
  isStreaming: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['send', 'stop', 'close-history'])

const aiChat = useAiChat()
const { t } = useI18n()
const waitingRun = computed(() => findWaitingRun(aiChat.messages.value))

// Ref for focus
const chatInputRef = ref(null)

// Expose focus method
function focus() {
  chatInputRef.value?.focus()
}

defineExpose({ focus })
</script>

<style scoped>
/* Session history slide from left */
.slide-left-enter-active,
.slide-left-leave-active {
  transition: transform 0.25s ease;
}

.slide-left-enter-from,
.slide-left-leave-to {
  transform: translateX(-100%);
}

.slide-left-enter-to,
.slide-left-leave-from {
  transform: translateX(0);
}
</style>
