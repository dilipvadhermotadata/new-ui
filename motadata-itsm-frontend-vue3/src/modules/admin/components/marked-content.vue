<!--
  Highlights a search query inside a label. Two paths:
  - Fast (pass `content` string): highlight via plain string splitting, no mark.js/DOM.
    Used by sidebar-nav-tree.vue and admin-module-card.vue — ~130 labels re-highlight
    per keystroke, so the string path keeps typing snappy.
  - Legacy (use the slot): mark.js DOM highlighter, kept for rich slot content (module-card.vue).
-->
<template>
  <!-- Fast path: `content` is a plain string, so highlighting is pure string math —
       split into hit/miss segments and render <mark>/text directly. No DOM walking,
       no external lib, and only the changed segments re-render. This is what every
       sidebar/card label uses. -->
  <div v-if="isFastPath" class="marked-content">
    <template v-for="(seg, i) in segments" :key="i"
      ><mark v-if="seg.hit">{{ seg.text }}</mark
      ><template v-else>{{ seg.text }}</template></template
    >
  </div>
  <!-- Legacy path: caller passes rich slot content (nested links) instead of a plain
       string, so we still highlight via DOM. Only used by module-card.vue. -->
  <div v-else ref="containerRef" class="marked-content">
    <slot />
  </div>
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import Mark from 'mark.js'

defineOptions({
  name: 'FlotoMarkedContent',
})

const props = defineProps({
  text: { type: String, default: '' },
  content: { type: String, default: null },
})

const isFastPath = computed(() => props.content !== null)

// Split `content` into contiguous [hit|miss] segments against a case-insensitive query.
// Contiguous (not per-word) matching keeps "allow r" as a single <mark>Allow R</mark>.
const segments = computed(() => {
  const content = props.content || ''
  const query = (props.text || '').trim()
  if (!query) return [{ text: content, hit: false }]
  const haystack = content.toLowerCase()
  const needle = query.toLowerCase()
  const out = []
  let from = 0
  let at = haystack.indexOf(needle)
  while (at !== -1) {
    if (at > from) out.push({ text: content.slice(from, at), hit: false })
    out.push({ text: content.slice(at, at + needle.length), hit: true })
    from = at + needle.length
    at = haystack.indexOf(needle, from)
  }
  if (from < content.length) out.push({ text: content.slice(from), hit: false })
  return out
})

// ── legacy DOM highlighter (slot mode only, lazily loaded) ──────────────────────
const containerRef = ref(null)
let markInstance = null

const markText = () => {
  if (!markInstance) return
  markInstance.unmark({
    done: () => markInstance.mark(props.text, { separateWordSearch: false }),
  })
}

watch(
  () => props.text,
  () => {
    if (!isFastPath.value) nextTick(markText)
  }
)

onMounted(() => {
  // Fast (string) path never touches mark.js — it only loads for rich slot content.
  if (isFastPath.value || !containerRef.value) return
  markInstance = new Mark(containerRef.value)
  markText()
})

onBeforeUnmount(() => {
  if (markInstance) markInstance.unmark()
})
</script>
