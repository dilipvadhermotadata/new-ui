<template>
  <component
    :is="loaderType"
    :primary-color="primaryColor"
    :secondary-color="secondaryColor"
    :speed="1"
    preserveAspectRatio="xMidYMin meet"
    v-bind="$attrs"
  >
    <slot>
      <rect
        v-for="line in currentLines"
        :key="line"
        :y="line * 25"
        height="10"
        ry="5"
        width="98%"
        x="5"
      />
    </slot>
  </component>
</template>

<script setup>
import { computed } from 'vue'
import { ContentLoader, ListLoader, BulletListLoader } from 'vue-content-loader'

defineOptions({
  name: 'MPlaceholder'
})

const props = defineProps({
  type: { type: String, default: undefined },
  lines: { type: Number, default: 20 },
  secondaryColor: { type: String, default: '#dee5ed' },
  primaryColor: { type: String, default: '#eef2f6' },
})

const loaderType = computed(() => {
  if (props.type === 'list') {
    return ListLoader
  }
  if (props.type === 'bullets') {
    return BulletListLoader
  }
  return ContentLoader
})

const currentLines = computed(() => {
  return Array.from({ length: props.lines }, (v, i) => i)
})
</script>
