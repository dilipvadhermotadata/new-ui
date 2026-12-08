<template>
  <AuthPageShell v-if="!loading">
    <div class="auth-two-factor">
      <!-- Header -->
      <div class="auth-header">
        <h1
          v-if="branding.loginScreenPreference === 'separate_login_screen'"
          class="auth-title portal-type"
        >
          {{
            isCurrentLoginForPortal ? branding.customerPortalTitle : branding.technicianPortalTitle
          }}
        </h1>
        <h1 v-else class="auth-title portal-type">
          {{ branding.name }}
        </h1>
      </div>

      <!-- Two Factor Form -->
      <TwoFactorVerification
        :mfa-context="mfaContext"
        :mfa-method="mfaMethod"
        :in-progress="inProgress"
        :has-sso-configured="hasSSOConfigured"
        @submit="handleSubmit"
        @restart-two-factor-verification="handleRestart"
      />
    </div>
  </AuthPageShell>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useBrandingStore } from '@state/branding/brandingStore'
import { useBrandingMethods } from '@state/branding/helpers'
import { useAuthStore } from '@state/auth/authStore'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'
import TwoFactorVerification from '../../components/TwoFactorVerification.vue'

// Stores
const brandingStore = useBrandingStore()
const { fetchBranding } = useBrandingMethods()
const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()

// State
const mfaContext = ref({})
const mfaMethod = ref('email')
const inProgress = ref(false)
const hasSSOConfigured = ref(false)
const loading = ref(true)
const isCurrentLoginForPortal = ref(route.query.portal)

// Read from the store, not useBrandingComputed(): the helper returns a one-time
// snapshot, but this page replaces store.branding via the force-fetch on mount.
const branding = computed(() => {
  return (
    brandingStore.branding || {
      name: 'ITSM Portal',
    }
  )
})

// Methods
const handleSubmit = async (tfaData) => {
  inProgress.value = true

  try {
    // The TwoFactorVerification component handles the actual verification
    // This is just a placeholder for any additional handling if needed
  } catch (error) {
  } finally {
    inProgress.value = false
  }
}

const handleRestart = () => {
  authStore.setTwoFactorAuthToken(null)
  router.push({ name: 'auth.login' })
}

// Lifecycle
onMounted(async () => {
  try {
    // Fetch branding data
    await fetchBranding({ force: true })
  } catch (error) {
  } finally {
    loading.value = false
  }
})

defineOptions({
  name: 'TwoFactorAuthLogin',
})
</script>
