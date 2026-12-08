<template>
  <div ref="scrollEl" class="virtual-sortable-list" @scroll="onScroll">
    <div :style="{ height: topPad + 'px' }" />
    <VueDraggable
      v-model="windowModel"
      :tag="tag"
      :handle="handle"
      :animation="animation"
      :disabled="disabled"
      :scroll="scroll"
      :scroll-sensitivity="scrollSensitivity"
      :scroll-speed="scrollSpeed"
      :bubble-scroll="bubbleScroll"
      @start="onDragStart"
      @end="onDragEnd"
    >
      <div
        v-for="item in windowModel"
        :key="itemKey(item)"
        class="virtual-sortable-row"
        :style="{ height: rowHeight + 'px' }"
      >
        <slot name="item" :item="item" />
      </div>
    </VueDraggable>
    <div :style="{ height: bottomPad + 'px' }" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'

defineOptions({ name: 'VirtualSortableList' })

const props = defineProps({
  modelValue: { type: Array, required: true },
  disabled: { type: Boolean, default: false },
  handle: { type: String, default: undefined },
  // uniform row height is required for the windowing math; must match rendered height
  rowHeight: { type: Number, default: 36 },
  overscan: { type: Number, default: 20 },
  keyField: { type: String, default: undefined },
  tag: { type: String, default: 'ul' },
  animation: { type: Number, default: 150 },
  scroll: { type: Boolean, default: true },
  scrollSensitivity: { type: Number, default: 80 },
  scrollSpeed: { type: Number, default: 14 },
  bubbleScroll: { type: Boolean, default: true },
})

const emit = defineEmits(['update:model-value'])

const scrollEl = ref(null)
const renderStart = ref(0)
const viewportH = ref(360)
const dragging = ref(false)
// during a drag the window only grows (never drops rendered rows), so Sortable's
// dragged node and its siblings stay put while new drop targets are appended
const dragStart = ref(0)
const dragEnd = ref(0)

function itemKey(item) {
  return props.keyField ? item[props.keyField] : item
}

const total = computed(() => props.modelValue.length)
const rowsPerView = computed(
  () => Math.ceil(viewportH.value / props.rowHeight) + props.overscan * 2
)
const start = computed(() => {
  if (dragging.value) return dragStart.value
  return Math.max(0, Math.min(renderStart.value, total.value - rowsPerView.value))
})
const end = computed(() => {
  if (dragging.value) return dragEnd.value
  return Math.min(total.value, start.value + rowsPerView.value)
})
const topPad = computed(() => start.value * props.rowHeight)
const bottomPad = computed(() => Math.max(0, (total.value - end.value) * props.rowHeight))

const windowModel = computed({
  get() {
    return props.modelValue.slice(start.value, end.value)
  },
  set(reordered) {
    const s = start.value
    emit('update:model-value', [
      ...props.modelValue.slice(0, s),
      ...reordered,
      ...props.modelValue.slice(s + reordered.length),
    ])
  },
})

// stepped so the window shifts every few rows instead of remounting a row per row scrolled
const WINDOW_STEP = 4

function desiredStart(scrollTop) {
  const first = Math.max(0, Math.floor(scrollTop / props.rowHeight) - props.overscan)
  return first - (first % WINDOW_STEP)
}

function onScroll(e) {
  viewportH.value = e.target.clientHeight
  const ds = desiredStart(e.target.scrollTop)
  if (dragging.value) {
    // grow only — extend the window toward wherever auto-scroll is heading, but
    // never remove rows already rendered mid-drag (that would break Sortable)
    dragStart.value = Math.min(dragStart.value, ds)
    dragEnd.value = Math.max(dragEnd.value, Math.min(total.value, ds + rowsPerView.value))
  } else {
    renderStart.value = ds
  }
}

function onDragStart() {
  dragStart.value = start.value
  dragEnd.value = end.value
  dragging.value = true
}

function onDragEnd() {
  dragging.value = false
  if (scrollEl.value) renderStart.value = desiredStart(scrollEl.value.scrollTop)
}

onMounted(() => {
  if (scrollEl.value) viewportH.value = scrollEl.value.clientHeight
})
</script>

<style scoped>
.virtual-sortable-list {
  max-height: 45vh;
  overflow-y: auto;
}
.virtual-sortable-row {
  display: flex;
  align-items: center;
  overflow: hidden;
}
</style>
