<template>
  <FlotoModule>
    <RouterView v-if="routeAllowed" :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import { useAuthComputed } from '@/state/auth/helpers'
import { useBrandingComputed } from '@/state/branding/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import Constants from '@/constants'

defineOptions({
  name: 'SupportPortalModule',
})

// Composables
const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

// Store computed properties
const authComputed = useAuthComputed()
const brandingComputed = useBrandingComputed()
const licenseComputed = useLicenseComputed()
const supportPortalConfigComputed = useSupportPortalConfigComputed()
const preferenceComputed = usePreferenceComputed()

// Destructure needed properties
const { loggedIn } = authComputed
const { branding } = brandingComputed
const { availableModules, hasProjectRequesterLicense } = licenseComputed
const {
  allowRequesterToAccessKB,
  allowRequesterToAccessMyApprovals,
  allowRequesterToAccessServiceRequest,
  allowGuestToRequestForService,
  allowReqToAccessMyChanges,
} = supportPortalConfigComputed
const { myAllowedModules } = preferenceComputed
const routeAllowed = ref(true)

// Page title configuration (equivalent to Vue 2 page() method)
const page = computed(() => {
  return {
    title: `${branding?.customerPortalTitle || 'Support Portal'}`,
  }
})

// Route access control logic (equivalent to Vue 2 beforeRouteEnter)
const checkRouteAccess = (routeToCheck) => {
  const routeName = routeToCheck?.name || route.name

  // Check knowledge base access
  if (!allowRequesterToAccessKB.value && /all-articles|\.read$/.test(routeName)) {
    router.replace({ name: '404' })
    return false
  }

  // Check my approvals access
  if (!allowRequesterToAccessMyApprovals.value && /my-approvals|view-approval/.test(routeName)) {
    router.replace({ name: '404' })
    return false
  }

  // Check my changes access
  if (!allowReqToAccessMyChanges.value && /my-changes|view-change/.test(routeName)) {
    router.replace({ name: '404' })
    return false
  }

  // Check service request access for logged in users
  if (
    loggedIn.value &&
    !allowRequesterToAccessServiceRequest.value &&
    /request-service|service-list/.test(routeName)
  ) {
    router.replace({ name: '404' })
    return false
  }

  // Check service request access for guests
  if (
    !loggedIn.value &&
    !allowGuestToRequestForService.value &&
    /request-service|service-list/.test(routeName)
  ) {
    router.replace({ name: '404' })
    return false
  }

  // Check SERVICE_CATALOG license
  if (
    availableModules.value.indexOf(Constants.SERVICE_CATALOG) === -1 &&
    /service-list|request-service/.test(routeName)
  ) {
    router.replace({ name: 'upgrade-plan' })
    return false
  }

  // Check ASSET license
  if (availableModules.value.indexOf(Constants.ASSET) === -1 && /my-assets/.test(routeName)) {
    router.replace({ name: 'upgrade-plan' })
    return false
  }

  // Check ASSET access for assets route
  if (availableModules.value.indexOf(Constants.ASSET) === -1 && /assets/.test(routeName)) {
    router.replace({ name: '404' })
    return false
  }

  // Check CMDB license
  if (availableModules.value.indexOf(Constants.CMDB) === -1 && /my-ci/.test(routeName)) {
    router.replace({ name: 'upgrade-plan' })
    return false
  }

  // Check PROJECT license and requester license
  if (
    (availableModules.value.indexOf(Constants.PROJECT) === -1 ||
      !hasProjectRequesterLicense.value) &&
    /project/.test(routeName)
  ) {
    router.replace({ name: '404' })
    return false
  }

  return true
}

// Watch for route changes to perform access checks
watch(
  () => route.name,
  (newRouteName) => {
    if (newRouteName) {
      routeAllowed.value = checkRouteAccess(route)
    }
  },
  { immediate: true }
)

// Lifecycle hooks
onMounted(() => {
  // Set current module when support-portal module is accessed
  modulesStore.setCurrentModule('support-portal')
})

// Route leave cleanup (equivalent to Vue 2 beforeRouteLeave)
onBeforeRouteLeave((to, from, next) => {
  // add any module level clean up logic here
  next()
})
</script>
