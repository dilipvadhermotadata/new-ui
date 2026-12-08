<template>
  <a-menu-item-group v-bind="$attrs">
    <slot></slot>
  </a-menu-item-group>
</template>

<script setup>
import { Menu } from 'ant-design-vue'
const AMenuItemGroup = Menu.ItemGroup
defineOptions({
  name: 'MMenuItemGroup',
})
</script>

