<template>
  <div class="user-survey-response-module">
    <RouterView :key="route.fullPath" />
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<style scoped>
.user-survey-response-module {
  min-height: 100vh;
  width: 100%;
}
</style>
