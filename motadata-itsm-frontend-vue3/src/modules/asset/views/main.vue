<template>
  <FormRulesProvider :key="$route.params.assetType" :module-name="Constants.ASSET">
    <FlotoModule>
      <RouterView :key="route.fullPath" />
    </FlotoModule>
  </FormRulesProvider>
</template>

<script setup>
import { computed, watch, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import Constants from '@constants'
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'

import { usePageMethods } from '@state/page/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useInitAssetModule } from '../composables/useInitAssetModule'

defineOptions({
  name: 'AssetModule',
})

// Composables
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()
const pageMethods = usePageMethods()

const route = useRoute()
const router = useRouter()

const initAssetModule = useInitAssetModule()

// Route guards
onBeforeRouteLeave((_to, from, next) => {
  setTimeout(() => {
    if (pageMethods[`${from.params.assetType}PageReset`]) {
      pageMethods[`${from.params.assetType}PageReset`]()
    }
  }, 400)
  next()
})

onMounted(async () => {
  // Handle create route - skip asset type validation
  if (route.name && route.name.indexOf('create') >= 0) {
    if (availableModules.value.indexOf(Constants.ASSET) === -1) {
      router.replace({ name: 'upgrade-plan' })
      return
    }
    if (myAllowedModules.value.indexOf(Constants.ASSET) === -1) {
      router.replace({ name: '404' })
      return
    }
    return
  }

  // Get assetType from route params
  const assetType = route.params.assetType

  // If no assetType, this shouldn't happen with new route structure, but handle it
  if (!assetType) {
    router.push({ path: `/asset/${Constants.ASSET_HARDWARE}` })
    return
  }

  // Check license
  if (availableModules.value.indexOf(Constants.ASSET) === -1) {
    router.replace({ name: 'upgrade-plan' })
    return
  }

  // Check permissions
  if (myAllowedModules.value.indexOf(Constants.ASSET) === -1) {
    router.replace({ name: '404' })
    return
  }

  await initAssetModule(assetType)
})

// Watchers
watch(
  () => route.params.assetType,
  async (newValue, prevValue) => {
    // Skip if no new value (shouldn't happen with new route structure)
    if (!newValue) {
      return
    }

    // Check license
    if (availableModules.value.indexOf(Constants.ASSET) === -1) {
      router.replace({ name: 'upgrade-plan' })
      return
    }

    // Check permissions
    if (myAllowedModules.value.indexOf(Constants.ASSET) === -1) {
      router.replace({ name: '404' })
      return
    }

    // Clean up previous asset type page
    if (prevValue) {
      pageMethods[`${prevValue}PageReset`]()
    }

    // Initialize new asset type
    await initAssetModule(newValue)
  }
)

// Page title
const pageTitle = computed(() => {
  return route.params.assetType || ''
})
</script>

<style scoped>
.asset-module-container {
  width: 100%;
  height: 100%;
}
</style>
