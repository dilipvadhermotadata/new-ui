<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
/**
 * Project Module Main Container
 * Handles module initialization and routing
 */
import { computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useInitProjectModule } from '../composables/useInitProjectModule'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'ProjectModule',
})

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()

// Use helper composables
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()
const { projectPageReset } = usePageMethods()
const modulesStore = useModulesStore()

// Module initialization
const initProjectModule = useInitProjectModule()

// Computed properties
const moduleName = computed(() => 'project')
const pageTitle = computed(() => t('Project'))

// Route guards
onBeforeRouteLeave((to, from, next) => {
  // Module level cleanup logic
  setTimeout(() => {
    projectPageReset?.()
  }, 400)
  next()
})

// Lifecycle hooks
onMounted(async () => {
  modulesStore.setCurrentModule('project')
  // Check license and permissions
  if ((availableModules.value || []).indexOf(Constants.PROJECT) === -1) {
    // TODO: Create upgrade-plan route or redirect appropriately
    return router.replace({ name: 'upgrade-plan' })
  }
  if ((myAllowedModules.value || []).indexOf(Constants.PROJECT) === -1) {
    return router.replace({ name: '404' })
  }

  // Initialize project module
  await initProjectModule()
})

onBeforeUnmount(() => {
  // Cleanup when component is destroyed
  projectPageReset?.()
})
</script>
