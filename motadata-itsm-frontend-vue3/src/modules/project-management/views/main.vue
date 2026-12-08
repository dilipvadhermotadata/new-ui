<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { useRoute } from 'vue-router'
const route = useRoute()
</script>
