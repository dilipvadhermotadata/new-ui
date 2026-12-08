<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import Constants from '@constants'
import { useLicenseStore } from '@state/license'
import { usePreferenceStore } from '@state/preference'
import { usePageStore } from '@state/page'
import { useInitContractModule } from '../composables/useInitContractModule'

const route = useRoute()
const router = useRouter()

const licenseStore = useLicenseStore()
const preferenceStore = usePreferenceStore()
const pageStore = usePageStore()

onMounted(() => {
  if (licenseStore.availableModules.indexOf(Constants.CONTRACT) === -1) {
    router.replace({ name: 'upgrade-plan' })
    return
  }
  if (preferenceStore.myAllowedModules.indexOf(Constants.CONTRACT) === -1) {
    router.replace({ name: '404' })
    return
  }

  // Initialize contract module data
  useInitContractModule(Constants.CONTRACT)
})

onBeforeRouteLeave((to, from, next) => {
  setTimeout(() => {
    pageStore.destroy(Constants.CONTRACT)
  }, 400)
  next()
})
</script>
