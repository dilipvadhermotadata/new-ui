<template>
  <a-sub-menu v-bind="$attrs" :key="menuKey">
    <template v-if="$slots.title" v-slot:title>
      <slot name="title"></slot>
    </template>
    <slot></slot>
  </a-sub-menu>
</template>

<script setup>
import { Menu } from 'ant-design-vue'
const ASubMenu = Menu.SubMenu
defineOptions({
  name: 'MSubMenu',
})

defineProps({
  menuKey: { type: [String, Number], default: undefined },
})
</script>