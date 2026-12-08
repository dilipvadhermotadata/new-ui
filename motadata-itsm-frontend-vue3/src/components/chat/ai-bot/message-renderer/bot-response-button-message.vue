<template>
  <div class="flex">
    <slot name="bot-avatar"></slot>
    <div class="content" :class="{ 'my-message': isMyMessage }">
      <MButton>{{ message.displayName }}</MButton>
    </div>
    <slot name="sender-avatar"></slot>
  </div>
</template>

<script setup>
defineProps({
  isMyMessage: { type: Boolean, default: false },
  message: { type: Object, required: true },
})
</script>
