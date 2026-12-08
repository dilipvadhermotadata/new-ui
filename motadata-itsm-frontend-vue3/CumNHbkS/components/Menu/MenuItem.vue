<template>
  <a-menu-item v-bind="$attrs">
    <slot></slot>
  </a-menu-item>
</template>

<script setup>
import { MenuItem } from 'ant-design-vue'
const AMenuItem = MenuItem
defineOptions({
  name: 'MMenuItem',
})
</script>