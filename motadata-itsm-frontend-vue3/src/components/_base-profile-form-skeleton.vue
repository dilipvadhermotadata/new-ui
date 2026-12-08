<template>
  <div class="w-full h-full flex flex-col">
    <!-- Page Header -->
    <div class="flex items-center justify-between px-4 py-3">
      <div class="flex items-center gap-2">
        <div class="skeleton-bone w-5 h-5 rounded-sm" />
        <div class="skeleton-bone w-36 h-5 rounded-sm" />
      </div>
      <div class="flex items-center gap-2">
        <div class="skeleton-bone w-20 h-8 rounded" />
        <div class="skeleton-bone w-20 h-8 rounded" />
      </div>
    </div>

    <!-- Divider -->
    <div class="px-4">
      <div class="border-b border-solid border-[var(--border-color)]" />
    </div>

    <!-- Body -->
    <div class="flex-1 min-h-0 px-4 pt-4" style="max-width: 66.66%">
      <div class="flex items-start gap-4">
        <!-- Avatar -->
        <div class="shrink-0 flex flex-col items-center">
          <div class="skeleton-bone rounded" style="width: 120px; height: 120px" />
          <div class="flex items-center gap-2 mt-2">
            <div class="skeleton-bone w-12 h-3 rounded" />
            <div class="skeleton-bone w-1 h-3 rounded" />
            <div class="skeleton-bone w-14 h-3 rounded" />
          </div>
        </div>

        <!-- Form Fields -->
        <div class="flex-1 min-w-0">
          <!-- Full-width fields -->
          <div v-for="i in fullWidthCount" :key="'fw-' + i" class="mb-5">
            <div
              class="skeleton-bone h-3 rounded mb-2"
              :style="{ width: fullWidthLabelWidth(i) }"
            />
            <div class="skeleton-bone w-full h-8 rounded" />
          </div>

          <!-- Two-column field rows -->
          <div v-for="r in twoColRows" :key="'r-' + r" class="flex gap-4 mb-5">
            <div class="flex-1">
              <div
                class="skeleton-bone h-3 rounded mb-2"
                :style="{ width: halfLabelWidth(r, 1) }"
              />
              <div class="skeleton-bone w-full h-8 rounded" />
            </div>
            <div class="flex-1">
              <div
                class="skeleton-bone h-3 rounded mb-2"
                :style="{ width: halfLabelWidth(r, 2) }"
              />
              <div class="skeleton-bone w-full h-8 rounded" />
            </div>
          </div>

          <!-- Textarea / Rich text editor -->
          <div class="mb-5">
            <div class="skeleton-bone w-16 h-3 rounded mb-2" />
            <div class="skeleton-bone w-full rounded" style="height: 140px" />
            <!-- Toolbar -->
            <div class="flex items-center gap-2 mt-1">
              <div v-for="t in 8" :key="'tb-' + t" class="skeleton-bone w-5 h-5 rounded" />
            </div>
          </div>

          <!-- More two-column rows after textarea -->
          <div v-for="r in bottomRows" :key="'br-' + r" class="flex gap-4 mb-5">
            <div class="flex-1">
              <div
                class="skeleton-bone h-3 rounded mb-2"
                :style="{ width: bottomLabelWidth(r, 1) }"
              />
              <div class="skeleton-bone w-full h-8 rounded" />
            </div>
            <div class="flex-1">
              <div
                class="skeleton-bone h-3 rounded mb-2"
                :style="{ width: bottomLabelWidth(r, 2) }"
              />
              <div class="skeleton-bone w-full h-8 rounded" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoProfileFormSkeleton' })

defineProps({
  fullWidthCount: { type: Number, default: 2 },
  twoColRows: { type: Number, default: 4 },
  bottomRows: { type: Number, default: 2 },
})

const fullWidthLabelWidth = (i) => {
  const widths = ['44px', '28px', '60px']
  return widths[(i - 1) % widths.length]
}

const halfLabelWidth = (row, col) => {
  const widths = [
    ['44px', '80px'],
    ['80px', '40px'],
    ['60px', '64px'],
    ['120px', '56px'],
  ]
  return widths[(row - 1) % widths.length][col - 1]
}

const bottomLabelWidth = (row, col) => {
  const widths = [
    ['72px', '52px'],
    ['160px', '92px'],
  ]
  return widths[(row - 1) % widths.length][col - 1]
}
</script>
