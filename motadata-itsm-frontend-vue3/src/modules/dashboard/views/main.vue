<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref, onBeforeMount, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useLicenseComputed } from '@/state/license/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import config from '@/modules/dashboard/config'
import { useModulesStore } from '@/state/modulesStore'
import { useInitDashboard } from '@/modules/dashboard/composables/useInitDashboard'

const router = useRouter()
const route = useRoute()
const modulesStore = useModulesStore()
const { availableModules } = useLicenseComputed()
const { user } = useAuthComputed()
const initDashboard = useInitDashboard()
const hasPermission = ref(false)

// Route guard logic
const checkPermissions = () => {
  if (
    route.name === 'dashboard.edit' &&
    (availableModules.value || []).indexOf('customDashboard') === -1
  ) {
    router.replace({ name: '404' })
    return false
  }
  return true
}

onMounted(() => {
  modulesStore.setCurrentModule(config.routeNamePrefix)
  initDashboard()
})
onBeforeMount(() => {
  // Check permissions
  if (!checkPermissions()) {
    return
  }

  hasPermission.value = true

  // Check if CXO user needs redirect
  if (user.value.cxoUser) {
    if ((user.value.roleNames || []).indexOf('Dashboard Viewer') === -1) {
      if ((user.value.roleNames || []).indexOf('Report Viewer') >= 0) {
        const route = router.resolve({ name: 'reports' })
        window.location.href = route.href
      }
    }
  }
})
</script>
