<!--
  Proposed Progress (Suggested Design System). Shows how far a task or a
  quota has got. Use Spinner/Skeleton (Loading) when the amount is unknown
  and short; use indeterminate Progress for long jobs with no percentage.

  type          linear | circular                          (default: linear)
  value         0–100
  tone          brand | success | warning | danger          (default: brand)
  size          sm 4px | md 8px  (circular: sm 40px, md 72px) (default: sm)
  indeterminate moving bar, no value
  label         text above the bar; showValue adds "62%" on the right
-->
<template>
  <div v-if="type === 'circular'" class="ds-progress-ring" :class="[`ds-progress--${tone}`, size === 'md' && 'ds-progress-ring--md']" role="progressbar" :aria-valuenow="value" aria-valuemin="0" aria-valuemax="100" :aria-label="label">
    <svg viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="17" class="ds-progress-ring__track" />
      <circle cx="20" cy="20" r="17" class="ds-progress-ring__value" :stroke-dasharray="`${(value / 100) * C} ${C}`" />
    </svg>
    <span class="ds-progress-ring__text">{{ Math.round(value) }}%</span>
  </div>
  <div v-else class="ds-progress" :class="[`ds-progress--${tone}`, `ds-progress--${size}`, indeterminate && 'ds-progress--indeterminate']">
    <div v-if="label" class="ds-progress__head">
      <span class="ds-progress__label">{{ label }}</span>
      <span v-if="showValue && !indeterminate" class="ds-progress__value">{{ valueText || `${Math.round(value)}%` }}</span>
    </div>
    <div class="ds-progress__line">
      <div class="ds-progress__track" role="progressbar" :aria-valuenow="indeterminate ? undefined : value" aria-valuemin="0" aria-valuemax="100" :aria-label="label || 'Progress'">
        <span class="ds-progress__bar" :style="indeterminate ? undefined : { width: value + '%' }" />
      </div>
      <!-- No label: the value sits right of the bar, where the product shows it. -->
      <span v-if="!label && showValue && !indeterminate" class="ds-progress__value">{{ valueText || `${Math.round(value)}%` }}</span>
    </div>
    <div v-if="help" class="ds-progress__help">{{ help }}</div>
  </div>
</template>

<script setup>
defineOptions({ name: 'DsProgress' })
defineProps({
  type: { type: String, default: 'linear', validator: (v) => ['linear', 'circular'].includes(v) },
  value: { type: Number, default: 0 },
  tone: { type: String, default: 'brand', validator: (v) => ['brand', 'success', 'warning', 'danger'].includes(v) },
  size: { type: String, default: 'sm', validator: (v) => ['sm', 'md'].includes(v) },
  indeterminate: { type: Boolean, default: false },
  label: { type: String, default: undefined },
  showValue: { type: Boolean, default: false },
  valueText: { type: String, default: undefined },
  help: { type: String, default: undefined },
})
const C = 2 * Math.PI * 17
</script>

<style>
.ds-progress { --ds-pg: var(--blue-600); --ds-pg-h: 4px; display: flex; flex-direction: column; gap: 6px; width: 100%; font-size: var(--ds-text-body); color: var(--page-text-color); }
.ds-progress--md { --ds-pg-h: 8px; }
.ds-progress--success, .ds-progress-ring.ds-progress--success { --ds-pg: var(--secondary-green); }
.ds-progress--warning, .ds-progress-ring.ds-progress--warning { --ds-pg: var(--secondary-orange); }
.ds-progress--danger, .ds-progress-ring.ds-progress--danger { --ds-pg: var(--secondary-red); }
.ds-progress__head { display: flex; justify-content: space-between; gap: 8px; }
.ds-progress__value { color: var(--neutral-regular); font-variant-numeric: tabular-nums; }
.ds-progress__line { display: flex; align-items: center; gap: 8px; }
.ds-progress__line .ds-progress__value { flex: none; min-width: 32px; font-size: var(--ds-text-small); }
.ds-progress__track { flex: 1; position: relative; height: var(--ds-pg-h); border-radius: 999px; background: var(--progress-bar-bg, var(--neutral-lighter)); overflow: hidden; }
.ds-progress__bar { display: block; height: 100%; border-radius: 999px; background: var(--ds-pg); transition: width 0.3s; }
.ds-progress--indeterminate .ds-progress__bar { position: absolute; width: 35%; animation: ds-progress-slide 1.4s ease-in-out infinite; }
@keyframes ds-progress-slide { from { left: -35%; } to { left: 100%; } }
@media (prefers-reduced-motion: reduce) { .ds-progress--indeterminate .ds-progress__bar { animation-duration: 3s; } }
.ds-progress__help { font-size: var(--ds-text-small); color: var(--neutral-regular); }
.ds-progress-ring { --ds-pg: var(--blue-600); position: relative; display: inline-flex; width: 40px; height: 40px; }
.ds-progress-ring svg { width: 100%; height: 100%; }
.ds-progress-ring--md { width: 72px; height: 72px; }
.ds-progress-ring--md .ds-progress-ring__text { font-size: var(--ds-text-title); }
.ds-progress-ring svg { transform: rotate(-90deg); }
.ds-progress-ring circle { fill: none; stroke-width: 4; }
.ds-progress-ring__track { stroke: var(--progress-bar-bg, var(--neutral-lighter)); }
.ds-progress-ring__value { stroke: var(--ds-pg); stroke-linecap: round; }
.ds-progress-ring__text {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-size: var(--ds-text-micro); font-weight: 600; letter-spacing: -0.02em; color: var(--page-text-color); font-variant-numeric: tabular-nums;
}
</style>
