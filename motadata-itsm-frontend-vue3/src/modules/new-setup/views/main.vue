<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onMounted } from 'vue'
import { useModulesStore } from '@/state/modulesStore'
import SetupGuideProvider from '@/components/setup-guide/setup-guide-provider.vue'

defineOptions({
  name: 'NewSetupModule',
  page() {
    return {
      title: 'Setup',
    }
  },
})

const modulesStore = useModulesStore()

onMounted(() => {
  modulesStore.setCurrentModule('product-setup')
})
</script>
