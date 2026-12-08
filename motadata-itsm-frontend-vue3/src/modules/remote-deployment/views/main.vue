<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useInitRemoteDeploymentModule } from '../composables/useInitRemoteDeploymentModule'

defineOptions({ name: 'RemoteDeploymentModule' })

const route = useRoute()

onMounted(async () => {
  await useInitRemoteDeploymentModule(route.params.configType)
})

// The route is /remote-deployment/:configType, so switching between Packages, Registry and
// Patch deployments reuses this component and never re-runs onMounted. init() also fetches
// the page, which reseeds searchCriterias — that is what makes a config-type switch (and a
// fresh entry into the module) start from a clean search, while list <-> detail navigation
// leaves this component mounted and therefore keeps the user's applied filter.
watch(
  () => route.params.configType,
  async (newValue, prevValue) => {
    if (!newValue || newValue === prevValue) return
    await useInitRemoteDeploymentModule(newValue)
  }
)
</script>
