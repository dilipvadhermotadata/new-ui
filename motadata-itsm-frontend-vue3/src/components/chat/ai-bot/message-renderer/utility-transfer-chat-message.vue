<template>
  <div class="flex">
    <slot name="bot-avatar"></slot>
    <div
      class="content"
      :class="{ 'my-message': isMyMessage }"
      v-html="sanitizeHtml(message.message)"
    ></div>
    <slot name="sender-avatar"></slot>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { sanitizeHtml } from '@/composables/useSanitize'
import emitter from '@/utils/emitter'

// Props
defineProps({
  isMyMessage: { type: Boolean, default: false },
  message: { type: Object, required: true },
})

// Lifecycle
onMounted(() => {
  emitter.emit('app:transfer-chat')
})
</script>
