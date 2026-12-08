<template>
  <div
    ref="canvasLayoutRef"
    class="canvas-layout"
    @mousedown="handleMouseDown"
    @mouseup="handleMouseUp"
    @mousewheel="handleWheel"
  >
    <div ref="canvasDashboardRef" class="canvas-dashboard">
      <div
        class="flow"
        :style="{
          ...getTranformUsingDelta(
            canvasContext.canvasDeltaX,
            canvasContext.canvasDeltaY,
            canvasContext.canvasScale
          ),
        }"
      >
        <BrainConnector
          :links="canvasContext.brainLinks"
          :width="canvasWidth"
          :height="canvasHeight"
        />
        <Brains :brains="canvasContext.brains" />
      </div>
    </div>
    <Pan />
  </div>
</template>

<script setup>
import { ref, inject, onMounted, onBeforeUnmount } from 'vue'
import Pan from './pan-controller/pan.vue'
import Brains from './brains.vue'
import BrainConnector from './brain-connector.vue'
import { getTranformUsingDelta, brainConfig } from '../utils'

defineOptions({ name: 'CanvasLayout' })

const canvasContext = inject('canvasContext')

const canvasLayoutRef = ref(null)
const canvasDashboardRef = ref(null)
const canvasWidth = ref(0)
const canvasHeight = ref(0)

let resizeObserver = null

onMounted(() => {
  canvasContext.onMouseDown(canvasDashboardRef.value)
  resizeObserver = new ResizeObserver(() => {
    canvasContext.setCanvasLayoutWidth(canvasLayoutRef.value.offsetWidth)
    canvasWidth.value = canvasLayoutRef.value.offsetWidth
    canvasHeight.value = canvasLayoutRef.value.offsetHeight
  })
  resizeObserver.observe(canvasLayoutRef.value)
})

onBeforeUnmount(() => {
  if (resizeObserver) resizeObserver.disconnect()
})

function handleMouseDown() {
  canvasContext.onMouseDown(canvasDashboardRef.value)
}

function handleMouseUp() {
  canvasContext.onMouseUp(canvasDashboardRef.value)
}

function handleWheel(e) {
  canvasContext.onWheel(e)
}
</script>
