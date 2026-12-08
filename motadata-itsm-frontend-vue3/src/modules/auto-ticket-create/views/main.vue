<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'AutoTicketCreateModule' })

const modulesStore = useModulesStore()
modulesStore.setCurrentModule('auto-ticket-create')
</script>
