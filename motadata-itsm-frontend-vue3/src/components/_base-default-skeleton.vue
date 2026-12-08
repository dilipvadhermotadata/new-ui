<template>
  <div class="w-full py-4 px-4">
    <!-- Header bar -->
    <!-- <div class="flex items-center gap-3 mb-6">
      <div class="skeleton-bone rounded" style="width: 140px; height: 20px" />
      <div class="flex-1" />
      <div class="skeleton-bone rounded" style="width: 100px; height: 32px" />
    </div> -->

    <!-- Content blocks -->
    <div v-for="r in rows" :key="'r-' + r" class="mb-4">
      <div class="skeleton-bone h-3 rounded mb-2" :style="{ width: lineWidth(r, 0) }" />
      <div class="skeleton-bone h-2.5 rounded mb-2" :style="{ width: lineWidth(r, 1) }" />
      <div class="skeleton-bone h-2.5 rounded" :style="{ width: lineWidth(r, 2) }" />
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoDefaultSkeleton' })

defineProps({
  rows: { type: Number, default: 4 },
})

const lineWidth = (row, line) => {
  const widths = [
    ['90%', '75%', '60%'],
    ['70%', '85%', '50%'],
    ['80%', '65%', '70%'],
    ['60%', '80%', '55%'],
    ['75%', '70%', '65%'],
  ]
  return widths[(row - 1) % widths.length][line]
}
</script>
