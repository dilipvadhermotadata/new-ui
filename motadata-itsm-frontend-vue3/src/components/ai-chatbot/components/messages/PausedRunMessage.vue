<template>
  <PendingRunPanel v-if="!message.metadata?.decisions" :message="message" />
</template>

<script setup>
import PendingRunPanel from '../paused-run/PendingRunPanel.vue'

defineOptions({
  name: 'PausedRunMessage',
})

defineProps({
  message: { type: Object, required: true },
})
</script>
