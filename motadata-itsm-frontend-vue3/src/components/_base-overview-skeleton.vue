<template>
  <div class="w-full flex flex-col gap-6">
    <div
      v-for="(section, index) in sections"
      :key="index"
      class="grid gap-4"
      :style="{ gridTemplateColumns: gridColumns(section) }"
    >
      <template v-for="n in section.count" :key="n">
        <!-- Stat tile: icon chip + label, value, hint -->
        <div
          v-if="section.kind === 'stat'"
          class="rounded-xl border border-line bg-[var(--widget-background)] p-4"
        >
          <div class="mb-3 flex items-center gap-2.5">
            <div class="skeleton-bone h-7 w-7 shrink-0 rounded-[10px]" />
            <div class="skeleton-bone h-3 rounded" :style="{ width: width(n, 0) }" />
          </div>
          <div class="skeleton-bone mb-2 h-6 w-[30%] rounded" />
          <div class="skeleton-bone h-2.5 rounded" :style="{ width: width(n, 1) }" />
        </div>

        <!-- Description card: title over a couple of text lines -->
        <div
          v-else-if="section.kind === 'text'"
          class="rounded-[10px] border border-line bg-[var(--widget-background)] p-5"
        >
          <div class="skeleton-bone mb-4 h-4 w-[180px] rounded" />
          <div class="skeleton-bone mb-2 h-3 w-[70%] rounded" />
          <div class="skeleton-bone h-3 w-[45%] rounded" />
        </div>

        <!-- Wide details card: title over a label/value field grid -->
        <div
          v-else-if="section.kind === 'fields'"
          class="rounded-[14px] border border-line bg-[var(--widget-background)] p-4"
        >
          <div class="mb-5 flex items-center gap-2.5">
            <div class="skeleton-bone h-7 w-7 shrink-0 rounded" />
            <div class="skeleton-bone h-4 w-[160px] rounded" />
          </div>
          <div
            class="grid gap-x-6 gap-y-4 grid-cols-[repeat(auto-fit,minmax(max(200px,calc((100%-4.5rem)/4)),1fr))]"
          >
            <div v-for="f in section.fields || 8" :key="f">
              <div class="skeleton-bone mb-2 h-2.5 w-[45%] rounded" />
              <div class="skeleton-bone h-3.5 rounded" :style="{ width: width(f, 2) }" />
            </div>
          </div>
        </div>

        <!-- Snapshot card: icon + label + view more, a count tile beside a short list -->
        <div
          v-else-if="section.kind === 'preview'"
          class="rounded-[10px] border border-line bg-[var(--widget-background)] p-4"
        >
          <div class="mb-4 flex items-center gap-2.5">
            <div class="skeleton-bone h-7 w-7 shrink-0 rounded" />
            <div class="skeleton-bone h-3.5 rounded" :style="{ width: width(n, 0) }" />
            <div class="skeleton-bone ml-auto h-3 w-[70px] rounded" />
          </div>
          <div class="flex items-center gap-4">
            <div class="skeleton-bone h-[88px] w-[104px] shrink-0 rounded-lg" />
            <div class="flex min-w-0 flex-1 flex-col gap-2">
              <div class="skeleton-bone h-7 rounded" />
              <div class="skeleton-bone h-3 w-[40%] rounded" />
            </div>
          </div>
        </div>

        <!-- Deployment card: status counters, then the breakdown cards. `split`
             stacks the counters 2x2 beside one breakdown; otherwise a row above two. -->
        <div
          v-else-if="section.kind === 'deployment'"
          class="rounded-[14px] border border-line bg-[var(--widget-background)] p-4"
        >
          <div class="mb-5 flex items-center gap-2.5">
            <div class="skeleton-bone h-7 w-7 shrink-0 rounded" />
            <div class="skeleton-bone h-4 w-[140px] rounded" />
            <div class="skeleton-bone ml-auto h-3 w-[70px] rounded" />
          </div>
          <div
            class="grid gap-4"
            :class="section.split ? 'grid-cols-[repeat(auto-fit,minmax(300px,1fr))]' : ''"
          >
            <div class="grid gap-3" :class="section.split ? 'grid-cols-2' : 'grid-cols-4'">
              <div
                v-for="tile in 4"
                :key="tile"
                class="flex flex-col items-center justify-center rounded-[10px] border border-line px-4 py-3"
                :class="{ 'min-h-[160px]': section.split }"
              >
                <div class="skeleton-bone mb-2 h-3 w-[50%] rounded" />
                <div class="skeleton-bone h-6 w-12 rounded" />
              </div>
            </div>
            <div
              class="grid gap-4"
              :class="section.split ? '' : 'grid-cols-[repeat(auto-fit,minmax(300px,1fr))]'"
            >
              <div
                v-for="card in section.split ? 1 : 2"
                :key="card"
                class="rounded-[10px] border border-line p-4"
              >
                <div class="mb-4 flex items-center gap-2.5">
                  <div class="skeleton-bone h-7 w-7 shrink-0 rounded" />
                  <div class="skeleton-bone h-4 w-[45%] rounded" />
                </div>
                <div class="skeleton-bone mb-3 h-2 rounded" />
                <div v-for="row in 4" :key="row" class="skeleton-bone mb-2 h-8 rounded last:mb-0" />
              </div>
            </div>
          </div>
        </div>

        <!-- Fact card: title + "view more", then label/value rows -->
        <div v-else class="rounded-[10px] border border-line bg-[var(--widget-background)] p-5">
          <div class="mb-4 flex items-center justify-between gap-3">
            <div class="skeleton-bone h-4 rounded" :style="{ width: width(n, 0) }" />
            <div class="skeleton-bone h-3 w-[70px] rounded" />
          </div>
          <div v-for="row in section.rows || 4" :key="row" class="mb-3 flex gap-4 last:mb-0">
            <div class="skeleton-bone h-3 w-[30%] rounded" />
            <div class="skeleton-bone h-3 rounded" :style="{ width: width(row, 1) }" />
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoOverviewSkeleton' })

// Each section is one grid row group: { kind: 'stat' | 'card' | 'text' | 'fields' |
// 'preview' | 'deployment', count, columns?, rows?, fields?, split? }. Defaults to three cards over a details card.
defineProps({
  sections: {
    type: Array,
    default: () => [
      { kind: 'card', count: 3 },
      { kind: 'fields', count: 1 },
    ],
  },
})

// Same wrap rule as the real overview grids: capped column count, wrapping on
// the grid's own width so the split panel collapses it too.
const gridColumns = ({ kind, count, columns }) => {
  const cols = Math.max(1, Math.min(columns || 3, count))
  if (cols === 1) return 'minmax(0, 1fr)'
  const min = kind === 'stat' ? 220 : 300
  return `repeat(auto-fill, minmax(max(${min}px, calc((100% - ${cols - 1}rem) / ${cols})), 1fr))`
}

const width = (index, variant) => {
  const widths = [
    ['45%', '60%', '35%', '55%', '40%', '50%'],
    ['55%', '40%', '65%', '45%', '60%', '50%'],
    ['70%', '55%', '80%', '60%', '75%', '65%'],
  ]
  return widths[variant][(index - 1) % widths[variant].length]
}
</script>
