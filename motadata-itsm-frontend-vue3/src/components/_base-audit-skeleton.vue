<template>
  <div class="w-full flex flex-col flex-1 min-h-0">
    <!-- Header: date range + filter/download buttons -->
    <div class="flex justify-end items-center px-2 py-2">
      <div class="flex-1 text-right">
        <div class="skeleton-bone h-3 rounded inline-block" style="width: 220px" />
      </div>
      <div class="flex items-center gap-2 ml-3">
        <div class="skeleton-bone rounded-full" style="width: 32px; height: 32px" />
        <div class="skeleton-bone rounded-full" style="width: 32px; height: 32px" />
      </div>
    </div>

    <!-- Timeline entries -->
    <div class="flex-1 min-h-0 px-2 pt-2">
      <div class="pl-6 relative">
        <!-- Timeline line -->
        <div
          class="absolute left-[12px] top-2 bottom-2 w-px"
          style="background: var(--border-color)"
        />

        <!-- Timeline items -->
        <div v-for="i in rows" :key="'audit-' + i" class="relative pb-6">
          <!-- Dot -->
          <div
            class="skeleton-bone rounded-full absolute"
            style="width: 10px; height: 10px; left: -17px; top: 5px"
          />

          <!-- Content line -->
          <div class="flex flex-wrap items-center gap-2">
            <!-- Avatar -->
            <div class="skeleton-bone rounded-full shrink-0" style="width: 24px; height: 24px" />
            <!-- User name -->
            <div class="skeleton-bone h-3 rounded" :style="{ width: nameWidth(i) }" />
            <!-- Action text -->
            <div class="skeleton-bone h-3 rounded" :style="{ width: actionWidth(i) }" />
            <!-- Separator dot -->
            <div class="skeleton-bone rounded-full shrink-0" style="width: 4px; height: 4px" />
            <!-- Timestamp -->
            <div class="skeleton-bone h-3 rounded" style="width: 160px" />
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div class="flex items-center gap-2 px-4 py-3 mt-auto">
      <div class="skeleton-bone rounded" style="width: 20px; height: 20px" />
      <div class="skeleton-bone rounded" style="width: 28px; height: 28px" />
      <div class="skeleton-bone rounded" style="width: 20px; height: 20px" />
      <div class="skeleton-bone rounded" style="width: 50px; height: 28px" />
      <div class="skeleton-bone h-3 rounded" style="width: 80px" />
      <div class="flex-1" />
      <div class="skeleton-bone h-3 rounded" style="width: 140px" />
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoAuditSkeleton' })

defineProps({
  rows: { type: Number, default: 5 },
})

const nameWidth = (i) => {
  const widths = ['56px', '64px', '48px', '72px', '52px']
  return widths[(i - 1) % widths.length]
}

const actionWidth = (i) => {
  const widths = ['280px', '340px', '220px', '300px', '260px']
  return widths[(i - 1) % widths.length]
}
</script>
