<template>
  <div
    ref="containerRef"
    class="floto-table-skeleton relative w-full h-full min-h-50 flex-1 self-stretch flex flex-col py-2 overflow-hidden"
  >
    <div
      class="skeleton-row skeleton-row--header relative flex items-center w-full gap-4 px-4 py-4 bg-(--page-background-color) border-t border-b-2 border-(--border-color) shrink-0"
    >
      <div
        v-for="i in columns"
        :key="'h-' + i"
        class="skeleton-bar h-2.5 rounded-full"
        :style="{ flex: cellFlex(i) }"
      />
    </div>
    <div class="flex-1 min-h-0">
      <div
        v-for="r in totalRows"
        :key="'r-' + r"
        class="skeleton-row relative flex items-center w-full gap-4 px-4 py-3.5 bg-(--page-background-color) border-t border-b border-(--border-color) -mb-px"
        :style="{ '--row-delay': Math.min(r, 12) * 0.05 + 's' }"
      >
        <div
          v-for="c in columns"
          :key="'c-' + c"
          class="skeleton-bar h-2.5 rounded-full"
          :style="{ flex: cellFlex(c) }"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

defineOptions({ name: 'FlotoTableSkeleton' })

const props = defineProps({
  rows: { type: Number, default: 0 },
  columns: { type: Number, default: 6 },
  rowHeight: { type: Number, default: 42 },
})

const containerRef = ref(null)
const measuredRows = ref(8)
let observer = null
let rafId = null
let timeoutIds = []

const totalRows = computed(() =>
  props.rows > 0 ? props.rows : measuredRows.value,
)

const recalc = () => {
  const el = containerRef.value
  if (!el) return
  const headerEl = el.querySelector('.skeleton-row--header')
  const headerH = headerEl ? headerEl.getBoundingClientRect().height : 0
  const rect = el.getBoundingClientRect()
  const fromViewport = Math.max(0, window.innerHeight - rect.top - 16)
  const fromContainer = el.clientHeight
  const available = Math.max(fromContainer, fromViewport) - headerH
  if (available > 0) {
    const count = Math.ceil(available / props.rowHeight)
    if (count > measuredRows.value) measuredRows.value = count
    else measuredRows.value = Math.max(3, count)
  }
}

const cellFlex = (index) => {
  const weights = [2.6, 2.2, 1.8, 1.4, 2.0, 1.6, 1.8, 1.2]
  const weight = weights[(index - 1) % weights.length]
  return `${weight} 1 0`
}

const scheduleRecalc = () => {
  if (rafId) cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(recalc)
}

onMounted(() => {
  scheduleRecalc()
  timeoutIds.push(setTimeout(scheduleRecalc, 50))
  timeoutIds.push(setTimeout(scheduleRecalc, 200))
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(scheduleRecalc)
    observer.observe(containerRef.value)
    if (containerRef.value.parentElement) {
      observer.observe(containerRef.value.parentElement)
    }
  }
  window.addEventListener('resize', scheduleRecalc)
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  timeoutIds.forEach(clearTimeout)
  timeoutIds = []
  if (observer) {
    observer.disconnect()
    observer = null
  }
  window.removeEventListener('resize', scheduleRecalc)
})
</script>

<style scoped lang="less">
.floto-table-skeleton::after {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 80%;
  pointer-events: none;
  z-index: 1;
  background: linear-gradient(
    180deg,
    rgba(0, 0, 0, 0) 0%,
    rgba(0, 0, 0, 0.025) 50%,
    rgba(0, 0, 0, 0) 100%
  );
  animation: pageSweep 2.6s ease-in-out infinite;
}

:global(body.theme-dark) .floto-table-skeleton::after,
:global(.theme-dark) .floto-table-skeleton::after {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.035) 50%,
    rgba(255, 255, 255, 0) 100%
  );
}

.skeleton-row {
  opacity: 0;
  transform: translateY(8px);
  animation: rowFadeInUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  animation-delay: var(--row-delay, 0s);
}

.skeleton-row--header {
  animation-delay: 0s;
}

.skeleton-bar {
  background: linear-gradient(
    90deg,
    var(--loader-primary-color) 0%,
    var(--loader-secondary-color) 50%,
    var(--loader-primary-color) 100%
  );
  background-size: 200% 100%;
  animation: shimmerX 1.6s linear infinite;
}

@keyframes rowFadeInUp {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes shimmerX {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

@keyframes pageSweep {
  0% {
    transform: translateY(-100%);
  }
  100% {
    transform: translateY(200%);
  }
}

:global(body.disable-animation) {
  .skeleton-row,
  .skeleton-bar {
    animation: none !important;
    opacity: 1;
    transform: none;
  }
  .floto-table-skeleton::after {
    animation: none !important;
  }
}
</style>
