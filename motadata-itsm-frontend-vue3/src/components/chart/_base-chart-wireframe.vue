<template>
  <!-- static chart illustration in tints of one colour; stretches to fill its box -->
  <div class="lpc flex flex-col flex-1 min-w-0 min-h-0 gap-[7px] px-3 py-2.5" aria-hidden="true">
    <div v-if="kind === 'donut'" class="flex flex-1 min-h-0 items-center justify-center">
      <div class="lpc-donut relative h-full aspect-square rounded-full">
        <div
          class="lpc-hole absolute inset-[27%] rounded-full flex flex-col items-center justify-center gap-1"
        >
          <span class="lpc-stub lpc-total w-[54%] h-2" />
          <span class="lpc-stub w-[34%]" />
        </div>
      </div>
    </div>
    <template v-else>
      <div class="flex flex-1 min-h-0 gap-1.5">
        <div
          class="flex flex-none flex-col items-end w-2.5"
          :class="kind === 'hbar' ? 'justify-around' : 'justify-between'"
        >
          <span v-for="i in kind === 'hbar' ? 4 : 5" :key="i" class="lpc-stub w-2.5" />
        </div>
        <svg
          class="flex-1 min-w-0 h-full block overflow-visible"
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
        >
          <template v-if="kind === 'hbar'">
            <path
              v-for="x in [0, 25, 50, 75, 100]"
              :key="`gx${x}`"
              class="lpc-grid"
              :d="`M${x},0 V60`"
              vector-effect="non-scaling-stroke"
            />
            <rect
              v-for="b in HBARS"
              :key="`hb${b.y}`"
              class="lpc-s2"
              x="0"
              :y="b.y"
              :width="b.w"
              height="8"
            />
          </template>
          <template v-else>
            <path
              v-for="y in [2, 16.5, 31, 45.5, 60]"
              :key="`g${y}`"
              class="lpc-grid"
              :d="`M0,${y} H100`"
              vector-effect="non-scaling-stroke"
            />
            <template v-if="kind === 'stack'">
              <rect
                v-for="r in STACKS"
                :key="r.key"
                :class="r.cls"
                :x="r.x"
                :y="r.y"
                width="9"
                :height="r.h"
              />
            </template>
            <template v-else>
              <path class="lpc-series" :d="LINE_D" vector-effect="non-scaling-stroke" />
              <path
                v-for="p in LINE"
                :key="`m${p[0]}`"
                class="lpc-mark"
                :d="`M${p[0]},${p[1]} l0.01,0`"
                vector-effect="non-scaling-stroke"
              />
              <path
                v-for="p in LINE"
                :key="`mi${p[0]}`"
                class="lpc-mark-in"
                :d="`M${p[0]},${p[1]} l0.01,0`"
                vector-effect="non-scaling-stroke"
              />
            </template>
          </template>
        </svg>
      </div>
      <div
        class="flex flex-none pl-4"
        :class="kind === 'line' || kind === 'hbar' ? 'justify-between' : ''"
      >
        <span
          v-for="i in kind === 'line' ? 6 : kind === 'hbar' ? 5 : 4"
          :key="i"
          class="flex"
          :class="{ 'flex-1 justify-center': kind === 'stack' }"
        >
          <i class="lpc-stub w-2.5" />
        </span>
      </div>
    </template>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoChartWireframe' })

defineProps({
  // line · donut · hbar · stack
  kind: { type: String, required: true },
})

const HBARS = [
  { y: 3.5, w: 82 },
  { y: 18.5, w: 46 },
  { y: 33.5, w: 64 },
  { y: 48.5, w: 27 },
]
const LINE = [
  [6, 38],
  [23.6, 26],
  [41.2, 30],
  [58.8, 16],
  [76.4, 20],
  [94, 12],
]
const LINE_D = LINE.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')
const SERIES = ['lpc-s1', 'lpc-s3', 'lpc-mid', 'lpc-s2']
const STACKS = [
  [3, 1, 2, 5],
  [3, 3, 3, 8],
  [3, 3, 2, 6],
  [1, 1, 1, 3],
].flatMap((col, ci) => {
  let y = 60
  return col.map((v, si) => {
    const h = (v / 18) * 58
    y -= h
    return { x: ci * 25 + 8, y, h, cls: SERIES[si], key: `${ci}-${si}` }
  })
})
</script>

<style scoped>
/* every shade is a tint of the text colour, so one token themes the whole wireframe */
.lpc {
  color: var(--neutral-light);

  --lpc-1: color-mix(in srgb, currentColor 60%, transparent);
  --lpc-2: color-mix(in srgb, currentColor 30%, transparent);
  --lpc-3: color-mix(in srgb, currentColor 16%, transparent);
  --lpc-mid: color-mix(in srgb, currentColor 45%, transparent);
  --lpc-grid: color-mix(in srgb, currentColor 12%, transparent);
}

.lpc-stub {
  flex: none;
  height: 4px;
  border-radius: 2px;
  background: var(--lpc-3);
}
.lpc-total {
  background: var(--lpc-2);
}
.lpc-grid {
  fill: none;
  stroke: var(--lpc-grid);
  stroke-width: 1;
}
.lpc-s1 {
  fill: var(--lpc-1);
}
.lpc-s2 {
  fill: var(--lpc-2);
}
.lpc-s3 {
  fill: var(--lpc-3);
}
.lpc-mid {
  fill: var(--lpc-mid);
}
.lpc-series {
  fill: none;
  stroke: var(--lpc-1);
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.lpc-mark {
  stroke: var(--lpc-1);
  stroke-width: 7;
  stroke-linecap: round;
}
.lpc-mark-in {
  stroke: var(--common-widget-bg);
  stroke-width: 3.5;
  stroke-linecap: round;
}
.lpc-donut {
  background: conic-gradient(
    var(--lpc-1) 0 142deg,
    var(--lpc-2) 142deg 250deg,
    var(--lpc-3) 250deg 318deg,
    var(--lpc-2) 318deg 360deg
  );
}
.lpc-hole {
  background: var(--common-widget-bg);
}
</style>
