<template>
  <AFloatButton
    v-bind="$attrs"
    :shape="$attrs.shape ?? (labelled ? 'square' : 'circle')"
    :class="['m-float-btn', { 'm-float-btn-labelled': labelled }]"
  >
    <template v-for="(_, name) in $slots" #[name]="scope">
      <slot :name="name" v-bind="scope || {}" />
    </template>
  </AFloatButton>
</template>

<script setup>
import { computed, useAttrs, useSlots } from 'vue'
import { FloatButton as AFloatButton } from 'ant-design-vue'

defineOptions({
  name: 'MFloatButton',
  inheritAttrs: false,
})

const attrs = useAttrs()
const slots = useSlots()

// Ant only fits a description under the icon in a square; ours renders it as a pill,
// and a square shape keeps Ant's circle-with-description dev warning quiet
const labelled = computed(() => Boolean(attrs.description || slots.description))
</script>
