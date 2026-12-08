<template>
  <div @mouseup="handleMouseUp">
    <div
      v-if="isDragging"
      style="
        position: absolute;
        top: 0;
        right: 0;
        bottom: 0;
        left: 0;
        background-color: transparent;
      "
    ></div>
    <div class="cy-panzoom pan-controller" style="position: absolute">
      <div class="cy-panzoom-zoom-in cy-panzoom-zoom-button" @click="handleZoom">
        <MIcon name="plus" />
      </div>
      <div class="cy-panzoom-zoom-out cy-panzoom-zoom-button" @click="handleZoomOut">
        <MIcon name="minus" />
      </div>
      <div class="cy-panzoom-reset cy-panzoom-zoom-button" @click="handleExpand">
        <MIcon name="expand" />
      </div>
      <div class="cy-panzoom-slider" style="position: relative">
        <div class="cy-panzoom-slider-background"></div>
        <div
          ref="sliderHandleRef"
          class="cy-panzoom-slider-handle"
          :style="{
            ...getTranformUsingDelta(0, canvasContext.sliderDeltaY),
            cursor: 'move',
          }"
          @mousedown="handleMouseDown"
          @mouseup.stop="handleMouseUp"
        ></div>
        <div
          class="cy-panzoom-no-zoom-tick cursor-pointer"
          style="top: 66.1015px"
          @click="handleReset"
        ></div>
      </div>
      <div class="cy-panzoom-panner">
        <div
          class="cy-panzoom-pan-up cy-panzoom-pan-button cursor-pointer"
          @click="handleMoveUp"
        ></div>
        <div
          class="cy-panzoom-pan-down cy-panzoom-pan-button cursor-pointer"
          @click="handleMoveDown"
        ></div>
        <div
          class="cy-panzoom-pan-left cy-panzoom-pan-button cursor-pointer"
          @click="handleMoveLeft"
        ></div>
        <div
          class="cy-panzoom-pan-right cy-panzoom-pan-button cursor-pointer"
          @click="handleMoveRight"
        ></div>
        <div
          class="cy-panzoom-pan-indicator"
          style="top: 24.993px; left: 39.3667px; display: none; background: rgb(127, 127, 127)"
        ></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, inject, nextTick } from 'vue'
import { getTranformUsingDelta } from '../../utils'
import Hammer from 'hammerjs'

defineOptions({ name: 'PanController' })

const canvasContext = inject('canvasContext')

const MAX_SLIDER_DELTAY = 88
const MIN_SLIDER_DELTAY = 1

const isDragging = ref(false)
const sliderHandleRef = ref(null)

function handleMouseDown() {
  isDragging.value = true
  nextTick(() => {
    const sliderElement = sliderHandleRef.value
    var hammertime = new Hammer(sliderElement)
    hammertime.get('pan').set({ direction: Hammer.DIRECTION_VERTICAL })
    hammertime.get('swipe').set({ direction: Hammer.DIRECTION_VERTICAL })
    hammertime.on('pan', handlePan)
  })
}

function handleMouseUp() {
  isDragging.value = false
  canvasContext.updateLastSliderDeltaY(canvasContext.sliderDeltaY)
}

function handlePan(e) {
  const newPossition = canvasContext.lastSliderDeltaY + e.deltaY
  if (newPossition >= MIN_SLIDER_DELTAY && newPossition <= MAX_SLIDER_DELTAY) {
    canvasContext.updateSliderDeltaY(newPossition)
  }
}

function handleZoom() {
  canvasContext.calculationBasedOnDelta(10)
}

function handleZoomOut() {
  canvasContext.calculationBasedOnDelta(-10)
}

function handleMoveRight() {
  canvasContext.calculationPanBasedOnValue(-1, 0)
}

function handleMoveLeft() {
  canvasContext.calculationPanBasedOnValue(1, 0)
}

function handleMoveUp() {
  canvasContext.calculationPanBasedOnValue(0, 1)
}

function handleMoveDown() {
  canvasContext.calculationPanBasedOnValue(0, -1)
}

function handleExpand() {
  canvasContext.updateSliderDeltaY(12)
}

function handleReset() {
  canvasContext.updateSliderDeltaY(66)
}
</script>

<style lang="less" scoped>
.pan-controller {
  top: unset;
  right: 50px;
  bottom: 140px;
  z-index: 2;
  .anticon {
    vertical-align: unset;
  }
}
</style>
