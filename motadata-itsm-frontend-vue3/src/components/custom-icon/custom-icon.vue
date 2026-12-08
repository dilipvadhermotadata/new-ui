<template>
  <img
    v-if="/\d+$/.test(name)"
    :src="name"
    :style="{ 'max-height': size === 'lg' ? '24px' : '20px' }"
    v-bind="$attrs"
  />
  <div
    v-else
    class="custom-icon-container flex"
    :class="{
      ['w-6']: size === 'lg',
      ['w-5']: size === 'md',
      ['w-4']: size === 'sm',
      ['w-3']: size === 'xs',
    }"
    :style="{
      minWidth: `${iconWidths[size]}`,
    }"
    v-bind="$attrs"
  >
    <component :is="resolvedIcon" v-if="resolvedIcon" class="w-full" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getAsyncIcon } from '@modules/asset/icons-lazy'

defineOptions({
  name: 'CustomIcon',
})

// Props
const props = defineProps({
  name: { type: String, required: true },
  size: {
    type: String,
    default: 'lg',
  },
})

// TFS-42935 L5: each icon is its own on-demand chunk instead of bundling all ~157 asset SVGs
// (~269KB) via `import * as Icons`.
const resolvedIcon = computed(() => getAsyncIcon(props.name))

// Reactive data
const iconWidths = {
  lg: '24px',
  md: '20px',
  sm: '16px',
  xs: '12px',
}
</script>
