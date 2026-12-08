<template>
  <div ref="chartRef" class="h-full" />
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import Debounce from 'lodash/debounce'

const props = defineProps({
  constructorType: {
    type: String,
    default: 'chart',
  },
  highcharts: {
    type: Object,
    required: true,
  },
  options: {
    type: Object,
    required: true,
  },
  updateArgs: {
    type: Array,
    default: () => [true, true],
  },
  callback: {
    type: Function,
    default: undefined,
  },
})

const chartRef = ref(null)
let chart = null
let resizeObserver = null
let lastSize = null

const scheduleReflow = Debounce(() => {
  if (chart) chart.reflow()
}, 100)

watch(
  () => props.options,
  () => {
    if (chart) {
      chart.redraw()
    }
  }
)

const handleFullScreen = () => {
  if (chart) {
    setTimeout(() => {
      chart.reflow()
    }, 250)
  }
}

onMounted(() => {
  const HC = props.highcharts

  if (props.options && HC[props.constructorType]) {
    chart = HC[props.constructorType](
      chartRef.value,
      props.options,
      props.callback ? props.callback : null
    )
  } else {
    !props.options
      ? console.warn('The "options" parameter was not passed.')
      : console.warn(
          `'${props.constructorType}' constructor-type is incorrect. Sometimes this error is caused by the fact, that the corresponding module wasn't imported.`
        )
  }

  // reflow() repositions one a11y proxy element per legend item/point, each a
  // getBoundingClientRect + style write — a forced reflow apiece. Layout changes
  // (side panels, grid settling) fire this observer several times in a row, so
  // debounce to the settled size instead of reflowing on every intermediate one.
  resizeObserver = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect
    if (lastSize && lastSize.width === width && lastSize.height === height) return
    lastSize = { width, height }
    scheduleReflow()
  })
  resizeObserver.observe(chartRef.value)
  document.addEventListener('fullscreenchange', handleFullScreen)
})

onBeforeUnmount(() => {
  if (chart) {
    chart.destroy()
  }
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  scheduleReflow.cancel()
  document.removeEventListener('fullscreenchange', handleFullScreen)
})

defineExpose({ chart })
</script>
