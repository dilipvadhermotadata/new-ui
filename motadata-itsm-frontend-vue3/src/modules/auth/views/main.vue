<template>
  <FlotoModule>
    <div class="auth-container">
      <router-view />
    </div>
  </FlotoModule>
</template>

<script setup>
import { onMounted } from 'vue'
import { useModulesStore } from '@/state/modulesStore'

const modulesStore = useModulesStore()

onMounted(() => {
  // Set current module to auth when auth module is accessed
  modulesStore.setCurrentModule('auth')
})
</script>

<style scoped>
.auth-container {
  min-height: 100vh;
  width: 100%;
}
</style>
