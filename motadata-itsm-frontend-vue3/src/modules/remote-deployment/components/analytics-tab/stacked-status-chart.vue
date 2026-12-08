<template>
  <!-- Keyed on the theme: the shared wrapper only redraws with the options it
       was constructed with, so recoloring needs a fresh chart. -->
  <HighchartComponent :key="theme" class="w-full" :highcharts="hc" :options="chartOptions" />
</template>

<script setup>
import { computed } from 'vue'
import Highcharts from 'highcharts'
import HighchartComponent from '@components/chart/highchart.vue'
import { resolveCssVar } from '@/utils/color'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'

defineOptions({ name: 'StackedStatusChart' })

const { t } = useI18n()
const { theme } = usePreferenceComputed()

// `theme` is read as a real key so every colour below re-resolves on a flip:
// Highcharts bakes colours into SVG presentation attributes, where var() is
// never substituted.
const palette = computed(() => ({
  theme: theme.value,
  labelStyle: {
    fontSize: resolveCssVar('var(--text-caption)'),
    color: resolveCssVar('var(--neutral-regular)'),
  },
  border: resolveCssVar('var(--border-color-opacity)'),
  gridLine: resolveCssVar('var(--border-color-opacity)'),
}))

const props = defineProps({
  /** [{ key, label }] — one stacked bar each. */
  categories: { type: Array, required: true },
  /** [{ key, label, color, data: Number[] }] — one stack segment each. */
  series: { type: Array, required: true },
})

const hc = computed(() => Highcharts)

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]
  )

// Every series shows, zero-valued ones included, so the rows stay in a fixed
// order between categories.
function buildTooltip(category, points) {
  const valueOf = (label) => points?.find((p) => p.series.name === label)?.y ?? 0
  const rows = props.series
    .map(
      (s) =>
        `<div class="rd-chart-tooltip__row">
          <span class="rd-chart-tooltip__dot" style="background:${resolveCssVar(s.color)}"></span>
          <span class="rd-chart-tooltip__label">${escapeHtml(s.label)}</span>
          <span class="rd-chart-tooltip__value">${valueOf(s.label)}</span>
        </div>`
    )
    .join('')
  const total = props.series.reduce((sum, s) => sum + valueOf(s.label), 0)
  return `<div class="rd-chart-tooltip">
      <div class="rd-chart-tooltip__title">${escapeHtml(category)}</div>
      ${rows}
      <div class="rd-chart-tooltip__total">
        <span class="rd-chart-tooltip__label">${escapeHtml(t('total'))}</span>
        <span class="rd-chart-tooltip__value">${total}</span>
      </div>
    </div>`
}

const chartOptions = computed(() => ({
  chart: { type: 'bar', height: 220, backgroundColor: 'transparent', spacing: [8, 0, 0, 0] },
  title: { text: null },
  credits: { enabled: false },
  exporting: { enabled: false },
  // The card draws its own legend row beneath, matching the reference.
  legend: { enabled: false },
  xAxis: {
    categories: props.categories.map((c) => c.label),
    lineColor: palette.value.border,
    labels: { style: palette.value.labelStyle },
  },
  yAxis: {
    title: { text: null },
    min: 0,
    allowDecimals: false,
    gridLineColor: palette.value.gridLine,
    labels: { style: palette.value.labelStyle },
    stackLabels: { enabled: false },
  },
  tooltip: {
    shared: true,
    useHTML: true,
    outside: true,
    backgroundColor: 'transparent',
    borderWidth: 0,
    shadow: false,
    padding: 0,
    formatter() {
      // `this.x` is the category index once xAxis.categories is set.
      return buildTooltip(this.points?.[0]?.point?.category ?? this.x, this.points)
    },
  },
  plotOptions: {
    bar: {
      stacking: 'normal',
      borderWidth: 0,
      pointPadding: 0.15,
      groupPadding: 0.2,
      maxPointWidth: 32,
    },
  },
  // resolveCssVar: Highcharts writes colors onto the SVG `fill` attribute,
  // where `var()` is not substituted.
  series: props.series.map((s) => ({
    name: s.label,
    data: s.data,
    color: resolveCssVar(s.color),
  })),
}))
</script>

<!-- Not scoped: Highcharts renders the tooltip outside this component's tree. -->
<style lang="less">
.rd-chart-tooltip {
  min-width: 160px;
  padding: 0.5rem 0.75rem;
  font-size: var(--text-caption);
  color: var(--tooltip-text-color);
  background: var(--tooltip-background-color);
  border-radius: 6px;
  box-shadow: var(--tooltip-box-shadow);

  &__title {
    margin-bottom: 0.375rem;
    font-size: var(--text-sm);
    font-weight: 600;
  }

  &__row,
  &__total {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.125rem 0;
  }

  &__total {
    margin-top: 0.25rem;
    padding-top: 0.25rem;
    border-top: 1px solid var(--tooltip-divider-color);
  }

  &__dot {
    flex-shrink: 0;
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 9999px;
  }

  &__label {
    flex: 1;
    opacity: 0.85;
  }

  &__value {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
}
</style>
