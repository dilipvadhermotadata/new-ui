<template>
  <div class="flex">
    <slot name="bot-avatar"></slot>
    <div
      class="content"
      :class="{ 'my-message': isMyMessage }"
      v-html="sanitizeHtml(message.message)"
    />
    <slot name="sender-avatar"></slot>
  </div>
</template>

<script setup>
import { sanitizeHtml } from '@/composables/useSanitize'

defineProps({
  isMyMessage: { type: Boolean, default: false },
  message: { type: Object, required: true },
})
</script>
