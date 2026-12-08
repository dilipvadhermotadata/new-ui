<template>
  <div v-if="variant === 'radial'" class="flex h-full min-h-[320px] w-full flex-1 flex-col">
    <div
      class="flex flex-shrink-0 items-center gap-2 border-b border-[var(--border-color)] bg-[var(--page-background-color)] px-6 py-3"
    >
      <div class="skeleton-bone h-8 w-[260px] rounded" />
      <div class="skeleton-bone h-8 w-24 rounded" />
      <div class="ml-auto skeleton-bone h-8 w-28 rounded" />
      <div v-for="n in 4" :key="`tb-${n}`" class="skeleton-bone h-8 w-8 rounded" />
    </div>

    <div class="flex flex-1 items-center justify-center overflow-hidden">
      <div class="relative h-[380px] w-[520px] shrink-0">
        <svg class="absolute inset-0" width="520" height="380" fill="none" aria-hidden="true">
          <path
            v-for="(node, i) in RADIAL_NODES"
            :key="`e-${i}`"
            :d="node.edge"
            class="stroke-[var(--border-color)]"
            stroke-width="1.5"
          />
        </svg>

        <div
          v-for="(node, i) in RADIAL_NODES"
          :key="`n-${i}`"
          class="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2"
          :style="{ left: `${node.x}px`, top: `${node.y}px` }"
        >
          <div
            class="radial-node flex h-14 w-14 items-center justify-center rounded-full border-2 border-[var(--border-color)] bg-[var(--page-background-color)]"
          >
            <div class="skeleton-bone h-5 w-5 rounded" />
          </div>
          <div class="skeleton-bone h-2.5 w-16 rounded" />
        </div>

        <div
          class="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2"
          :style="{ left: `${CENTRE.x}px`, top: `${CENTRE.y}px` }"
        >
          <div class="skeleton-bone h-16 w-16 rounded-xl" />
          <div class="skeleton-bone h-3 w-32 rounded" />
          <div class="skeleton-bone h-2.5 w-16 rounded opacity-60" />
        </div>
      </div>
    </div>
  </div>

  <div
    v-else
    class="flex h-full min-h-[320px] w-full flex-1 items-center justify-center overflow-hidden"
  >
    <div class="flex items-center">
      <div class="flex flex-col gap-6">
        <div v-for="n in sideCount" :key="`l-${n}`" class="flex items-center">
          <div :class="NODE_CLASS">
            <div class="skeleton-bone h-8 w-8 shrink-0 rounded-md" />
            <div class="min-w-0 flex-1">
              <div class="skeleton-bone mb-2 h-3 w-3/5 rounded" />
              <div class="skeleton-bone h-2.5 w-4/5 rounded opacity-60" />
            </div>
          </div>
          <div :class="CONNECTOR_CLASS" />
        </div>
      </div>

      <div :class="[NODE_CLASS, 'w-60']">
        <div class="skeleton-bone h-10 w-10 shrink-0 rounded-md" />
        <div class="min-w-0 flex-1">
          <div class="skeleton-bone mb-2 h-3.5 w-2/5 rounded" />
          <div class="skeleton-bone h-2.5 w-4/5 rounded opacity-60" />
        </div>
      </div>

      <div class="flex flex-col gap-6">
        <div v-for="n in sideCount" :key="`r-${n}`" class="flex items-center">
          <div :class="CONNECTOR_CLASS" />
          <div :class="NODE_CLASS">
            <div class="skeleton-bone h-8 w-8 shrink-0 rounded-md" />
            <div class="min-w-0 flex-1">
              <div class="skeleton-bone mb-2 h-3 w-3/5 rounded" />
              <div class="skeleton-bone h-2.5 w-4/5 rounded opacity-60" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoGraphSkeleton' })

defineProps({
  // `tree`: superseded-style cards either side of a centre card.
  // `radial`: relationship-graph toolbar over a centre node with round satellites.
  variant: { type: String, default: 'tree' },
  // Placeholder nodes on each side of the centre node (tree variant only).
  sideCount: { type: Number, default: 3 },
})

const NODE_CLASS =
  'flex w-52 items-center gap-3 rounded-lg border border-solid border-[var(--border-color)] bg-[var(--page-background-color)] px-3 py-2.5'
const CONNECTOR_CLASS = 'h-px w-12 shrink-0 bg-[var(--border-color)]'

const CENTRE = { x: 260, y: 200 }
// Curved edges run from the centre to each satellite, as the force layout draws them.
const RADIAL_NODES = [
  { x: 260, y: 40 },
  { x: 80, y: 320 },
  { x: 440, y: 320 },
  { x: 450, y: 110 },
].map((n) => ({
  ...n,
  edge: `M ${CENTRE.x} ${CENTRE.y} Q ${(CENTRE.x + n.x) / 2 + 30} ${(CENTRE.y + n.y) / 2 - 20} ${n.x} ${n.y}`,
}))
</script>
