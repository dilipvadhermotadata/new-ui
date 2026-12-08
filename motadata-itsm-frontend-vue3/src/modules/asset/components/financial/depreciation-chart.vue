<template>
  <svg class="depr-chart" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="yTitle">
    <g v-for="tick in yTicks" :key="`y-${tick.y}`">
      <line class="depr-chart__grid" :x1="padL" :y1="tick.y" :x2="W - padR" :y2="tick.y" />
      <text class="depr-chart__tick" :x="padL - 8" :y="tick.y + 3" text-anchor="end">
        {{ tick.label }}
      </text>
    </g>

    <line class="depr-chart__axis" :x1="padL" :y1="padT" :x2="padL" :y2="baseY" />
    <line class="depr-chart__axis" :x1="padL" :y1="baseY" :x2="W - padR" :y2="baseY" />

    <g v-for="tick in xTicks" :key="`x-${tick.x}`">
      <line class="depr-chart__axis" :x1="tick.x" :y1="baseY" :x2="tick.x" :y2="baseY + 4" />
      <text class="depr-chart__tick" :x="tick.x" :y="baseY + 16" text-anchor="middle">
        {{ tick.label }}
      </text>
    </g>

    <text class="depr-chart__title" :x="padL + plotW / 2" :y="H - 6" text-anchor="middle">
      {{ xTitle }}
    </text>
    <text
      class="depr-chart__title"
      :x="16"
      :y="padT + plotH / 2"
      text-anchor="middle"
      :transform="`rotate(-90 16 ${padT + plotH / 2})`"
    >
      {{ yTitle }}
    </text>

    <polygon class="depr-chart__area" :points="areaPoints" />
    <polyline class="depr-chart__line" :points="linePoints" />
    <circle
      v-if="currentIndex >= 0"
      class="depr-chart__marker"
      :cx="px(currentIndex)"
      :cy="py(points[currentIndex].value)"
      r="4"
    />
  </svg>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({ name: 'DepreciationChart' })

const props = defineProps({
  // [{ label, value }] — one entry per depreciation period, oldest first
  points: { type: Array, required: true },
  xTitle: { type: String, default: '' },
  yTitle: { type: String, default: '' },
  // index of the period the asset is currently in; -1 hides the marker
  currentIndex: { type: Number, default: -1 },
})

const W = 960
const H = 180
const padL = 60
const padR = 20
const padT = 14
const padB = 42
const plotW = W - padL - padR
const plotH = H - padT - padB

const maxValue = computed(() => Math.max(...props.points.map((p) => p.value), 1))

// A single point has no span to interpolate across — pin it to the left edge.
const px = (i) => (props.points.length < 2 ? padL : padL + (i / (props.points.length - 1)) * plotW)
const py = (v) => padT + (1 - v / maxValue.value) * plotH

const baseY = computed(() => py(0))
const linePoints = computed(() => props.points.map((p, i) => `${px(i)},${py(p.value)}`).join(' '))
const areaPoints = computed(
  () => `${px(0)},${baseY.value} ${linePoints.value} ${px(props.points.length - 1)},${baseY.value}`
)

const formatTick = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : Math.round(n).toString())

const yTicks = computed(() =>
  [1, 0.75, 0.5, 0.25, 0].map((f) => ({
    y: py(maxValue.value * f),
    label: formatTick(maxValue.value * f),
  }))
)

const xTicks = computed(() => {
  const last = props.points.length - 1
  const wanted = Math.min(5, props.points.length)
  const indexes = [
    ...new Set(
      Array.from({ length: wanted }, (_, i) => Math.round((i / Math.max(wanted - 1, 1)) * last))
    ),
  ]
  return indexes.map((i) => ({ x: px(i), label: props.points[i].label }))
})

defineExpose({ px, py })
</script>

<style lang="less" scoped>
.depr-chart {
  width: 100%;

  &__grid {
    stroke: var(--detail-border);
    stroke-width: 1;
    opacity: 0.5;
  }

  &__axis {
    stroke: var(--detail-border);
    stroke-width: 1;
  }

  &__tick,
  &__title {
    font-size: var(--text-micro);
    fill: var(--detail-text-muted);
  }

  &__area {
    fill: var(--detail-accent);
    opacity: 0.08;
  }

  &__line {
    fill: none;
    stroke: var(--detail-accent);
    stroke-width: 2;
  }

  &__marker {
    fill: var(--detail-accent);
    stroke: var(--page-background-color);
    stroke-width: 2;
  }
}
</style>
