import { computed } from 'vue'
import { useBrandingStore } from '@state/branding/brandingStore'
import { useAuthComputed } from '@state/auth/helpers'
import { usePreferenceStore } from '@state/preference'
import { useModulesStore } from '@state/modulesStore'

export function useBrandingComposable() {
  const brandingStore = useBrandingStore()
  const { isPortalLogin } = useAuthComputed()
  const preferenceStore = usePreferenceStore()
  const modulesStore = useModulesStore()

  const homeRoute = computed(() => {
    if (isPortalLogin.value) {
      return modulesStore.getModuleRoute('support-portal')
    }
    return modulesStore.getModuleRoute('dashboard')
  })

  const companyLogo = computed(() => {
    if (preferenceStore.theme === 'dark_theme') {
      return brandingStore.darkThemeLogo
    }
    return brandingStore.logo
  })

  const linkbackRoute = computed(() => {
    return brandingStore.linkbackUrl || undefined
  })

  // Return branding as a computed property to ensure reactivity
  const branding = computed(() => {
    return brandingStore.branding || {}
  })

  // const guestUserLandingPageRoute = computed(() => {
  //   if (loggedIn.value) {
  //     return modulesStore.getModuleRoute('support-portal')
  //   }
  //   if (guestUserLandingPage.value === 'login_page') {
  //     return modulesStore.getModuleRoute('auth', 'login')
  //   }
  //   return modulesStore.getModuleRoute('support-portal')
  // },

  return {
    homeRoute,
    companyLogo,
    linkbackRoute,
    // guestUserLandingPageRoute,
    branding,
  }
}
