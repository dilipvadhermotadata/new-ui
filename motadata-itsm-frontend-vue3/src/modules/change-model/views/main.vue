<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'ChangeModelModule' })

const modulesStore = useModulesStore()
modulesStore.setCurrentModule('change-model')
</script>
