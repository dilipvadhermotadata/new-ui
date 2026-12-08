<template>
  <div class="p-1">
    <pre
      v-if="isObject"
      class="m-0 p-2 bg-[var(--neutral-darker)] text-[var(--neutral-lightest)] rounded-md text-[11px] leading-snug overflow-x-auto max-h-[120px] overflow-y-auto"
      >{{ formattedJson }}</pre
    >
    <div v-else class="text-xs text-[var(--neutral-dark)] whitespace-pre-wrap break-words">
      {{ result }}
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({
  name: 'GenericResultRenderer',
})

const props = defineProps({
  result: {
    type: [Object, Array, String, Number, Boolean],
    default: null,
  },
})

const isObject = computed(() => typeof props.result === 'object' && props.result !== null)

const formattedJson = computed(() => {
  try {
    return JSON.stringify(props.result, null, 2)
  } catch (e) {
    return String(props.result)
  }
})
</script>
