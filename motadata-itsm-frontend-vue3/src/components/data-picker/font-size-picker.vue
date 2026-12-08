<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options">
    <template #trigger="slotProps">
      <slot name="trigger" v-bind="slotProps" />
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { DEFAULT_FONT_SIZES } from '@/editor/font-size'
import { computed } from 'vue'

defineOptions({ name: 'FontSizePicker' })

const options = computed(() => [
  { text: 'Default', key: 'Default' },
  ...DEFAULT_FONT_SIZES.map((s) => ({ text: s, key: s })),
])
</script>
