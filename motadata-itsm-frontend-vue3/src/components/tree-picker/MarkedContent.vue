<template>
  <div>
    <slot v-if="!highlightTerm || !content"></slot>
    <span v-else v-html="highlightedContent"></span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({
  name: 'MarkedContent',
})

const props = defineProps({
  content: { type: String, default: '' },
  highlightTerm: { type: String, default: '' },
})

const highlightedContent = computed(() => {
  if (!props.highlightTerm || !props.content) {
    return props.content
  }

  const regex = new RegExp(`(${escapeRegExp(props.highlightTerm)})`, 'gi')
  return props.content.replace(regex, '<mark class="highlight-mark">$1</mark>')
})

const escapeRegExp = (string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
</script>

<style scoped>
:deep(.highlight-mark) {
  background-color: #fef08a; /* nosemgrep: no-hardcoded-colors */
  font-weight: 600;
}
</style>
