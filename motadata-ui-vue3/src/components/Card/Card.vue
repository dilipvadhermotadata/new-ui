<template>
  <a-card
    :bodyStyle="bodyStyle"
    :bordered="bordered"
    :class="{ 'card-shadow': shadow }"
    :headStyle="headStyle"
    :hoverable="hoverable"
    :loading="loading"
    :type="type"
  >
    <template #actions v-if="$slots.actions">
      <slot name="actions" />
    </template>
    <template #cover v-if="$slots.cover">
      <slot name="cover" />
    </template>
    <template #extra v-if="$slots.extra">
      <slot name="extra" />
    </template>
    <template #title v-if="$slots.header">
      <slot name="header" />
    </template>
    <slot />
  </a-card>
</template>

<script setup>
import { Card as ACard } from 'ant-design-vue'

defineOptions({
  name: 'MCard',
})
const props = defineProps({
  shadow: {
    type: Boolean,
  },
  headStyle: {
    type: Object,
  },
  bodyStyle: {
    type: Object,
  },
  bordered: {
    type: Boolean,
    default: true,
  },
  hoverable: {
    type: Boolean,
  },
  loading: {
    type: Boolean,
  },
  type: {
    type: String,
  },
})
const { bodyStyle, bordered, shadow, headStyle, hoverable, loading, type } = props
</script>
