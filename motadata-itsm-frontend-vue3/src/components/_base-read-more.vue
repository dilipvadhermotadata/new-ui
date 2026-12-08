<template>
  <div ref="container" :style="containerStyle">
    <div ref="content" :style="contentStyle">
      <slot />
    </div>
    <!-- State class carries no styling of its own; it lets callers style the
         toggle differently per state (e.g. a chevron that flips). -->
    <FlotoAnchorLink
      v-if="showToggle"
      :class="{ 'is-expanded': expanded }"
      class="!inline-flex items-center gap-1 mt-1.5 text-body font-semibold"
      @click="toggle"
    >
      {{ toggleLabel }}
      <MIcon
        v-if="withIcon"
        :name="expanded ? 'lucide-chevron-up' : 'lucide-chevron-down'"
        class="!m-0"
        size="md"
      />
    </FlotoAnchorLink>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onUpdated, onUnmounted } from 'vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  height: { type: Number, default: 8 * 20 },
  /** Pair the link toggle with a chevron that flips on expand. */
  withIcon: { type: Boolean, default: false },
  /**
   * Override the toggle wording, for surfaces that name the thing being opened
   * ("View full message") rather than the generic action. Left unset, the
   * translated read_more / read_less pair stands.
   */
  readMoreTitle: { type: String, default: undefined },
  readLessTitle: { type: String, default: undefined },
  /**
   * Clicking the toggle emits `view` instead of expanding in place — for
   * surfaces too narrow to show the value expanded (the ticket sidebar's
   * custom-field rows), which open it in a dialog of their own instead.
   */
  viewOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['update:expanded', 'view'])

const { t } = useI18n()

const expanded = ref(false)
const calculatingHeight = ref(true)
const contentHeight = ref(undefined)
const lastContent = ref(null)

const container = ref(null)
const content = ref(null)

const shouldShowLink = computed(() => {
  return contentHeight.value > props.height
})

// Content that fits needs no toggle — but content opened through expand() has
// to stay closable, so once open the toggle stands regardless of measurement.
const showToggle = computed(() => shouldShowLink.value || expanded.value)

const toggleLabel = computed(() => {
  if (expanded.value) return props.readLessTitle ?? t('read_less')
  return props.readMoreTitle ?? t('read_more')
})

const containerStyle = computed(() => {
  if (calculatingHeight.value) {
    return { position: 'absolute', visibility: 'hidden' }
  }
  return {}
})

const contentStyle = computed(() => {
  const style = {
    overflow: 'hidden',
    transition: 'max-height 0.2s ease-in',
  }
  if (calculatingHeight.value) {
    return style
  }
  if (expanded.value) {
    // ponytail: no cap when expanded — a fixed contentHeight clips content that
    // grows after measurement (late-loading images, async rich-editor nodes)
    style.maxHeight = 'none'
  } else {
    style.maxHeight = `${props.height}px`
  }
  return style
})

/**
 * Re-measures on any slot mutation via onUpdated. `lastContent` deliberately
 * tracks TEXT, not innerHTML: an attribute-only change — a highlight class
 * flipping on and off — is not a size change, and re-measuring for it pulled the
 * container out of flow (see containerStyle) mid-read, which collapsed the
 * ancestor scroller and let the browser clamp its scrollTop to 0. That stranded
 * the reader at the top of the page seconds after they had scrolled down.
 * Genuine size changes that leave the text identical are still caught by the
 * ResizeObserver below.
 */
function contentSignature() {
  return content.value?.textContent
}

function calculateContentHeight() {
  calculatingHeight.value = true
  const currentExpandStatus = expanded.value
  expanded.value = true
  contentHeight.value = undefined
  lastContent.value = contentSignature()
  nextTick(() => {
    contentHeight.value = content.value?.scrollHeight
    expanded.value = currentExpandStatus
    calculatingHeight.value = false
  })
}

function toggle() {
  if (props.viewOnly) {
    emit('view')
    return
  }
  setExpanded(!expanded.value)
}

// Only toggle()/expand() notify the parent — the measurement pass flips
// `expanded` internally to read scrollHeight, and reporting that would make a
// parent bound to this state flicker on every re-measure.
function setExpanded(value) {
  expanded.value = value
  emit('update:expanded', value)
}

function expand() {
  if (!expanded.value) setExpanded(true)
}

defineExpose({ expand })

let resizeObserver = null

onMounted(() => {
  setTimeout(() => {
    calculateContentHeight()
  }, 450)
  // ResizeObserver catches late-rendering async content (e.g. ProseMirror/Tiptap
  // rich editors) that finishes AFTER the 450ms timer already fired with height=0.
  resizeObserver = new ResizeObserver(() => {
    calculateContentHeight()
  })
  nextTick(() => {
    if (content.value) resizeObserver.observe(content.value)
  })
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})

onUpdated(() => {
  if (lastContent.value !== contentSignature()) {
    setTimeout(() => {
      calculateContentHeight()
    }, 450)
  }
})
</script>

<style lang="less">
[data-readmore] {
  transition: box-shadow 0.2s linear;
}
</style>
