<template>
  <div>Loading...</div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthComputed } from '@state/auth/helpers'
import { useBrandingComputed } from '@state/branding/helpers'
import { useModulesStore } from '@state/modulesStore'

defineOptions({
  name: 'HomePage',
})

// Composables
const router = useRouter()
const { loggedIn } = useAuthComputed()
const { guestUserLandingPage } = useBrandingComputed()
const modulesStore = useModulesStore()

// Computed properties
const guestUserLandingPageRoute = computed(() => {
  if (loggedIn.value) {
    return modulesStore.getModuleRoute('support-portal')
  }
  if (guestUserLandingPage.value === 'login_page') {
    return modulesStore.getModuleRoute('auth', 'login')
  }
  return modulesStore.getModuleRoute('support-portal')
})

// Lifecycle
onMounted(() => {
  router.replace(guestUserLandingPageRoute.value)
})
</script>
