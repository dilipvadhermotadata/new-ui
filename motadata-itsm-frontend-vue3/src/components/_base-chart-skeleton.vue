<template>
  <div class="w-full h-full min-h-[180px] flex flex-col p-2">
    <div class="skeleton-shimmer h-[14px] w-[35%] rounded mb-4" />
    <div class="flex-1 flex gap-2 min-h-0">
      <div class="flex flex-col justify-between py-1">
        <div v-for="i in 5" :key="i" class="skeleton-shimmer w-6 h-2 rounded" />
      </div>
      <div
        class="flex-1 flex items-end gap-3 border-l border-b border-solid border-[var(--border-color,#f0f0f0)] px-3"
      >
        <div v-for="(h, i) in barHeights" :key="i" class="flex-1 flex items-end h-full">
          <div
            class="skeleton-shimmer w-full rounded-t min-h-[12px]"
            :style="{ height: h + '%' }"
          />
        </div>
      </div>
    </div>
    <div class="flex gap-3 pt-2 pl-8">
      <div v-for="i in bars" :key="i" class="skeleton-shimmer flex-1 h-2 rounded" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({ name: 'FlotoChartSkeleton' })

const props = defineProps({
  bars: { type: Number, default: 6 },
})

const chartTypes = ['bar', 'line', 'pie']

const chartType = computed(() => {
  return chartTypes[Math.floor(Math.random() * chartTypes.length)]
})

const barHeights = computed(() => {
  const heights = [65, 85, 45, 70, 55, 90, 40, 75]
  return Array.from({ length: props.bars }, (_, i) => heights[i % heights.length])
})
</script>
