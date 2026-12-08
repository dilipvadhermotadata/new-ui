<template>
  <a-layout-content>
    <slot />
  </a-layout-content>
</template>

<script setup>

import { Layout as ALayoutContent } from 'ant-design-vue'

defineOptions({
  name: 'MLayoutContent',
})
</script>
