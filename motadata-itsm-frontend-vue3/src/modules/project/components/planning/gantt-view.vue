<template>
  <div
    class="flex flex-col rounded-lg border border-[var(--detail-border)] bg-[var(--page-background-color)]"
    :style="{
      '--gantt-plan-w': `${PLAN_COLUMN_WIDTH}px`,
      '--gantt-header-h': `${HEADER_HEIGHT}px`,
    }"
  >
    <FlotoContentLoader :loading="loading">
      <div
        class="flex shrink-0 flex-wrap items-center gap-3 border-b border-[var(--detail-border)] px-6 py-3"
      >
        <div class="min-w-0">
          <div id="gantt-period-title" class="truncate text-title font-semibold text-detail">
            {{ periodTitle }}
          </div>
          <div class="mt-0.5 text-caption text-detail-faint">{{ periodSubtitle }}</div>
        </div>
        <div class="ms-auto flex shrink-0 items-center gap-2">
          <MTooltip v-if="zoom">
            <template #trigger>
              <MButton id="gantt-reset-zoom" variant="outline" @click="zoom = null">
                <MIcon name="x" size="xs" class="me-1" />
                {{ t('gantt_reset_zoom') }}
              </MButton>
            </template>
            {{ t('gantt_reset_zoom_hint') }}
          </MTooltip>
          <div class="flex items-center gap-1">
            <MTooltip>
              <template #trigger>
                <MButton
                  id="gantt-prev"
                  shape="circle"
                  variant="default"
                  :shadow="false"
                  :aria-label="t('previous')"
                  @click="step(-1)"
                >
                  <MIcon :name="isRtl ? 'chevron-right' : 'chevron-left'" size="sm" />
                </MButton>
              </template>
              {{ t('previous') }}
            </MTooltip>
            <MTooltip>
              <template #trigger>
                <MButton
                  id="gantt-next"
                  shape="circle"
                  variant="default"
                  :shadow="false"
                  :aria-label="t('next')"
                  @click="step(1)"
                >
                  <MIcon :name="isRtl ? 'chevron-left' : 'chevron-right'" size="sm" />
                </MButton>
              </template>
              {{ t('next') }}
            </MTooltip>
          </div>
          <MRadioGroup
            class="gantt-grain-toggle"
            as-button
            :model-value="zoom ? null : grain"
            @update:model-value="selectGrain"
          >
            <MRadio
              v-for="option in grainOptions"
              :key="option.value"
              type="button"
              :value="option.value"
            >
              {{ option.label }}
            </MRadio>
          </MRadioGroup>
          <!-- Highcharts' own export menu, opened from here rather than from the canvas. -->
          <MTooltip v-if="chartRows.length">
            <template #trigger>
              <MButton
                id="gantt-chart-menu"
                shape="circle"
                variant="default"
                :shadow="false"
                :aria-label="chartMenuTitle"
                @mousedown="menuWasOpen = Boolean(chart?.exporting?.openMenu)"
                @click="openChartMenu"
              >
                <MIcon name="menu" size="sm" />
              </MButton>
            </template>
            {{ chartMenuTitle }}
          </MTooltip>
        </div>
      </div>

      <div ref="chartWrapRef" class="gantt-chart relative" @dblclick="handleDoubleClick">
        <template v-if="chartRows.length">
          <!-- Re-created per window: the shared wrapper only redraws on new options. -->
          <HighchartComponent
            :key="chartKey"
            :highcharts="Highcharts"
            constructor-type="ganttChart"
            :options="chartOptions"
            :callback="trackChart"
          />
        </template>
        <div
          v-else
          id="gantt-empty"
          class="px-6 py-16 text-center text-[length:var(--text-body)] text-detail-faint"
        >
          {{
            searchTerm.trim()
              ? t('gantt_no_match', { term: searchTerm.trim() })
              : t(`gantt_nothing_in_${periodKind}`)
          }}
        </div>

        <!-- Sits over the chart's PLAN header cell, which stays put while the timeline scrolls;
             the label lives here too so it lines up with the search icon. -->
        <div
          v-if="chartRows.length || searchTerm"
          class="absolute top-0 left-0 z-10 flex h-[var(--gantt-header-h)] w-[var(--gantt-plan-w)] items-center justify-between gap-2 ps-4 pe-3"
        >
          <span class="text-caption font-semibold uppercase tracking-wide text-detail-secondary">
            {{ t('gantt_plan') }}
          </span>
          <MTooltip v-if="!searchOpen">
            <template #trigger>
              <MButton
                id="gantt-plan-search"
                shape="circle"
                variant="transparent"
                size="small"
                :shadow="false"
                :aria-label="t('gantt_search_plan')"
                @click="openSearch"
              >
                <MIcon name="search" size="sm" class="text-detail-secondary" />
              </MButton>
            </template>
            {{ t('search') }}
          </MTooltip>
          <div
            v-else
            class="absolute inset-0 flex items-center gap-2 border-e border-[var(--detail-border)] bg-[var(--page-background-color)] ps-4 pe-3 shadow-[inset_0_-2px_0_var(--primary)]"
          >
            <MIcon name="search" size="sm" class="shrink-0 text-primary" />
            <MInput
              ref="searchInputRef"
              v-model="searchTerm"
              class="material-input-no-border min-w-0 flex-1"
              :placeholder="t('gantt_search_plan')"
              @keydown.esc="closeSearch"
              @blur="!searchTerm.trim() && closeSearch()"
            />
            <MButton
              shape="circle"
              variant="transparent"
              size="small"
              :shadow="false"
              :aria-label="t('close')"
              @mousedown.prevent
              @click="closeSearch"
            >
              <MIcon name="x" size="sm" class="text-detail-secondary" />
            </MButton>
          </div>
        </div>
      </div>
    </FlotoContentLoader>
    <FlotoTaskDrawer
      v-if="selectedTask.taskId"
      :open="Boolean(selectedTask.taskId)"
      disabled
      :default-task="{ ...selectedTask, id: selectedTask.taskId }"
      @close="selectedTask = {}"
    >
      <template #trigger>
        <span />
      </template>
    </FlotoTaskDrawer>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import Highcharts from 'highcharts'
// jsPDF + svg2pdf for local PDF export, as chart.vue wires them; without offline-exporting
// Highcharts posts PDFs to its online export server instead.
import { jsPDF } from 'jspdf'
import 'svg2pdf.js'
import 'highcharts/modules/gantt'
import 'highcharts/modules/exporting'
import 'highcharts/modules/export-data'
import 'highcharts/modules/offline-exporting'
import HighchartComponent from '@/components/chart/highchart.vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTaskComputed, useTaskMethods } from '@/state/task/helpers'
import { useTechnicianComputed, useTechnicianMethods } from '@/state/technician/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import { usePriorityComputed, usePriorityMethods } from '@/state/priority'
import { getPlanningTasksApi } from '../project-task/api'
import Constants from '@/constants'
import debounce from 'lodash/debounce'
import {
  GRAINS,
  PLAN_COLUMN_WIDTH,
  buildRows,
  buildTimeline,
  busiestMonthAnchor,
  shiftAnchor,
  snapRange,
  toMoment,
  visibleRows,
  zoomAround,
  zoomOut,
} from './gantt-timeline'
import { HEADER_HEIGHT, buildGanttOptions } from './gantt-chart-options'

defineOptions({ name: 'GanttView' })

window.jspdf = window.jspdf || { jsPDF }

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
  resource: { type: Object, required: true },
  moduleName: { type: String, default: Constants.PROJECT },
  qualification: { type: Object, default: undefined },
})

const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()
const { taskTypeOptions } = useTaskComputed()
const { fetchTaskType } = useTaskMethods()
const { technicianOptions } = useTechnicianComputed()
const { fetchTechnicians } = useTechnicianMethods()
const { findStatus, findStatusFromId, fetchTaskStatus } = useStatusMethods()
const { priorityOptions } = usePriorityComputed()
const { fetchPriorities } = usePriorityMethods()

const items = ref([])
const loading = ref(false)
const selectedTask = ref({})

const milestoneId = computed(
  () => (taskTypeOptions.value.find((type) => type.systemName === 'Milestone') || {}).id
)

let latestRequest = 0
const getTasks = () => {
  const requestId = ++latestRequest
  loading.value = true
  return getPlanningTasksApi(
    { moduleName: props.moduleName, qualification: props.qualification },
    props.resourceId
  )
    .then((result) => {
      if (requestId === latestRequest) items.value = (result || {}).hierarchy || []
    })
    .catch(() => {
      if (requestId === latestRequest) items.value = []
    })
    .finally(() => {
      if (requestId === latestRequest) loading.value = false
    })
}

// The qualification is always replaced wholesale, never mutated, so reference identity is
// a sufficient trigger — no deep watch over the qualification tree.
watch(() => [props.resourceId, props.qualification], getTasks, { immediate: true })

onMounted(() => {
  fetchTaskType()
  fetchTechnicians()
  fetchTaskStatus?.()
  fetchPriorities?.()
})

const closedStatusId = computed(() => (findStatus('task', 'closed') || {}).id)
const allRows = computed(() =>
  buildRows(items.value, {
    milestoneId: milestoneId.value,
    isClosed: (item) => Boolean(closedStatusId.value) && item.statusId === closedStatusId.value,
  })
)

// ── Period and zoom ─────────────────────────────────────────────────────────
const grain = ref('month')
const anchor = ref(Date.now())
// A free zoom range `{ start, end }`; null while a Week / Month / Quarter grain drives the chart.
const zoom = ref(null)

// Open on the month holding most of the work, once per plan.
let anchoredFor = null
watch(allRows, (rows) => {
  if (anchoredFor === props.resourceId || !rows.length) return
  anchoredFor = props.resourceId
  anchor.value = busiestMonthAnchor(rows)
})

const timeline = computed(() => buildTimeline(grain.value, anchor.value, zoom.value))

const grainOptions = computed(() => [
  { value: 'week', label: tc('weeks', 1) },
  { value: 'month', label: tc('months', 1) },
  { value: 'quarter', label: tc('quarter', 1) },
])

const selectGrain = (value) => {
  if (!GRAINS.includes(value)) return
  zoom.value = null
  grain.value = value
}

const applyZoom = (range) => {
  zoom.value = range
  anchor.value = range.start
}

const step = (direction) => {
  if (zoom.value) {
    const span = timeline.value.spanMs
    applyZoom({
      start: zoom.value.start + direction * span,
      end: zoom.value.end + direction * span,
    })
    return
  }
  anchor.value = shiftAnchor(grain.value, anchor.value, direction)
}

const periodKind = computed(() => (zoom.value ? 'range' : grain.value))

const periodTitle = computed(() => {
  const { days } = timeline.value
  const first = toMoment(days[0])
  const last = toMoment(days[days.length - 1])
  if (zoom.value) return `${first.format('MMM D')} – ${last.format('MMM D, YYYY')}`
  if (grain.value === 'week') {
    return first.month() === last.month()
      ? `${first.format('MMMM D')} – ${last.format('D, YYYY')}`
      : `${first.format('MMMM D')} – ${last.format('MMMM D, YYYY')}`
  }
  if (grain.value === 'month') return first.format('MMMM YYYY')
  return t('gantt_quarter_title', {
    quarter: first.quarter(),
    year: first.year(),
    from: first.format('MMM'),
    to: last.format('MMM'),
  })
})

// ── Rows ─────────────────────────────────────────────────────────────────────
const searchOpen = ref(false)
const searchTerm = ref('')
const searchInputRef = ref(null)

// Each keystroke would otherwise rebuild the whole chart.
const debouncedSearch = ref('')
const applySearch = debounce((term) => (debouncedSearch.value = term), 300)
watch(searchTerm, (term) =>
  term ? applySearch(term) : (applySearch.cancel(), (debouncedSearch.value = ''))
)
onBeforeUnmount(() => applySearch.cancel())

const chartRows = computed(() => visibleRows(allRows.value, { term: debouncedSearch.value }))

// Ancestors ride along for the tree; the count is only work that falls in the window.
const itemCount = computed(
  () =>
    chartRows.value.filter(
      (r) =>
        r.kind !== 'summary' && r.startMs < timeline.value.endMs && r.endMs > timeline.value.startMs
    ).length
)
const periodSubtitle = computed(() =>
  tc(`gantt_items_in_${periodKind.value}`, itemCount.value, { count: itemCount.value })
)

const openSearch = () => {
  searchOpen.value = true
  nextTick(() => searchInputRef.value?.focus?.())
}
const closeSearch = () => {
  searchTerm.value = ''
  searchOpen.value = false
}

// ── Chart ────────────────────────────────────────────────────────────────────
// shallowRef: a deep proxy over the Highcharts instance would break its internals.
const chart = shallowRef(null)

// Exporting builds a throwaway copy of the chart through this same callback; keeping that copy
// would leave the menu and zoom talking to a destroyed chart after the first download.
const trackChart = (instance) => {
  if (!instance?.options?.chart?.forExport) chart.value = instance
}

const lookups = {
  status: (row) => {
    const status = findStatusFromId?.(Constants.TASK, row.item.statusId)
    return status && { name: status.name, color: status.color }
  },
  priority: (row) => {
    const priority = (priorityOptions.value || []).find((p) => p.id === row.item.priorityId)
    return priority && { name: priority.text || priority.name, color: priority.color }
  },
  assignee: (row) =>
    (technicianOptions.value.find((o) => o.key === row.item.technicianId) || {}).name,
}

const chartText = computed(() => ({
  plan: t('gantt_plan'),
  overdue: tc('overdue'),
  unassigned: tc('unassigned'),
  assignee: tc('assignee'),
  status: t('status'),
  priority: tc('priority'),
  date: t('date'),
  startEnd: t('gantt_start_end'),
  progress: t('gantt_progress'),
  itemCount: (count) => tc('count_items', count, { count }),
}))

const chartOptions = computed(() =>
  buildGanttOptions({
    rows: chartRows.value,
    timeline: timeline.value,
    lookups,
    text: chartText.value,
    nowMs: Date.now(),
    // The old chart's series name, which titles the data table and the CSV/XLS column.
    seriesName: `${props.resource.name}: ${props.resource.displayName}`,
    onOpen: (row) => (selectedTask.value = row.item),
    onSelect: (min, max) => applyZoom(snapRange(min, max)),
  })
)

const chartKey = ref(0)
watch(chartOptions, () => {
  chart.value = null
  chartKey.value += 1
})

// The menu closes itself on any outside mouseup, so a click on an open menu's button must
// not reopen it — read the state on mousedown, before that close runs.
const menuWasOpen = ref(false)
const chartMenuTitle = computed(() => Highcharts.getOptions().lang?.contextButtonTitle)

const openChartMenu = () => {
  const instance = chart.value
  if (!instance?.exporting || menuWasOpen.value) return
  const { menuClassName, menuItems } = instance.options.exporting.buttons.contextButton
  // Highcharts' own (hidden) button, so hiding the menu resets the state it expects.
  const button = (instance.exporting.svgElements || []).find((el) => el?.menuClassName)
  // Right-aligned under the header's right edge, dropping down from the chart's top.
  instance.exporting.contextMenu(
    menuClassName || 'highcharts-contextmenu',
    menuItems,
    instance.chartWidth,
    0,
    0,
    0,
    button || { setState: () => {}, alignOptions: { verticalAlign: 'top' } }
  )
}

// ── Pinch, wheel and double-click zoom ───────────────────────────────────────
const chartWrapRef = ref(null)

// The time under the pointer as a fraction of the window, or null over the plan column.
const fractionAt = (event) => {
  const instance = chart.value
  if (!instance) return null
  const { chartX } = instance.pointer.normalize(event)
  if (chartX < instance.plotLeft) return null
  const { startMs, spanMs } = timeline.value
  const value = instance.xAxis[0].toValue(chartX)
  return Math.max(0, Math.min(1, (value - startMs) / spanMs))
}

// Trackpad pinch arrives as ctrl+wheel; a plain wheel keeps scrolling the page.
const handleWheel = (event) => {
  if (!event.ctrlKey) return
  event.preventDefault()
  const fraction = fractionAt(event)
  if (fraction === null) return
  const range = zoomAround(timeline.value, fraction, event.deltaY)
  if (range) applyZoom(range)
}

const handleDoubleClick = (event) => {
  if (fractionAt(event) === null) return
  applyZoom(zoomOut(timeline.value))
}

// Registered by hand: a passive listener (Vue's default for wheel) cannot preventDefault.
watch(
  chartWrapRef,
  (el, prev) => {
    prev?.removeEventListener('wheel', handleWheel)
    el?.addEventListener('wheel', handleWheel, { passive: false })
  },
  { flush: 'post' }
)
onBeforeUnmount(() => chartWrapRef.value?.removeEventListener('wheel', handleWheel))
</script>

<style lang="less" scoped>
// Segmented control: a tinted track with the selected grain filled in primary.
// The radio-button skin sets border/radius/height with !important, so these must too.
.gantt-grain-toggle.@{ant-prefix}-radio-group {
  display: inline-flex;
  gap: 2px !important;
  padding: 2px !important;
  background: var(--detail-surface);
  border: 1px solid var(--border-color);
  border-radius: 4px !important;

  :deep(.@{ant-prefix}-radio-button-wrapper) {
    height: 28px !important;
    margin: 0 !important;
    padding: 0 12px !important;
    line-height: 28px;
    font-size: var(--text-sm);
    font-weight: 500;
    color: var(--detail-text-secondary);
    background: transparent;
    border: 0 !important;
    border-radius: 4px !important;
    box-shadow: none !important;

    &::before {
      display: none;
    }

    &:hover {
      color: var(--detail-text);
    }

    // Same pair as .text-inverse on a primary fill.
    &.@{ant-prefix}-radio-button-wrapper-checked,
    &.@{ant-prefix}-radio-button-wrapper-checked:hover {
      color: var(--primary-contrast-text, var(--page-background-color));
      background: var(--primary);
      box-shadow: none !important;

      span {
        color: var(--primary-contrast-text, var(--page-background-color));
      }
    }
  }
}

// Highcharts renders these as HTML from strings, so only :deep() rules can reach them.
.gantt-chart {
  // The header's menu button opens this one's menu; it must exist for Highcharts' cleanup.
  :deep(.highcharts-contextbutton) {
    display: none;
  }

  // Highcharts' collapse triangle; the label carries a chevron instead.
  :deep(.highcharts-label-icon) {
    display: none;
  }

  :deep(.gantt-icon) {
    display: inline-flex;
    flex-shrink: 0;
    width: 14px;
    height: 14px;
    overflow: hidden;

    svg {
      flex-shrink: 0;
      transform: scale(calc(14 / 24));
      transform-origin: 0 0;
    }
  }

  :deep(.gantt-pl__chevron) {
    color: var(--detail-text-secondary);
    transition: transform 0.15s;
  }

  :deep(.highcharts-treegrid-node-collapsed .gantt-pl__chevron) {
    transform: rotate(-90deg);
  }

  :deep(.gantt-pl) {
    display: flex;
    flex-direction: column;
    gap: 4px;
    line-height: 1.2;
    white-space: normal;
  }

  :deep(.gantt-pl--summary) {
    flex-direction: row;
    align-items: center;
    gap: 8px;

    .gantt-pl__name {
      flex: 1;
      color: var(--detail-text);
      font-size: var(--text-body);
      font-weight: 600;
    }
  }

  :deep(.gantt-pl__line),
  :deep(.gantt-pl__meta) {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  :deep(.gantt-pl__meta),
  :deep(.gantt-pl__track) {
    margin-inline-start: 14px;
  }

  :deep(.gantt-pl__name) {
    min-width: 0;
    overflow: hidden;
    color: var(--detail-text);
    font-size: var(--text-sm);
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  :deep(.gantt-pl__dot) {
    flex-shrink: 0;
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  :deep(.gantt-pl__diamond) {
    flex-shrink: 0;
    width: 9px;
    height: 9px;
    background: var(--secondary-yellow);
    border-radius: 2px;
    transform: rotate(45deg);
  }

  :deep(.gantt-pl__alert) {
    flex-shrink: 0;
    width: 6px;
    height: 6px;
    background: var(--secondary-red);
    border-radius: 50%;
  }

  :deep(.gantt-pl__id),
  :deep(.gantt-pl__count) {
    flex-shrink: 0;
    color: var(--detail-text-faint);
    font-size: var(--text-caption);
    font-weight: 500;
  }

  :deep(.gantt-pl__sep) {
    color: var(--detail-text-faint);
    font-size: var(--text-micro);
  }

  :deep(.gantt-pl__overdue) {
    color: var(--secondary-red);
    font-size: var(--text-micro);
    font-weight: 500;
  }

  :deep(.gantt-pl__pct) {
    margin-inline-start: auto;
    color: var(--detail-text-secondary);
    font-size: var(--text-caption);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  :deep(.gantt-pl__track) {
    display: block;
    height: 4px;
    overflow: hidden;
    background: var(--detail-tag-neutral-bg);
    border-radius: 9999px;

    span {
      display: block;
      height: 100%;
      border-radius: 9999px;
    }
  }

  :deep(.gantt-day) {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    line-height: 1;
  }

  :deep(.gantt-day__name) {
    color: var(--detail-text-faint);
    font-size: var(--text-xs);
    font-weight: 600;
    text-transform: uppercase;
  }

  :deep(.gantt-day__date) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    color: var(--detail-text-secondary);
    font-size: var(--text-caption);
    font-variant-numeric: tabular-nums;
  }

  :deep(.gantt-day__date--weekend) {
    color: var(--detail-text-faint);
  }

  :deep(.gantt-day__date--today) {
    background: var(--primary);
    color: var(--page-background-color);
    font-weight: 600;
  }

  :deep(.gantt-week) {
    color: var(--detail-text-secondary);
    font-size: var(--text-caption);
    font-weight: 500;
  }
}

// The tooltip renders outside the chart (tooltip.outside), in a body-level container that
// scoped :deep() cannot reach. Highcharts sets that container's z-index inline.
:global(.highcharts-tooltip-container:has(.gantt-tooltip)) {
  z-index: 1060 !important;
}

:global(.gantt-tooltip .gantt-tip) {
  width: 266px;
  font-size: var(--text-sm);
  white-space: normal;
}

:global(.gantt-tooltip .gantt-tip__head) {
  display: flex;
  align-items: center;
  gap: 10px;
}

:global(.gantt-tooltip .gantt-tip__icon) {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  background: var(--detail-pill-bg);
  border-radius: 6px;
}

:global(.gantt-tooltip .gantt-tip__icon--summary) {
  background: var(--detail-surface);
}

:global(.gantt-tooltip .gantt-tip__icon--milestone) {
  background: color-mix(in srgb, var(--secondary-yellow) 15%, transparent);
}

:global(.gantt-tooltip .gantt-tip__titles) {
  min-width: 0;
}

:global(.gantt-tooltip .gantt-tip__id) {
  color: var(--detail-text-secondary);
  font-size: var(--text-micro);
  font-weight: 500;
}

:global(.gantt-tooltip .gantt-tip__title) {
  overflow: hidden;
  color: var(--detail-text);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:global(.gantt-tooltip .gantt-tip__body) {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--detail-border-soft);
}

:global(.gantt-tooltip .gantt-tip__row) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

:global(.gantt-tooltip .gantt-tip__label) {
  color: var(--detail-text-secondary);
}

:global(.gantt-tooltip .gantt-tip__value) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--detail-text);
  font-weight: 500;
}

:global(.gantt-tooltip .gantt-tip__swatch) {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

:global(.gantt-tooltip .gantt-tip__muted) {
  color: var(--detail-text-faint);
}

:global(.gantt-tooltip .gantt-tip__overdue) {
  color: var(--secondary-red);
}

:global(.gantt-tooltip .gantt-tip__icon) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

:global(.gantt-tooltip .gantt-tip__glyph) {
  color: var(--primary);
}

:global(.gantt-tooltip .gantt-tip__icon--summary .gantt-tip__glyph) {
  color: var(--detail-text-secondary);
}

:global(.gantt-tooltip .gantt-tip__diamond) {
  width: 11px;
  height: 11px;
  background: var(--secondary-yellow);
  border-radius: 2px;
  transform: rotate(45deg);
}

:global(.gantt-tooltip .gantt-icon) {
  display: inline-flex;
  width: 14px;
  height: 14px;
  overflow: hidden;
}

:global(.gantt-tooltip .gantt-icon svg) {
  flex-shrink: 0;
  transform: scale(calc(14 / 24));
  transform-origin: 0 0;
}
</style>
