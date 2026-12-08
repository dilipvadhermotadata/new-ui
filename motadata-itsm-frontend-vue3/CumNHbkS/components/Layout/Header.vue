<template>
  <a-layout-header>
    <slot />
  </a-layout-header>
</template>

<script setup>

import { Layout as ALayoutHeader } from 'ant-design-vue'

defineOptions({
  name: 'MLayoutHeader',
})
</script>
