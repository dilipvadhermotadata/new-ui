<template>
  <a-layout-footer>
    <slot />
  </a-layout-footer>
</template>

<script setup>

import { Layout as ALayoutFooter } from 'ant-design-vue'

defineOptions({
  name: 'MLayoutFooter',
})
</script>
