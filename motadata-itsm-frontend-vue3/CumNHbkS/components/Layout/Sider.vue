<template>
  <a-layout-sider
    :breakpoint="breakpoint"
    :collapsedWidth="collapsedWidth"
    :collapsible="collapsible"
    :reverseArrow="reverseArrow"
    :theme="theme"
    v-bind="$attrs"
  >
    <template #trigger v-if="$slots.trigger">
      <slot name="trigger" />
    </template>
    <slot />
  </a-layout-sider>
</template>

<script setup>

import { Layout } from 'ant-design-vue'

const ALayoutSider = Layout.Sider

defineOptions({
  name: 'MLayoutSider',
})

const props = defineProps({
  breakpoint: {
    type: Object,
  },
  collapsedWidth: {
    type: Number,
  },
  collapsible: {
    type: Boolean,
  },
  reverseArrow: {
    type: Boolean,
  },
  theme: {
    type: String,
    default: 'dark',
  },
})
const { breakpoint, collapsedWidth, collapsible, reverseArrow, theme } = props
</script>
