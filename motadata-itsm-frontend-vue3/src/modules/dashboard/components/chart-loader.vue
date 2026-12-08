<template>
  <div
    class="chart-loader flex flex-col flex-1 min-h-0 items-center justify-center gap-2.5 p-2.5"
    :class="{ still: reduceMotion }"
    role="status"
    aria-live="polite"
    :aria-label="caption"
  >
    <svg
      class="cl-svg"
      :style="{ maxWidth: `${size}px` }"
      viewBox="0 0 160 100"
      fill="none"
      aria-hidden="true"
    >
      <!-- the x-axis belongs to the axis charts only: it fades out for the donut -->
      <path d="M14 88 H146" class="cl-base mbase" :class="{ off: phase === 2 }" />
      <rect
        v-for="(h, i) in BARS"
        :key="`mb${i}`"
        class="mb"
        :class="{ down: phase !== 0 }"
        :x="barX(i)"
        :y="88 - h"
        width="16"
        :height="h"
        rx="3"
        :fill="shade(i + 1)"
        :style="{ transitionDelay: `${i * 60}ms` }"
      />
      <path :d="TREND_D" class="mt" :class="{ on: phase === 1 }" pathLength="1" />
      <circle
        v-for="(p, i) in TOPS"
        :key="`md${i}`"
        class="mdot"
        :class="{ on: phase === 1 }"
        :cx="p[0]"
        :cy="p[1]"
        r="3.6"
        :fill="shade(i + 1)"
        :style="{ transitionDelay: `${120 + i * 70}ms` }"
      />
      <g class="mring" :class="{ on: phase === 2 }">
        <circle cx="80" cy="50" r="30" class="mring-track" />
        <circle
          v-for="s in SEGS"
          :key="`ms${s.i}`"
          cx="80"
          cy="50"
          r="30"
          class="mseg"
          :stroke="s.color"
          :style="{ '--len': s.len, '--off': -s.off, '--circ': RING, transitionDelay: `${s.i * 110}ms` }"
        />
      </g>
      <!-- loose dots drift onto a trend, then the line draws through them -->
      <g class="msc" :class="{ on: phase === 3 || prev === 3, leaving: prev === 3 }">
        <path d="M26 78 L150 18" class="msc-line" pathLength="1" />
        <circle
          v-for="p in DOTS"
          :key="`mp${p.i}`"
          r="4"
          :fill="p.color"
          class="msc-dot"
          :style="{
            '--x1': `${p.x1}px`,
            '--y1': `${p.y1}px`,
            '--x2': `${p.x2}px`,
            '--y2': `${p.y2}px`,
            '--dl': `${p.i * 0.04}s`,
          }"
        />
      </g>
      <!-- blocks fall into their columns -->
      <g class="mbk" :class="{ on: phase === 4 || prev === 4, leaving: prev === 4 }">
        <rect
          v-for="b in BLOCKS"
          :key="`mk${b.key}`"
          class="mbk-b"
          :x="b.x"
          :y="b.y"
          width="20"
          :height="b.h"
          rx="3"
          :fill="b.color"
          :style="{ '--dl': `${b.d * 0.4}s` }"
        />
      </g>
    </svg>
    <transition name="clcap" mode="out-in">
      <p :key="caption" class="m-0 text-caption font-medium text-(--neutral-light)">
        {{ caption }}
      </p>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ChartLoader' })

/**
 * The prototype's ChartLoader, "Chart Morph — Monochrome" only: one small chart that turns
 * into the next — columns → trend → donut → scatter → stacked — in slate shades.
 */
defineProps({
  size: { type: Number, default: 60 },
})

const { t } = useI18n()

const CAPTIONS = [
  'chart_loader_stacking_columns',
  'chart_loader_tracing_trend',
  'chart_loader_slicing_donut',
  'chart_loader_finding_pattern',
  'chart_loader_filling_columns',
]
const PERIOD = 2000

// Solid shades mixed against the tile rather than alpha, so overlapping parts stay clean;
// neighbours alternate dark/light so adjacent bars read apart.
const MONO = [88, 58, 38, 74, 28, 50, 34, 66]
const shade = (i) =>
  `color-mix(in srgb, var(--neutral-regular) ${MONO[(i - 1) % MONO.length]}%, var(--common-widget-bg))`

const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const BARS = [40, 62, 34, 70, 50]
const barX = (i) => 22 + i * 28
const TOPS = BARS.map((h, i) => [barX(i) + 8, 88 - h])
const TREND_D = TOPS.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')
const RING = 2 * Math.PI * 30
const SEGS = [0.3, 0.24, 0.2, 0.15, 0.11].reduce((acc, f, i) => {
  const off = acc.reduce((s, x) => s + x.len, 0)
  acc.push({ len: f * RING - 2, off, color: shade(i + 1), i })
  return acc
}, [])
const DOTS = [
  [18, 30, 26, 78],
  [46, 82, 44, 70],
  [70, 20, 62, 61],
  [98, 70, 80, 52],
  [120, 26, 98, 44],
  [140, 76, 116, 35],
  [34, 56, 134, 27],
  [108, 88, 150, 18],
].map(([x1, y1, x2, y2], i) => ({ x1, y1, x2, y2, color: shade((i % 7) + 1), i }))
const BLOCKS = [
  [18, 16, 12],
  [22, 14],
  [14, 20, 10],
  [12, 18, 16],
].flatMap((col, ci) => {
  let y = 88
  return col.map((h, bi) => {
    y -= h + 2
    return { x: 26 + ci * 30, y, h, color: shade(bi + 1 + (ci % 2) * 3), d: ci * 0.12 + bi * 0.42, key: `${ci}-${bi}` }
  })
})

const phase = ref(0)
// the phase just left, briefly: lets the scatter and blocks fade out instead of snapping
// away when their class drops (a removed animation can't be transitioned)
const prev = ref(-1)
const caption = computed(() => t(CAPTIONS[phase.value]))

let tick = null
let prevTimer = null
onMounted(() => {
  if (reduceMotion) return
  tick = setInterval(() => {
    prev.value = phase.value
    phase.value = (phase.value + 1) % CAPTIONS.length
    clearTimeout(prevTimer)
    prevTimer = setTimeout(() => {
      prev.value = -1
    }, 500)
  }, PERIOD)
})
onBeforeUnmount(() => {
  clearInterval(tick)
  clearTimeout(prevTimer)
})
</script>

<style scoped>
.cl-svg {
  display: block;
  width: 100%;
  height: auto;
  max-height: calc(100% - 24px);
  overflow: visible;
}

.clcap-enter-active,
.clcap-leave-active {
  transition:
    opacity 0.16s ease,
    transform 0.16s ease;
}
.clcap-enter-from {
  opacity: 0;
  transform: translateY(4px);
}
.clcap-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* one crisp 1px axis that does not thin out as the drawing scales down */
.cl-base {
  stroke: var(--neutral-regular);
  stroke-opacity: 0.45;
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}
.mbase {
  transition: opacity 0.6s;
}
.mbase.off {
  opacity: 0;
}

.mb {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  transition:
    transform 0.8s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.6s ease;
}
.mb.down {
  transform: scaleY(0);
  opacity: 0;
}
.mt {
  stroke: var(--neutral-regular);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  opacity: 0;
  transition:
    stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1) 0.2s,
    opacity 0.4s ease;
}
.mt.on {
  stroke-dashoffset: 0;
  opacity: 0.55;
}
.mdot {
  transform-box: fill-box;
  transform-origin: center;
  transform: scale(0);
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}
.mdot.on {
  transform: scale(1);
}
.mring {
  transform-origin: 80px 50px;
  transform: rotate(-90deg) scale(0.6);
  opacity: 0;
  transition:
    transform 0.9s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.5s ease;
}
.mring.on {
  transform: rotate(-90deg) scale(1);
  opacity: 1;
}
.mring-track {
  stroke: color-mix(in srgb, var(--neutral-regular) 14%, var(--common-widget-bg));
  stroke-width: 12;
}
.mseg {
  stroke-width: 12;
  stroke-dasharray: 0 var(--circ);
  stroke-dashoffset: var(--off);
  transition: stroke-dasharray 0.9s cubic-bezier(0.4, 0, 0.2, 1);
}
.mring.on .mseg {
  stroke-dasharray: var(--len) var(--circ);
}

.msc-dot {
  opacity: 0;
  transform: translate(var(--x1), var(--y1)) scale(0);
}
.msc.on .msc-dot {
  animation: mscGather 2s cubic-bezier(0.65, 0, 0.35, 1) var(--dl) both;
}
@keyframes mscGather {
  0% {
    transform: translate(var(--x1), var(--y1)) scale(0);
    opacity: 0;
  }
  16% {
    transform: translate(var(--x1), var(--y1)) scale(1);
    opacity: 1;
  }
  62%,
  100% {
    transform: translate(var(--x2), var(--y2)) scale(1);
    opacity: 1;
  }
}
.msc-line {
  stroke: var(--neutral-regular);
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  opacity: 0;
}
.msc.on .msc-line {
  animation: mscLine 2s ease both;
}
@keyframes mscLine {
  0%,
  58% {
    stroke-dashoffset: 1;
    opacity: 0.5;
  }
  88%,
  100% {
    stroke-dashoffset: 0;
    opacity: 0.5;
  }
}
.msc,
.mbk {
  transition: opacity 0.6s ease;
}
.msc.leaving,
.mbk.leaving {
  opacity: 0;
}
.mbk-b {
  transform-box: fill-box;
  opacity: 0;
}
.mbk.on .mbk-b {
  animation: mbkIn 0.85s cubic-bezier(0.22, 0.61, 0.36, 1) var(--dl) both;
}
@keyframes mbkIn {
  0% {
    transform: translateY(-46px);
    opacity: 0;
  }
  100% {
    transform: translateY(0);
    opacity: 1;
  }
}

/* reduced motion: no travel — the column chart just breathes */
.still * {
  animation: none !important;
  transition: none !important;
}
.still .cl-svg {
  animation: clBreath 2.4s ease-in-out infinite !important;
}
@keyframes clBreath {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}
</style>
