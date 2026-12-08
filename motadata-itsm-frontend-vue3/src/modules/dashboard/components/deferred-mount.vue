<template>
  <div v-if="!ready" class="contents" @mouseenter="ready = true" @focusin="ready = true">
    <slot name="placeholder" />
  </div>
  <slot v-else />
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

defineOptions({ name: 'DeferredMount' })

// Rows of a long list mount a placeholder first so a scroll step stays cheap; the real
// controls fill in while the main thread is idle, or at once if the row is touched.
const ready = ref(false)
let handle

const schedule = window.requestIdleCallback
  ? (fn) => window.requestIdleCallback(fn, { timeout: 1500 })
  : (fn) => setTimeout(fn, 200)
const cancel = window.cancelIdleCallback || clearTimeout

onMounted(() => {
  handle = schedule(() => {
    ready.value = true
  })
})
onBeforeUnmount(() => cancel(handle))
</script>
