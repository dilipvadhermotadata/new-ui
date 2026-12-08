<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { useRoute } from 'vue-router'
defineOptions({ name: 'PrintTemplateModule' })
const route = useRoute()
</script>
