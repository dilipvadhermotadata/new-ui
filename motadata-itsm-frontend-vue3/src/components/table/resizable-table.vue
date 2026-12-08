<template>
  <div
    ref="container"
    class="w-full flex flex-col"
    :class="{ 'flex-1': minHeight > 0 }"
    :style="{ minHeight: `${minHeight}px` }"
  >
    <div v-if="useScroll" class="flex flex-col min-w-0 flex-1 h-full">
      <MRow class="flex-1 min-h-0 flex-no-wrap overflow-x-hidden" :gutter="0">
        <MCol class="flex flex-col overflow-hidden h-full">
          <FlotoScrollView
            ref="scrollView"
            :show-duration="0"
            class="resizable-table-scroll-container h-full"
          >
            <div class="columns-resizable" :class="{ sticky: stickyHeaders }">
              <div ref="resizeContainer" />
            </div>
            <slot />
          </FlotoScrollView>
        </MCol>
      </MRow>
    </div>
    <template v-else>
      <div class="columns-resizable" :class="{ sticky: stickyHeaders }">
        <div ref="resizeContainer" />
      </div>
      <slot />
    </template>
  </div>
</template>

<script setup>
import { ref, reactive, watch, inject, onMounted, onBeforeUnmount, nextTick } from 'vue'
import Throttle from 'lodash/debounce'

defineOptions({
  name: 'ResizableTable',
})

// Props
const props = defineProps({
  //eslint-disable-next-line
  useScroll: { type: Boolean, default: true },
  minWidth: { type: [String, Number], default: undefined },
  stickyHeaders: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  minHeight: { type: Number, default: 150 },
})

// Emits
const emit = defineEmits(['width-changed', 'resize-done'])

// Refs
const container = ref(null)
const resizeContainer = ref(null)
const scrollView = ref(null)
let resizeObserver = null

// the table overflows a fixed-size scroll container, so its own box never changes:
// only the table can tell the scrollbar its measurements went stale
const outerScrollContext = inject('floto-scroll-context', null)
function refreshScrollbar() {
  const update = scrollView.value?.update || outerScrollContext?.update
  update?.()
}

// State
const state = reactive({
  table: null,
  bars: null,
  th: null,
  thead: null,
  moving: false,
  movingIndex: 0,
  columnWidths: [],
  theadMouseEnter: null,
  theadMouseLeave: null,
})

// Methods
const emitWidthChange = Throttle(() => {
  emit('width-changed', state.columnWidths)
}, 100)

function getTable() {
  if (state.table) return state.table
  if (!container.value) return null
  const table = container.value.querySelector('table')
  if (!table) {
    console.error('Please provide table tag inside resizeable table')
    return
  }
  state.table = table
  return state.table
}

function getThead() {
  if (state.thead) return state.thead
  const table = getTable()
  if (!table) return null
  state.thead = table.querySelector('thead')
  return state.thead
}

function getHeaders(getFresh = false) {
  if (state.th && !getFresh) return state.th
  const thead = getThead()
  if (!thead) return []
  let ths = thead.querySelectorAll('th:not(.checkbox):not(.non-resizable)')
  if (ths.length === 0) {
    ths = thead.querySelectorAll('td:not(.checkbox):not(.non-resizable)')
  }
  state.th = ths
  return state.th
}

function getBars() {
  if (state.bars) return state.bars
  if (!resizeContainer.value) return []
  state.bars = resizeContainer.value.querySelectorAll('.resize-handler')
  return state.bars
}

function buildResizeContainer() {
  const table = getTable()
  const ths = getHeaders()
  if (!table || !resizeContainer.value || !ths.length) return
  table.style.position = 'relative'
  resizeContainer.value.style.position = 'relative'
  resizeContainer.value.style.width = table.offsetWidth + 'px'
  const widths = []
  ths.forEach((th, index) => {
    let newWidth = th.offsetWidth
    if (newWidth <= 80) newWidth = 80
    if (th.style.minWidth && cutPx(th.style.minWidth) > newWidth) {
      newWidth = cutPx(th.style.minWidth)
    }
    widths.push(newWidth)
    if (index + 1 >= ths.length) return
    const nextTh = ths[index + 1]
    const bar = buildBar()
    bar.style.left = nextTh.offsetLeft - 4 + 'px'
    bar.setAttribute('data-index', index)
    bar.className = 'resize-handler'
    resizeContainer.value.appendChild(bar)
  })
  emit('width-changed', widths)
}

function buildBar() {
  const bar = document.createElement('div')
  return bar
}

function adjustBars() {
  const bars = getBars()
  const ths = getHeaders()
  const widths = []
  bars.forEach((bar, index) => {
    const nextTh = ths[index + 1]
    if (!ths[index] || !nextTh) return
    widths.push(ths[index].offsetWidth)
    bar.style.left = nextTh.offsetLeft - 4 + 'px'
  })
  state.columnWidths = widths
  // build-time px width would otherwise keep the scroll container overflowing
  const table = getTable()
  if (table && resizeContainer.value) {
    resizeContainer.value.style.width = table.offsetWidth + 'px'
  }
  refreshScrollbar()
  notifyWidthChangesToParent()
}

// browser re-flows the table when space is tight, ignoring the px widths we set,
// so handles must follow the actual header offsets instead of the mount-time ones
const scheduleAdjustBars = Throttle(() => {
  if (!props.disabled) adjustBars()
}, 100)

function notifyWidthChangesToParent(calculate = false) {
  if (calculate) {
    const widths = []
    const ths = getHeaders()
    ths.forEach((th) => {
      widths.push(th.offsetWidth)
    })
    state.columnWidths = widths
  }
  emitWidthChange()
}

function cutPx(str) {
  return +str.replace('px', '')
}

function bindEvents() {
  const bars = getBars()
  const table = getTable()
  bars.forEach((bar) => {
    bar.addEventListener('mousedown', mouseDown)
  })
  document.addEventListener('mouseup', mouseUp)
  if (resizeContainer.value) {
    resizeContainer.value.addEventListener('mousemove', mouseMove)
  }
  if (table) {
    table.addEventListener('mousemove', mouseMove)
  }
}

function unbindEvents() {
  const bars = getBars()
  const table = getTable()
  bars.forEach((bar) => {
    bar.removeEventListener('mousedown', mouseDown)
  })
  document.removeEventListener('mouseup', mouseUp)
  if (resizeContainer.value) {
    resizeContainer.value.removeEventListener('mousemove', mouseMove)
  }
  if (table) {
    table.removeEventListener('mousemove', mouseMove)
  }
}

// function resetHeaderWidth() {
//   const ths = getHeaders(true)
//   ths.forEach((th) => {
//     const initialWidth = th.getAttribute('data-initial-width')
//     th.style.width = initialWidth
//   })
//   notifyWidthChangesToParent(true)
// }

function destroy() {
  unbindEvents()
  state.table = null
  state.bars = null
  state.th = null
  state.thead = null
  state.moving = false
  state.movingIndex = 0
  destroyResizeContainer()

  // Remove thead event listeners if present
  const table = getTable()
  if (table) {
    const tr = table.querySelector('thead > tr')
    if (tr) {
      if (state.theadMouseEnter) {
        tr.removeEventListener('mouseenter', state.theadMouseEnter)
      }
      if (state.theadMouseLeave) {
        tr.removeEventListener('mouseleave', state.theadMouseLeave)
      }
    }
  }
}

function destroyResizeContainer() {
  if (resizeContainer.value) {
    resizeContainer.value.innerHTML = ''
    // stale px width keeps the scroll container overflowing after the table shrinks
    resizeContainer.value.style.width = ''
  }
}

function mouseDown(e) {
  // column configs may bind % / rem widths; cutPx needs px during the drag
  getHeaders().forEach((th) => (th.style.width = th.offsetWidth + 'px'))
  state.moving = true
  state.movingIndex = parseInt(e.target.getAttribute('data-index'), 10)
  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'
  document.body.style['-webkit-user-select'] = 'none'
}

function mouseUp() {
  if (!state.moving) return
  state.moving = false
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
  emit('resize-done', state.columnWidths)
  adjustBars()
}

function mouseMove(e) {
  if (state.moving) {
    const ths = getHeaders()
    const bars = getBars()
    const th = ths[state.movingIndex]
    const nextTh = ths[state.movingIndex + 1]
    const bar = bars[state.movingIndex]
    let newWidth = cutPx(th.style.width) + e.movementX
    if (newWidth <= 80) newWidth = 80
    if (th.style.minWidth && cutPx(th.style.minWidth) > newWidth) {
      newWidth = cutPx(th.style.minWidth)
    }
    th.style.width = newWidth + 'px'
    bar.style.left = nextTh.offsetLeft - 4 + e.movementX + 'px'
    requestAnimationFrame(() => {
      adjustBars()
    })
  }
}

// Setup thead hover events
function setupTheadHoverEvents() {
  const table = getTable()
  if (table && resizeContainer.value) {
    const tr = table.querySelector('thead > tr')
    if (tr) {
      state.theadMouseEnter = () => {
        resizeContainer.value.classList.add('thead-hover')
      }
      state.theadMouseLeave = () => {
        resizeContainer.value.classList.remove('thead-hover')
      }
      tr.addEventListener('mouseenter', state.theadMouseEnter)
      tr.addEventListener('mouseleave', state.theadMouseLeave)
    }
  }
}

// Watchers
watch(
  () => props.disabled,
  (newValue) => {
    if (newValue) {
      destroy()
    } else {
      nextTick(() => {
        buildResizeContainer()
        bindEvents()
        nextTick(() => {
          adjustBars()
        })
      })
    }
  }
)

// Lifecycle hooks
onMounted(() => {
  if (!props.disabled) {
    buildResizeContainer()
    bindEvents()
    requestAnimationFrame(() => {
      adjustBars()
    })
    setupTheadHoverEvents()
  }
  const table = getTable()
  if (table && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(scheduleAdjustBars)
    resizeObserver.observe(table)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  scheduleAdjustBars.cancel()
  destroy()
})
</script>

<style lang="less">
.columns-resizable {
  .thead-hover {
    .resize-handler {
      border-left: 1px solid var(--neutral-light);
    }
  }

  &.sticky {
    position: sticky;
    top: 0;
    z-index: 3;
  }

  .resize-handler {
    position: absolute;
    top: 10px;
    z-index: 1;
    width: 8px;
    height: 15px;
    cursor: col-resize;
    transition: border-color 0.2s;

    &:hover {
      border-left: 1px solid var(--neutral-light);
    }
  }
}
</style>
