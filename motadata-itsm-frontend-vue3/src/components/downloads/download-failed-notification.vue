<template>
  <div class="text-left">
    <span class="text-white">{{ title }}: {{ trackingId }}</span>
  </div>
</template>

<script setup>
defineOptions({
  name: 'DownloadFailedNotification',
})

// Props
defineProps({
  trackingId: { type: [String, Number], required: true },
  title: { type: String, required: true },
})
</script>
