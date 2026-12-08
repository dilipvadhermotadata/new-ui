<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { useModulesStore } from '@/state/modulesStore'
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
const route = useRoute()
const modulesStore = useModulesStore()

onMounted(() => {
  modulesStore.setCurrentModule('it-infrastructure')
})
</script>
