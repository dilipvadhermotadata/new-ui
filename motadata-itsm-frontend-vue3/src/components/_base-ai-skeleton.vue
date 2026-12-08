<template>
  <div class="w-full px-4 py-4 space-y-3">
    <div v-for="n in bars" :key="n" class="skeleton-shimmer--ai h-2.5 w-full rounded" />
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoAiSkeleton' })

defineProps({
  bars: { type: Number, default: 2 },
})
</script>
