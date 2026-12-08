<template>
  <!-- One tick per rendered H1/H2; hovering the rail reveals a table of
       contents, clicking scrolls that heading to the top of the column. -->
  <div
    v-if="sections.length"
    class="kb-nav pointer-events-none sticky top-1/2 z-20 mr-4 h-0 w-0 self-end"
  >
    <div class="pointer-events-auto -translate-y-1/2">
      <div
        class="relative flex flex-col items-end gap-2 py-2"
        @mouseenter="tocOpen = true"
        @mouseleave="tocOpen = false"
      >
        <MButton
          v-for="(s, i) in sections"
          :key="s.id"
          variant="transparent"
          :shadow="false"
          class="btn-unstyled kb-nav__tick h-3! leading-none! cursor-pointer justify-end"
          :aria-label="s.text"
          @click="scrollTo(s, i)"
        >
          <span
            class="block h-0.5 rounded-full transition-all duration-200"
            :class="
              i === activeIndex ? 'w-6 bg-primary' : 'w-4 bg-(--detail-border) group-hover:w-6'
            "
          ></span>
        </MButton>

        <div
          class="absolute top-1/2 right-full mr-3 w-67 -translate-y-1/2 rounded-[10px] border border-(--border-color) bg-(--page-background-color) py-1.5 shadow-lg transition-opacity duration-150"
          :class="tocOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'"
        >
          <MButton
            v-for="(s, i) in sections"
            :key="'toc-' + s.id"
            variant="transparent"
            :shadow="false"
            class="btn-unstyled kb-nav__toc-item w-full cursor-pointer gap-2 px-3 py-1.5 text-left text-[length:var(--text-sm)]! leading-snug font-medium transition-colors hover:bg-(--grid-header-hover-bg)"
            :class="
              i === activeIndex ? 'text-primary' : 'text-[color:var(--detail-text-secondary)]!'
            "
            @click="scrollTo(s, i)"
          >
            <span
              class="size-1.5 shrink-0 rounded-full"
              :class="i === activeIndex ? 'bg-primary' : 'bg-transparent'"
            ></span>
            <span class="truncate">{{ s.text }}</span>
          </MButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { animateScrollTop } from '@/utils/smooth-scroll'

defineOptions({ name: 'KnowledgeArticleNavigator' })

const props = defineProps({
  /** The scrolling column the headings live in — also the observer root. */
  scroller: { type: Object, default: null },
  /** Where to look for headings inside the scroller. */
  contentSelector: { type: String, default: '#kb-display' },
})

// Reference lands the clicked heading this far below the column's top edge.
const SCROLL_OFFSET = 39

// A click parks a heading at exactly SCROLL_OFFSET; without slack the
// highlight drops a tick on sub-pixel rounding the moment the pin releases.
const LINE_TOLERANCE = 4

const FLASH_CLASS = 'kb-nav-flash'

// Upper bound on the smooth scroll above; scroll events within it are ours.
const SMOOTH_SCROLL_MS = 900

// Gestures that mean the reader took over from a clicked heading.
const UNPIN_EVENTS = ['wheel', 'touchmove', 'keydown']

const sections = ref([])
const activeIndex = ref(0)
const pinnedIndex = ref(null)
const tocOpen = ref(false)

let observer = null
let mutation = null
let resize = null
let rebuildTimer = null
let flashTimer = null
// Our own smooth scroll emits scroll events; ignore them until it has landed.
let programmaticUntil = 0

function resolveScroller() {
  return props.scroller || document.querySelector('.detail-v2-left-scroll')
}

// Only headings that actually render: the article keeps a print-only header
// block (display:none) whose <h2> must not earn a tick.
function isRendered(el) {
  return el.getClientRects().length > 0
}

function collect() {
  const root = resolveScroller()
  const content = root && root.querySelector(props.contentSelector)
  if (!content) {
    sections.value = []
    return
  }
  const heads = [...content.querySelectorAll('h1, h2')].filter(isRendered)
  sections.value = heads.map((el, i) => {
    if (!el.id) el.id = `kb-sec-${i + 1}`
    return { id: el.id, el, text: el.textContent.trim() }
  })
  observe()
}

// Compared in DOCUMENT space (the scrollTop that would park each heading on
// the line) so the result is stable and the tail below shares the scale.
function updateActive() {
  // A click outranks scroll position: near the end the scroll clamps, so
  // several headings resolve to one scrollTop.
  if (pinnedIndex.value !== null) return
  const root = resolveScroller()
  if (!root || !sections.value.length) return
  const rootTop = root.getBoundingClientRect().top
  const scrollTop = root.scrollTop
  const maxScroll = root.scrollHeight - root.clientHeight
  const need = sections.value.map(
    (s) => s.el.getBoundingClientRect().top - rootTop + scrollTop - SCROLL_OFFSET
  )

  let idx = 0
  need.forEach((n, i) => {
    if (n <= scrollTop + LINE_TOLERANCE) idx = i
  })

  // Headings needing more scroll than exists never reach the line, so spread
  // them over what is left; activating them at once skips all but the last.
  const firstUnreachable = need.findIndex((n) => n > maxScroll)
  if (maxScroll > 0 && firstUnreachable > 0) {
    const from = need[firstUnreachable - 1]
    const scrollLeft = maxScroll - from
    const tailSpan = need[need.length - 1] - from
    if (scrollLeft > 0 && tailSpan > 0) {
      const progress = (scrollTop - from) / scrollLeft
      need.forEach((n, i) => {
        if (i >= firstUnreachable && progress >= (n - from) / tailSpan) idx = i
      })
    }
  }

  activeIndex.value = idx
}

function observe() {
  observer?.disconnect()
  const root = resolveScroller()
  if (!root || !sections.value.length) return
  observer = new IntersectionObserver(updateActive, { root, threshold: [0, 1] })
  sections.value.forEach((s) => observer.observe(s.el))
  // An image, font or collapsible moves every heading without firing the
  // mutation or scroll handlers, stranding the highlight.
  resize?.disconnect()
  resize = new ResizeObserver(() => updateActive())
  resize.observe(root)
  const content = root.querySelector(props.contentSelector)
  if (content) resize.observe(content)
  updateActive()
}

function scrollTo(section, index) {
  const root = resolveScroller()
  if (!root || !section.el) return
  pinnedIndex.value = index
  activeIndex.value = index
  const top =
    section.el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop
  animateScrollTop(root, Math.max(0, top - SCROLL_OFFSET))
  programmaticUntil = performance.now() + SMOOTH_SCROLL_MS
  flash(section.el)
}

// Headings in the final frame cannot reach the top, so the page does not move;
// they are already on screen, so mark the target instead.
function flash(el) {
  clearTimeout(flashTimer)
  const root = resolveScroller()
  root?.querySelectorAll('.' + FLASH_CLASS).forEach((n) => n.classList.remove(FLASH_CLASS))
  // Measured so the band starts below the heading's own padding-top, which is
  // the gap from the paragraph above.
  el.style.setProperty('--kb-flash-top', getComputedStyle(el).paddingTop || '0px')
  el.classList.add(FLASH_CLASS)
  flashTimer = setTimeout(() => el.classList.remove(FLASH_CLASS), 1600)
}

// Only a real input gesture releases the pin — the smooth scroll in scrollTo
// emits scroll events of its own, so `scroll` can't tell the two apart.
function unpin() {
  if (pinnedIndex.value === null) return
  pinnedIndex.value = null
  updateActive()
}

// The article body renders after this component, so rebuild on subtree
// changes — debounced, since the rich editor mutates in bursts.
function scheduleRebuild() {
  clearTimeout(rebuildTimer)
  rebuildTimer = setTimeout(collect, 120)
}

onMounted(async () => {
  await nextTick()
  collect()
  const root = resolveScroller()
  if (root) {
    mutation = new MutationObserver(scheduleRebuild)
    mutation.observe(root, { childList: true, subtree: true })
    root.addEventListener('scroll', onScroll, { passive: true })
    UNPIN_EVENTS.forEach((e) => root.addEventListener(e, unpin, { passive: true }))
  }
})

function onScroll() {
  // The gesture listeners cannot see a scrollbar drag or a find-in-page jump,
  // which produce scroll events and nothing else.
  if (pinnedIndex.value !== null && performance.now() > programmaticUntil) {
    unpin()
    return
  }
  updateActive()
}

onBeforeUnmount(() => {
  observer?.disconnect()
  mutation?.disconnect()
  resize?.disconnect()
  clearTimeout(rebuildTimer)
  clearTimeout(flashTimer)
  const root = resolveScroller()
  root?.removeEventListener('scroll', onScroll)
  UNPIN_EVENTS.forEach((e) => root?.removeEventListener(e, unpin))
})
</script>

<style scoped>
/* MButton is an ant-btn: it ships padding, a 1px border and a 30px height. The
   rail is a stack of 2px dashes and the TOC is a plain menu, so that chrome has
   to come off — without it the ticks render 56x30 and the rail doubles in height. */
.kb-nav__toc-item {
  padding: 6px 12px !important;
  /* leading-snug is a layered utility, so ant-btn's unlayered line-height wins
     over it and each row grows by 8px. */
  line-height: 1.375 !important;
}

/* Hover-grow on the inactive tick: Tailwind's group-hover needs a `group`
   ancestor, but the hover target here is the tick itself. */
.kb-nav__tick:hover span {
  width: 24px;
  background: var(--detail-text-muted);
}
</style>

<!-- Global: the headings live in the rich editor's own DOM, outside this
     component's tree, so a scoped rule cannot reach them. -->
<style lang="less">
// A pseudo-element, not padding/margin: the editor sets both, and a shorthand
// here silently drops its margin-bottom, shifting everything below.
.kb-nav-flash {
  position: relative;

  &::before {
    content: '';
    position: absolute;
    z-index: -1;
    top: calc(var(--kb-flash-top, 0px) - 8px);
    right: -14px;
    bottom: -8px;
    left: -14px;
    border-left: 3px solid var(--primary);
    border-radius: 4px;
    animation: kb-nav-flash 1.6s ease-out forwards;
  }
}

@keyframes kb-nav-flash {
  0%,
  45% {
    background-color: var(--primary-faded-bg);
    border-left-color: var(--primary);
  }
  100% {
    background-color: transparent;
    border-left-color: transparent;
  }
}
</style>
