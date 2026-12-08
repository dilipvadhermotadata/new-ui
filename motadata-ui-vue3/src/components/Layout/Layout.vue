<template>
  <a-layout>
    <slot />
  </a-layout>
</template>

<script setup>

import { Layout as ALayout } from 'ant-design-vue'

defineOptions({
  name: 'MLayout',
})
</script>
