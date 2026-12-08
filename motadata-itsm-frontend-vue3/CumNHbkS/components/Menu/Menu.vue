<template>
  <a-menu v-bind="$attrs">
    <slot></slot>
  </a-menu>
</template>

<script setup>
import { Menu } from 'ant-design-vue'
const AMenu = Menu
defineOptions({
  name: 'MMenu',
})
</script>
