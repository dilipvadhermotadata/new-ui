<template>
  <a-menu-divider v-bind="$attrs" />
</template>

<script setup>
import { Menu } from 'ant-design-vue'

defineOptions({
  name: 'MMenuDivider',
})

const AMenuDivider = Menu.Divider
</script>
