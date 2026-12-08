<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { useLicenseComputed } from '@/state/license'
import { usePreferenceComputed } from '@/state/preference'
import Constants from '@constants'
import { onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

defineOptions({
  name: 'AiManagementModule',
})

// Composables
const router = useRouter()
const route = useRoute()
const { myAllowedModules } = usePreferenceComputed()
const { aiEnabled, availableModules } = useLicenseComputed()

// Computed properties

const checkRouteAccess = (routeToCheck) => {
  const routeName = routeToCheck?.name || route.name

  // Check 1: AI Text Intelligence routes
  if (routeName.includes('ai-text-intelligence')) {
    if (myAllowedModules.value.indexOf('admin.ai.text_intelligence') === -1) {
      router.replace({ name: '404' })
      return
    }

    if (availableModules.value.indexOf(Constants.AI_TEXT_INTELLIGENCE) === -1) {
      router.replace({ name: '404' })
      return
    }
  }
  // Check 2: Governance route (allows either AI_STUDIO or AI_TEXT_INTELLIGENCE license)
  else if (routeName.includes('governance')) {
    if (myAllowedModules.value.indexOf('admin.ai.governance') === -1) {
      router.replace({ name: '404' })
      return
    }

    // Check if user has at least one of the required licenses
    const hasAiStudio = availableModules.value.indexOf(Constants.AI_STUDIO) >= 0
    const hasAiTextIntelligence =
      availableModules.value.indexOf(Constants.AI_TEXT_INTELLIGENCE) >= 0

    if (!hasAiStudio && !hasAiTextIntelligence) {
      router.replace({ name: '404' })
      return
    }
  }
  // Check 3: AI Studio routes (ai-studio, knowledge)
  else if (routeName.includes('ai-studio') || routeName.includes('knowledge')) {
    const requiredPermission = routeName.includes('ai-studio')
      ? 'admin.ai.studio'
      : 'admin.ai.knowledge'
    if (myAllowedModules.value.indexOf(requiredPermission) === -1) {
      router.replace({ name: '404' })
      return
    }

    // Check AI_STUDIO license for these routes
    if (availableModules.value.indexOf(Constants.AI_STUDIO) === -1) {
      router.replace({ name: '404' })
      return
    }
  }
  // Check 3: Legacy AI routes (ai-models, ai-similarity, smart-suggestions)
  else {
    // General admin.ai permission check
    if (myAllowedModules.value.indexOf('admin.ai') === -1) {
      router.replace({ name: '404' })
      return
    }

    // AI enabled flag check (for legacy routes)
    if (!aiEnabled.value) {
      router.replace({ name: '404' })
      return
    }
  }
}

watch(
  () => route.name,
  (newRouteName) => {
    if (newRouteName) {
      checkRouteAccess(route)
    }
  },
  { immediate: true }
)
</script>
