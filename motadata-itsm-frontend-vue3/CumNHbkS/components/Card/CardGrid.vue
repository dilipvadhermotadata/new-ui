<template>
  <a-card-grid>
    <slot />
  </a-card-grid>
</template>

<script setup>
import { Grid as ACardGrid } from 'ant-design-vue'

defineOptions({
  name: 'MCardGrid',
  __ANT_CARD_GRID: true,
})
</script>
