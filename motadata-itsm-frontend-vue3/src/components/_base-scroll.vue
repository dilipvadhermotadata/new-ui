<template>
  <PerfectScrollbar
    ref="psRef"
    v-bind="attrs"
    :options="psOptions"
    :class="{ 'no-scroll': disabled, 'is-thin': thin }"
  >
    <slot />
  </PerfectScrollbar>
</template>

<script setup>
import {
  computed,
  defineOptions,
  useAttrs,
  ref,
  provide,
  defineExpose,
  onMounted,
  onBeforeUnmount,
} from 'vue'
import { PerfectScrollbar } from 'vue3-perfect-scrollbar'
import 'vue3-perfect-scrollbar/style.css'
import { FIXED_VIEW_CONTEXT } from './fixed-view-context'

defineOptions({
  name: 'FlotoScrollView',
})

const props = defineProps({
  showDuration: { type: Number, default: 500 },
  disabled: { type: Boolean, default: false },
  suppressX: { type: Boolean, default: false },
  suppressY: { type: Boolean, default: false },
  // a 4px thumb in place of the 6px one (11px on hover), for tight spaces such as tiles
  thin: { type: Boolean, default: false },
})

const attrs = useAttrs()

const psOptions = computed(() => ({
  handlers: props.disabled ? [] : ['click-rail', 'drag-thumb', 'keyboard', 'touch'],
  suppressScrollX: props.disabled || props.suppressX,
  suppressScrollY: props.disabled || props.suppressY,
  wheelPropagation: !props.disabled,
  showDelay: props.showDuration,
  keepShow: props.showDuration === 0,
}))

const defaultOpacity = computed(() => (props.showDuration === 0 ? 1 : 0))
const thumbOpacity = computed(() => (props.showDuration === 0 ? 0.3 : 0))
const transitionDuration = computed(() => `${props.showDuration}ms`)

const psRef = ref(null)

const scrollToTop = () => {
  if (psRef.value && psRef.value.$el) {
    psRef.value.$el.scrollTop = 0
  }
}

// The element that actually scrolls, for callers that have to read or drive it directly
// (IntersectionObserver roots, drag auto-scroll).
const getScrollElement = () => psRef.value?.$el || null

// RTL containers run scrollLeft from 0 (right edge) down to -max, so a fixed 0..max
// bounds check reads as "already at the end" and drops every horizontal wheel in Arabic.
const hasRoom = (pos, d, max, rtl) => (d < 0 ? pos > (rtl ? -max : 0) : pos < (rtl ? 0 : max) - 1)

// Wheel handler for nested scroll support
const handleWheel = (e) => {
  if (props.disabled) return
  const el = psRef.value?.$el
  if (!el) return

  let [dX, dY] = [e.deltaX, e.deltaY]
  if (e.shiftKey && Math.abs(dY) > Math.abs(dX)) [dX, dY] = [dY, 0]
  const vert = Math.abs(dY) >= Math.abs(dX)

  // Find nested scrollable child
  for (let n = e.target; n && n !== el; n = n.parentElement) {
    const s = getComputedStyle(n),
      canY = n.scrollHeight > n.clientHeight && /auto|scroll/.test(s.overflowY)
    const canX = n.scrollWidth > n.clientWidth && /auto|scroll/.test(s.overflowX)
    if ((vert && canY) || (!vert && canX)) {
      const pos = vert ? n.scrollTop : n.scrollLeft,
        max = vert ? n.scrollHeight - n.clientHeight : n.scrollWidth - n.clientWidth
      const d = vert ? dY : dX
      if (hasRoom(pos, d, max, !vert && s.direction === 'rtl')) {
        e.stopPropagation()
        return
      }
    }
  }

  // Scroll parent container
  const d = vert ? dY : dX,
    suppress = vert ? props.suppressY : props.suppressX
  const pos = vert ? el.scrollTop : el.scrollLeft,
    max = vert ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth
  const rtl = !vert && getComputedStyle(el).direction === 'rtl'
  if (!suppress && hasRoom(pos, d, max, rtl)) {
    el[vert ? 'scrollTop' : 'scrollLeft'] += d
    e.preventDefault()
    e.stopPropagation()
  }
}

// ps never re-measures on its own: after the container widens, its absolutely
// positioned rail-y stays at the old scrollLeft + width, inflating scrollWidth so
// the stale scrollLeft stays "valid" and the content is left scrolled out of view.
let resizeObserver
let updateFrame

// the same staleness applies when the content resizes inside a fixed container
// (column resize, async rows): rails keep the old scrollWidth and the bar never goes away
function observeContent() {
  const el = psRef.value?.$el
  if (!el) return
  for (const child of el.children) {
    // rails are moved by update() itself — observing them would feed back
    if (child.classList.contains('ps__rail-x') || child.classList.contains('ps__rail-y')) continue
    resizeObserver.observe(child)
  }
}

// ps.update() forces a synchronous layout, so coalesce bursts to one per frame
const scheduleUpdate = () => {
  if (updateFrame) return
  updateFrame = requestAnimationFrame(() => {
    updateFrame = null
    syncRtlScrollModel()
    psRef.value?.ps?.update()
    observeContent()
  })
}

// ps probes the RTL scroll model (negative vs positive scrollLeft) once, in its
// constructor. Our containers mount before their content overflows, so the probe can't
// tell and locks in the wrong model — leaving the horizontal thumb dead in Arabic.
// Re-probe once the content actually overflows; update() re-derives the rest from it.
function syncRtlScrollModel() {
  const el = psRef.value?.$el
  const ps = psRef.value?.ps
  if (!ps?.isRtl || !el || el.scrollWidth <= el.clientWidth) return
  const original = el.scrollLeft
  el.scrollLeft = -1
  ps.isNegativeScroll = el.scrollLeft < 0
  el.scrollLeft = original
}

onMounted(() => {
  const el = psRef.value?.$el
  if (!el) return
  el.addEventListener('wheel', handleWheel, { passive: false })
  resizeObserver = new ResizeObserver(scheduleUpdate)
  resizeObserver.observe(el)
  observeContent()
})

onBeforeUnmount(() => {
  psRef.value?.$el?.removeEventListener('wheel', handleWheel)
  resizeObserver?.disconnect()
  if (updateFrame) cancelAnimationFrame(updateFrame)
})

provide('floto-scroll-context', {
  scrollToTop,
  update: scheduleUpdate,
  getScrollElement,
})
provide(FIXED_VIEW_CONTEXT, { flattenNested: false })

defineExpose({ scrollToTop, update: scheduleUpdate, getScrollElement })
</script>

<style scoped>
/* Hide rails by default; only show when content actually overflows */
:deep(.ps__rail-x),
:deep(.ps__rail-y) {
  background-color: transparent !important;
  opacity: 0 !important;
  width: 8px !important;
  height: 8px !important;
  transition: opacity v-bind('transitionDuration') ease !important;
}

:deep(.ps--active-x) :deep(.ps__rail-x),
:deep(.ps--active-y) :deep(.ps__rail-y) {
  opacity: v-bind('defaultOpacity') !important;
}

:deep(.ps__thumb-x),
:deep(.ps__thumb-y) {
  background-color: var(--neutral-light) !important;
  opacity: v-bind('thumbOpacity') !important;
  border-radius: 5px !important;
  transition: opacity v-bind('transitionDuration') ease !important;
}

.ps--scrolling-x :deep(.ps__rail-x),
.ps--scrolling-y :deep(.ps__rail-y) {
  opacity: 1 !important;
}

.ps--scrolling-x :deep(.ps__thumb-x),
.ps--scrolling-y :deep(.ps__thumb-y) {
  opacity: 0.5 !important;
}

/* Descendant on purpose: a scroller nested inside (a crud table's own) thins out too.
   !important outranks perfect-scrollbar's hover/focus/drag sizes. */
.is-thin :deep(.ps__thumb-x) {
  bottom: 2px !important;
  height: 4px !important;
}
.is-thin :deep(.ps__thumb-y) {
  right: 2px !important;
  width: 4px !important;
}

/* When disabled, prevent any overflow and hide rails/thumbs */
:deep(.no-scroll) {
  overflow: hidden !important;
}
:deep(.no-scroll .ps__rail-x),
:deep(.no-scroll .ps__rail-y),
:deep(.no-scroll .ps__thumb-x),
:deep(.no-scroll .ps__thumb-y) {
  display: none !important;
}
</style>
