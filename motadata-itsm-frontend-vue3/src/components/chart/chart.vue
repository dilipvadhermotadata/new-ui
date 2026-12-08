<template>
  <HighchartComponent ref="chartRef" :options="chartOptions" :highcharts="hc" v-bind="$attrs" />
</template>

<script setup>
import { ref, computed } from 'vue'
import Highcharts from 'highcharts'
import { useToasts } from '@ui/services/toast'
import { useI18n } from '@/composables/useI18n'
import HighchartComponent from './highchart.vue'

// Highcharts 12.x modules self-initialize on import - just import them
import 'highcharts/highcharts-more'
import 'highcharts/modules/solid-gauge'
import 'highcharts/modules/sankey'
import 'highcharts/modules/heatmap'
import 'highcharts/modules/no-data-to-display'
import 'highcharts/modules/drilldown'
import 'highcharts/modules/exporting'
import 'highcharts/modules/export-data'
import 'highcharts/modules/offline-exporting'
import 'highcharts/modules/boost'
// Accessibility is imported so exports include a11y metadata, but the interactive
// a11y layer (DOM proxies per point) is disabled in default-config.js to avoid
// thousands of DOM elements on dashboards with many data-heavy charts.
import 'highcharts/modules/accessibility'

const { errorToast } = useToasts()
const { t } = useI18n()

// jsPDF + svg2pdf (~392KB) are only needed for offline PDF export. Load them on
// demand when the user clicks "Download PDF" rather than on every chart mount, so
// chart pages don't pay for a feature most users never invoke. textKey keeps the
// built-in localized label; this override follows the same menuItemDefinitions
// pattern the app already uses for downloadXLS/downloadCSV in chart-options.vue.
Highcharts.setOptions({
  exporting: {
    menuItemDefinitions: {
      downloadPDF: {
        textKey: 'downloadPDF',
        onclick: async function () {
          if (!window.jspdf) {
            try {
              const [{ jsPDF }] = await Promise.all([import('jspdf'), import('svg2pdf.js')])
              window.jspdf = { jsPDF }
            } catch {
              // TFS-42935 L3: chunk fetch failed (offline / stale deploy).
              errorToast(t('something_went_wrong'))
              return
            }
          }
          this.exportChartLocal({ type: 'application/pdf' })
        },
      },
    },
  },
})

/**
 * Override the reset function, we don't need to hide the tooltips and
 * crosshairs.
 */
const oldHighchartReset = Highcharts.Pointer.prototype.reset
Highcharts.Pointer.prototype.reset = function (force) {
  const options = this.chart.userOptions || this.options
  if (options.syncGroup === false || force) {
    setTimeout(() => oldHighchartReset.call(this))
    return
  }
  return undefined
}

/**
 * Highlight a point by showing tooltip, setting hover state and draw crosshair
 */
Highcharts.Point.prototype.highlight = function (event) {
  event = this.series.chart.pointer.normalize(event)
  this.onMouseOver() // Show the hover marker
  this.series.chart.tooltip.refresh(this) // Show the tooltip
  this.series.chart.xAxis[0].drawCrosshair(event, this) // Show the crosshair
}

const props = defineProps({
  options: { type: Object, required: true },
  syncGroup: { type: String, default: undefined },
})

const chartRef = ref(null)

const hc = computed(() => Highcharts)

const chartOptions = computed(() => {
  return Highcharts.merge(props.options, {
    syncGroup: props.syncGroup || false,
    ...(props.syncGroup
      ? {
          xAxis: {
            crosshair: true,
            events: {
              setExtremes: syncExtremes,
            },
          },
        }
      : {}),
  })
})

const showSeries = () => {
  chartRef.value?.chart.series.forEach((s) => s.show())
}

const resetPointer = () => {
  chartRef.value?.chart.pointer.reset(true)
}

const syncExtremes = (e) => {
  const thisChart = chartRef.value?.chart
  if (!thisChart) return

  if (e.trigger !== 'syncExtremes') {
    const syncGroup = props.syncGroup || false
    const charts = Highcharts.charts.filter(Boolean).filter((c) => {
      const options = c.userOptions || c.options
      return options && options.syncGroup === syncGroup && syncGroup && c !== thisChart
    })

    charts.forEach((chart) => {
      if (chart.xAxis[0].setExtremes) {
        const rangeDifference = chart.series[0].options.rangeDifference
        chart.xAxis[0].setExtremes(
          e.min ? e.min + rangeDifference : e.min,
          e.max ? e.max + rangeDifference : e.max,
          undefined,
          false,
          {
            trigger: 'syncExtremes',
          }
        )
      }
    })
  }
}

const handlePointHightlight = (e) => {
  const syncGroup = props.syncGroup || false
  const charts = Highcharts.charts.filter(Boolean).filter((c) => {
    const options = c.userOptions || c.options
    return options && options.syncGroup === syncGroup && syncGroup
  })

  charts.forEach((chart) => {
    const event = chart.pointer.normalize(e)
    if (chart.series.length) {
      const point = chart.series[0].searchPoint(event, true)
      if (point) {
        point.highlight(e)
      }
    }
  })
}

/**
 * Client-side export. `offline-exporting` is already imported and `fallbackToExportServer`
 * is false, so nothing leaves the browser — which matters for an on-prem deployment.
 * @param {string} type a MIME type Highcharts understands, e.g. 'image/png'
 */
const exportChart = (type) => {
  chartRef.value?.chart?.exportChartLocal({ type })
}

defineExpose({ showSeries, resetPointer, exportChart })
</script>
