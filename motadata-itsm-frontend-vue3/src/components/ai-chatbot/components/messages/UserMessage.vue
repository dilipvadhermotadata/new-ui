<template>
  <div class="user-message flex items-center justify-end gap-2">
    <!-- Action buttons - LEFT side of message -->
    <div class="message-actions flex items-center gap-1">
      <MTooltip>
        <template #trigger>
          <button
            class="flex items-center justify-center w-7 h-7 p-0 text-[var(--neutral-regular)] border-none rounded bg-transparent cursor-pointer transition-colors duration-150 hover:text-[var(--page-text-color)] hover:bg-[var(--neutral-lightest)]"
            @click="handleCopy"
          >
            <MIcon :name="copied ? 'check' : 'copy'" />
          </button>
        </template>
        {{ copied ? t('copied') : t('copy') }}
      </MTooltip>
    </div>

    <!-- Message bubble -->
    <div
      class="max-w-[85%] px-4 py-2 bg-[var(--neutral-lightest)] text-[var(--page-text-color)] rounded-lg"
    >
      <p class="m-0 text-[13px] font-medium leading-relaxed whitespace-pre-wrap break-words">
        {{ message.content }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'

defineOptions({
  name: 'UserMessage',
})

const props = defineProps({
  message: {
    type: Object,
    required: true,
  },
})

const { t } = useI18n()
const copied = ref(false)

// Copy message to clipboard
async function handleCopy() {
  try {
    copyToClipboard(props.message.content)
    copied.value = true

    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {}
}
</script>

<style scoped>
.message-actions {
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease;
}

.user-message:hover .message-actions {
  opacity: 1;
  visibility: visible;
}
</style>
