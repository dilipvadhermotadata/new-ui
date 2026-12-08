<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onMounted } from 'vue'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'IntegrationMain' })
const modulesStore = useModulesStore()

onMounted(() => {
  modulesStore.setCurrentModule('integration')
})
</script>
