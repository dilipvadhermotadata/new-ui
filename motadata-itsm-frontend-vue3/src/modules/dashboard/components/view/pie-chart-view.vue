<template>
  <div class="flex h-full min-h-0 items-center justify-center gap-2.5">
    <Chart
      ref="chartRef"
      :key="chartKey"
      :options="pieOptions"
      class="h-full aspect-square flex-none min-w-26 max-w-[calc(100%-142px)]"
    />
    <aside class="flex flex-col flex-1 min-w-0 max-w-65 h-full py-0.5 gap-1.5">
      <div ref="listEl" class="flex flex-col flex-1 min-h-0 justify-center gap-1">
        <MTooltip v-for="item in pageItems" :key="item.key" placement="left">
          <template #trigger>
            <span
              class="flex items-center gap-1.5 h-4.5 text-xs cursor-pointer transition-opacity"
              :class="{
                'opacity-40': !item.visible || (hoveredKey !== null && hoveredKey !== item.key),
              }"
              @mouseenter="highlight(item)"
              @mouseleave="unhighlight(item)"
              @click="item.point.setVisible()"
            >
              <FlotoDot :bg="item.color" :size="10" shape="square" />
              <span class="truncate text-[var(--neutral-light)]">{{ item.name }}</span>
              <b class="flex-none text-[var(--page-text-color)]">{{ item.share }}%</b>
            </span>
          </template>
          {{ item.visible ? t('hide_from_chart') : t('show_on_chart') }}
        </MTooltip>
      </div>
      <footer v-if="rankable || pageCount > 1" class="flex flex-none items-center gap-2.5">
        <MDropdown v-if="rankable" v-model:open="rankingOpen" placement="topLeft">
          <template #trigger>
            <MButton variant="outline" size="small" :shadow="false">
              {{ rankingLabel }}
              <MIcon name="chevron-down" size="xs" />
            </MButton>
          </template>
          <template #menu>
            <div
              ref="rankingPanel"
              class="flex flex-col gap-3 p-3 w-65 rounded-md bg-[var(--dropdown-background)] shadow-popover"
            >
              <b class="text-sm text-[var(--page-text-color)]">{{ t('legend_filter') }}</b>
              <div class="flex items-end gap-3">
                <div class="flex flex-col gap-1">
                  <span class="text-xs text-[var(--neutral-light)]">{{ t('sort_order') }}</span>
                  <MRadioGroup
                    variant="white"
                    :model-value="ranking.mode"
                    as-button
                    size="small"
                    :options="RANKING_MODES"
                    @update:modelValue="emit('update:ranking', { ...ranking, mode: $event })"
                  />
                </div>
                <div class="flex flex-col flex-1 gap-1">
                  <span class="text-xs text-[var(--neutral-light)]">{{ t('value') }}</span>
                  <MSelect
                    :value="ranking.count"
                    size="small"
                    :disabled="ranking.mode === 'all'"
                    :options="RANKING_COUNTS.map((count) => ({ value: count, text: count }))"
                    :get-popup-container="() => rankingPanel"
                    @update:value="emit('update:ranking', { ...ranking, count: $event })"
                  />
                </div>
              </div>
            </div>
          </template>
        </MDropdown>
        <div
          v-if="pageCount > 1"
          class="flex items-center gap-1 text-xs text-[var(--neutral-light)]"
        >
          <MButton
            variant="transparent"
            shape="circle"
            size="small"
            :shadow="false"
            :disabled="page === 0"
            :aria-label="t('previous')"
            @click="page--"
          >
            <MIcon name="chevron-left" size="sm" />
          </MButton>
          <span>{{ page + 1 }} / {{ pageCount }}</span>
          <MButton
            variant="transparent"
            shape="circle"
            size="small"
            :shadow="false"
            :disabled="page >= pageCount - 1"
            :aria-label="t('next')"
            @click="page++"
          >
            <MIcon name="chevron-right" size="sm" />
          </MButton>
        </div>
      </footer>
    </aside>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Chart from '@/components/chart/chart.vue'
import { RANKING_COUNTS } from '../../helpers/pie-ranking'

defineOptions({ name: 'PieChartView' })

const props = defineProps({
  // the options ChartOptions built; the legend here replaces Highcharts' own
  options: { type: Object, required: true },
  showTotal: { type: Boolean, default: false },
  // { mode, count }; the chip that edits it shows only when the pie is rankable
  ranking: { type: Object, required: true },
  rankable: { type: Boolean, default: false },
  sliceCount: { type: Number, default: 0 },
})

const emit = defineEmits(['update:ranking'])

const { t } = useI18n()

const ROW_HEIGHT = 22

const RANKING_MODES = [
  { value: 'all', text: t('all') },
  { value: 'top', text: t('top_n') },
  { value: 'bottom', text: t('bottom_n') },
]

const chartRef = ref(null)
const chart = shallowRef(null)
// bumped on every Highcharts render, so the legend re-reads point visibility
const renderTick = ref(0)
const chartKey = ref(0)
const hoveredKey = ref(null)
const rankingOpen = ref(false)
const rankingPanel = ref(null)
const listEl = ref(null)
const listHeight = ref(0)
const page = ref(0)

const total = computed(() =>
  (props.options.series?.[0]?.data || []).reduce((sum, point) => sum + (point?.y || 0), 0)
)

const pieOptions = computed(() => ({
  ...props.options,
  legend: { enabled: false },
  ...(props.showTotal
    ? {
        title: {
          useHTML: true,
          floating: true,
          align: 'center',
          verticalAlign: 'middle',
          text: `<div class="flex flex-col items-center leading-tight">
            <span class="text-2xl font-bold text-[var(--page-text-color)]">${total.value.toLocaleString()}</span>
            <span class="text-xs text-[var(--neutral-light)]">${t('total')}</span>
          </div>`,
        },
      }
    : {}),
  // the HTML legend isn't part of the SVG, so exports fall back to Highcharts' own
  exporting: {
    ...props.options.exporting,
    chartOptions: { ...props.options.exporting?.chartOptions, legend: { enabled: true } },
  },
  chart: {
    ...props.options.chart,
    spacing: [0, 0, 0, 0],
    events: {
      ...props.options.chart?.events,
      render() {
        props.options.chart?.events?.render?.call(this)
        chart.value = this
        renderTick.value++
      },
    },
  },
}))

// highchart.vue only redraws on new options, so a new series (another ranking) needs a remount
watch(
  () => props.options,
  () => {
    chartKey.value++
    page.value = 0
  }
)

const items = computed(() => {
  renderTick.value
  return (chart.value?.series[0]?.points || []).map((point) => ({
    key: point.index,
    point,
    name: point.name,
    color: point.color,
    visible: point.visible,
    share: total.value > 0 ? (((point.y || 0) / total.value) * 100).toFixed(2) : '0.00',
  }))
})

const perPage = computed(() =>
  listHeight.value ? Math.max(1, Math.floor(listHeight.value / ROW_HEIGHT)) : items.value.length
)
const pageCount = computed(() => Math.max(1, Math.ceil(items.value.length / perPage.value)))
const pageItems = computed(() =>
  items.value.slice(page.value * perPage.value, (page.value + 1) * perPage.value)
)

watch(pageCount, (count) => {
  if (page.value > count - 1) page.value = count - 1
})

const rankingLabel = computed(() => {
  if (props.ranking.mode === 'all') return t('all_count', { count: props.sliceCount })
  const kept = Math.min(props.ranking.count, props.sliceCount)
  return t(props.ranking.mode === 'bottom' ? 'bottom_n_of' : 'top_n_of', {
    count: kept,
    total: props.sliceCount,
  })
})

const highlight = (item) => {
  if (!item.visible) return
  hoveredKey.value = item.key
  item.point.onMouseOver()
}

const unhighlight = (item) => {
  hoveredKey.value = null
  item.point.onMouseOut()
  chart.value?.tooltip.hide(0)
}

let resizeObserver = null
onMounted(() => {
  resizeObserver = new ResizeObserver(([entry]) => {
    listHeight.value = entry.contentRect.height
  })
  resizeObserver.observe(listEl.value)
})
onBeforeUnmount(() => resizeObserver?.disconnect())

defineExpose({ exportChart: (type) => chartRef.value?.exportChart(type) })
</script>
