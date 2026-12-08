<template>
  <div class="base-scroll-view-container">
    <PerfectScrollbar ref="psRef" :options="options" v-bind="attrs" class="ps-container">
      <slot />
    </PerfectScrollbar>
  </div>
</template>

<script setup>
import { ref, computed, useAttrs, provide } from 'vue'
import { PerfectScrollbar } from 'vue3-perfect-scrollbar'
import 'perfect-scrollbar/css/perfect-scrollbar.css'
import { FIXED_VIEW_CONTEXT } from './fixed-view-context'

defineOptions({
  name: 'BaseScrollView',
})

const attrs = useAttrs()

const props = defineProps({
  showDuration: { type: Number, default: 500 },
})

const psRef = ref(null)

const scrollToTop = () => {
  const el = psRef.value?.$el
  if (el) {
    el.scrollTop = 0
  }
}

const getScrollElement = () => psRef.value?.$el || null

defineExpose({ scrollToTop, getScrollElement })
provide(FIXED_VIEW_CONTEXT, { flattenNested: false })

const options = computed(() => ({
  // Speed settings matching Vue 2 vuescroll
  wheelSpeed: 1,
  wheelPropagation: false,
  minScrollbarLength: 20,
  maxScrollbarLength: null,

  // Disable horizontal scrolling by default like Vue 2
  suppressScrollX: true,
  suppressScrollY: false,

  // Smooth scrolling settings
  swipeEasing: true,
  scrollingThreshold: 1000,
  useBothWheelAxes: false,

  // All event handlers enabled
  handlers: ['click-rail', 'drag-thumb', 'keyboard', 'wheel', 'touch'],
}))
</script>
