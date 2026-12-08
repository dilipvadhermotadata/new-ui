<template>
  <div class="tenant-registration-module">
    <RouterView :key="$route.fullPath" />
  </div>
</template>

<script setup>
// Vue 3 Composition API with script setup
</script>

<style scoped>
.tenant-registration-module {
  min-height: 100vh;
  width: 100%;
}
</style>
