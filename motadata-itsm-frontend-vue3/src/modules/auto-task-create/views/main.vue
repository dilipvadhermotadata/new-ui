<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'AutoTaskCreateModule' })

const route = useRoute()
const modulesStore = useModulesStore()

onMounted(() => {
  modulesStore.setCurrentModule('auto-task-create')
})
</script>
