<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import Constants from '@constants'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useI18n } from '@/composables/useI18n'
import { useInitComputerModule } from '../composables/useInitComputerModule'

defineOptions({ name: 'ComputerModule' })

const route = useRoute()
const router = useRouter()
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()
const initComputerModule = useInitComputerModule()
const { t, tc } = useI18n()
const pageTitle = computed(() => tc('computer'))

onBeforeRouteLeave((to, from, next) => {
  // add any module level clean up logic here
  next()
})

onMounted(async () => {
  const modules = availableModules.value || []
  if (
    modules.indexOf(Constants.PATCH) === -1 &&
    modules.indexOf(Constants.DEPLOYMENT) === -1 &&
    modules.indexOf(Constants.VULN) === -1
  ) {
    return router.replace({ name: 'upgrade-plan' })
  }
  if (
    myAllowedModules.value.indexOf(Constants.PATCH) === -1 &&
    myAllowedModules.value.indexOf(Constants.DEPLOYMENT) === -1 &&
    myAllowedModules.value.indexOf(Constants.VULN) === -1
  ) {
    return router.replace({ name: '404' })
  }

  // Initialize with the actual module name from route params
  const moduleName = route.params.configType || Constants.PATCH_COMPUTERS
  await initComputerModule(moduleName)
})

// The route is /computer/:configType, so switching between the Patch and Packages Endpoints
// lists reuses this component and never re-runs onMounted. initComputerModule also fetches
// the page, which reseeds searchCriterias — that is what makes a config-type switch (and a
// fresh entry into the module) start from a clean search, while list <-> detail navigation
// leaves this component mounted and therefore keeps the user's applied filter.
watch(
  () => route.params.configType,
  async (newValue, prevValue) => {
    if (!newValue || newValue === prevValue) return
    await initComputerModule(newValue)
  }
)
</script>
