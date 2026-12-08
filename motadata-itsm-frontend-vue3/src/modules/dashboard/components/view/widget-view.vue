<template>
  <DashboardTile
    ref="tileRef"
    :tile-id="dashlet.i"
    :title="widget.name"
    :description="widget.description"
    :draggable="!disabled"
    :error="error"
    :remove-message="__t('remove_from_dashboard', { item: __tc('widget') })"
    :can-edit="widgetCanEdit"
    :show-edit="shouldShowViewIcon"
    :can-remove="!disabled && dashboardCanManage"
    :can-duplicate="!disabled && dashboardCanManage"
    :export-formats="exportFormats"
    :can-email-pdf="Boolean(emailDashboardAsPdf)"
    :chart-types="chartTypes"
    :current-chart-type="widgetType"
    @refresh="getData"
    @edit="showWidgetForm"
    @chart-type="handleChartTypeChange"
    @duplicate="$emit('duplicate')"
    @export="handleExport"
    @remove="$emit('remove')"
  >
    <template #title>
      <FlotoAnchorLink :aria-label="widget.name" @click="viewWidgetData">
        <h5 class="text-ellipsis mb-0 font-normal">{{ widget.name }}</h5>
      </FlotoAnchorLink>
    </template>
    <!-- nothing animates until the tile is in view: a board of looping loaders would repaint
         off-screen while the visible tiles are trying to load -->
    <div v-if="!hasBeenVisible" class="flex-1" aria-hidden="true" />
    <ChartLoader v-else-if="loading" />
    <WidgetNoData v-else-if="noData" class="h-100" />
    <div v-else class="flex-1 min-h-0 w-full overflow-auto">
      <ChartOptions
        v-if="chartData"
        :key="widget.visulizationType"
        :data="displaySeries"
        :widget-type="widget.visulizationType"
        :widget="widget"
        :filters="filters"
        :vertical="vertical"
        :enable-export="false"
        :enable-data-labels="false"
        :disable-data-point-click="isCxoTechnician() || widget.drillDownSupported === false"
        :categories="(chartData || {}).categories || []"
        :y-categories="chartData.yCategories"
      >
        <template #default="{ options }">
          <PieChartView
            v-if="isPie && options.series.length"
            ref="chartInstance"
            v-model:ranking="ranking"
            :rankable="sliceCount > RANKING_THRESHOLD"
            :options="options"
            :show-total="widgetType === WidgetTypeConstants.DONUT"
            :slice-count="sliceCount"
            class="flex-1 h-full w-full p-3"
          />
          <Chart
            v-else-if="options.series.length"
            ref="chartInstance"
            :options="options"
            class="flex-1 h-full w-full"
          />
          <div v-else class="flex flex-col flex-1 items-center justify-center">
            <MPlaceholder />
            <h5>Building Chart...</h5>
          </div>
        </template>
      </ChartOptions>
    </div>
  </DashboardTile>
  <!-- same modal the board creates widgets in: it has the room to show a live preview -->
</template>

<script setup>
import { ref, shallowRef, computed, watch, inject, defineAsyncComponent } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import WidgetNoData from './widget-no-data.vue'
import { cloneDeep } from 'lodash-es'
import { isCxoTechnician } from '@/utils/auth'
import { useLazyVisibility } from '@/composables/useLazyVisibility'
import { useDashboardApi } from '../../composables/useDashboardApi'
import ChartOptions from '@/components/chart/options/chart-options.vue'
import { WidgetTypeConstants } from '@/components/chart/helper'
import buildChartSeries from '@/components/chart/chart-series-builder'
import DashboardTile from '../dashboard-tile.vue'
import ChartLoader from '../chart-loader.vue'
import PieChartView from './pie-chart-view.vue'
import { DEFAULT_RANKING, RANKING_THRESHOLD, rankPieSeries } from '../../helpers/pie-ranking'
import { getSiblingChartTypes } from '../../helpers/widget-types'

// Highcharts (~756KB) is deferred so it stays out of the dashboard's initial
// critical chunk — the shell, KPI tiles and chart skeletons paint first, then
// each chart loads as its widget becomes visible (already gated by hasBeenVisible).
// KPI/table-only dashboards never load it.
const Chart = defineAsyncComponent(() => import('@/components/chart/chart.vue'))

defineOptions({ name: 'WidgetView' })

const props = defineProps({
  dashlet: { type: Object, required: true },
  filters: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  isOutOfSync: { type: Boolean, default: false },
  fetchPreviewFn: { type: Function, default: undefined },
  dashboardCanManage: { type: Boolean, default: true },
})

const emit = defineEmits(['remove', 'duplicate', 'edit'])

const router = useRouter()
const route = useRoute()
const { t, tc, __t, __tc } = useI18n()

// only the board provides this, so the menu entry stays hidden anywhere else the tile renders
const emailDashboardAsPdf = inject('emailDashboardAsPdf', null)
const { getWidgetPreviewApi, updateWidgetApi } = useDashboardApi()

const tileRef = ref(null)
const rootEl = computed(() => tileRef.value?.$el)
const chartInstance = ref(null)
const { hasBeenVisible } = useLazyVisibility(rootEl)

const chartData = shallowRef(null)
const widget = shallowRef({})
const loading = ref(true)
const processing = ref(false)
const noData = ref(false)
const error = ref(null)

const widgetType = computed(() => widget.value.visulizationType)

const isPie = computed(() =>
  [WidgetTypeConstants.PIE, WidgetTypeConstants.DONUT].includes(widgetType.value)
)

const sliceCount = computed(() =>
  isPie.value ? chartData.value?.series?.[0]?.data?.length || 0 : 0
)

const ranking = ref({ ...DEFAULT_RANKING })

const displaySeries = computed(() => {
  const series = chartData.value?.series || []
  // short pies are readable as they are, so only long ones get ranked
  if (!isPie.value || sliceCount.value <= RANKING_THRESHOLD) return series
  return series.map((item) => rankPieSeries(item, ranking.value, t('other')))
})

const vertical = computed(() => {
  if ([WidgetTypeConstants.VERTICAL_BAR].indexOf(widgetType.value) >= 0) {
    return true
  }
  return false
})

const shouldShowViewIcon = computed(() => {
  if (props.disabled) return false
  if (error.value && error.value.response && error.value.response.status === 403) {
    return false
  }
  return true
})

const widgetCanEdit = computed(() => widget.value.canEdit && props.dashboardCanManage)

// Both render from the live chart in the browser — the tile only holds the page of data
// it drew, so anything richer has to come from the server.
const EXPORT_FORMATS = [
  { key: 'image/png', text: t('image') },
  { key: 'application/pdf', text: t('pdf') },
]

const exportFormats = computed(() => (chartData.value ? EXPORT_FORMATS : []))

const chartTypes = computed(() =>
  widgetCanEdit.value ? getSiblingChartTypes({ t, tc, __tc }, widgetType.value) : []
)

const handleChartTypeChange = (type) => {
  if (type === widgetType.value) return
  processing.value = true
  updateWidgetApi({ ...widget.value, visulizationType: type })
    .then(getData)
    .finally(() => {
      processing.value = false
    })
}

const handleExport = (format) => {
  if (format === 'email-pdf') return emailDashboardAsPdf?.()
  chartInstance.value?.exportChart(format)
}

const viewWidgetData = () => {
  if (!props.disabled) return

  // if qualification null or drill-down unsupported (e.g. non-listing co-related view) then stop redirection
  if (!widget.value.serverQualifications || widget.value.drillDownSupported === false) return

  localStorage.setItem(
    'data-point-qualification',
    JSON.stringify(widget.value.serverQualifications)
  )
  router.push({
    name: 'dashboard.view-kpi-widget',
    params: { ...route.params, type: 'widget', id: widget.value.id },
  })
}

const getData = () => {
  loading.value = true
  noData.value = false
  chartData.value = null
  error.value = null

  const fetchApi = props.fetchPreviewFn || getWidgetPreviewApi

  fetchApi(props.dashlet.id, props.filters)
    .then((data) => {
      loading.value = false
      widget.value = Object.freeze({
        ...data.widget,
      })
      // Yield to the browser so the loading→skeleton transition paints before the
      // CPU-bound series build runs. requestIdleCallback defers it to when the
      // browser is idle; setTimeout(0) is the fallback for Safari.
      const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 0))
      scheduleIdle(() => {
        if (data.data.noData) {
          noData.value = true
        } else {
          chartData.value = Object.freeze(
            buildChartSeries(data.data, data.widget.visulizationType, {
              widgetId: data.widget.id,
            })
          )
        }
      })
    })
    .catch((e) => {
      loading.value = false
      error.value = e
    })
}

// The board owns one always-mounted editor, so opening it is a prop change, not a mount.
// canEdit carries the board's permission too, so the modal alone decides read-only;
// the chart already drawn here rides along so the editor paints it without a fetch.
const showWidgetForm = () => {
  emit('edit', {
    item: { ...cloneDeep(widget.value), canEdit: widgetCanEdit.value },
    preview: chartData.value,
  })
}

const chartPointClicked = ({ data, label }) => {
  localStorage.setItem('data-point-qualification', JSON.stringify(data))
  router.push({
    name: 'dashboard.view-kpi-widget',
    params: { ...route.params, type: 'widget', id: widget.value.id },
    query: { label: label },
  })
}

watch(
  () => props.filters,
  () => {
    if (hasBeenVisible.value) getData()
  },
  { deep: true }
)

watch(
  () => props.isOutOfSync,
  (newVal) => {
    if (newVal && hasBeenVisible.value) {
      getData()
    }
  }
)

watch(hasBeenVisible, (visible) => {
  if (visible) getData()
})
</script>
