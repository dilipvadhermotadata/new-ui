<script setup>
import { ref, computed, watch, onMounted, defineAsyncComponent } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { PortalTarget } from 'portal-vue'
import { useAuthStore } from '@state/auth/authStore'
import { generateFingerprint } from '@utils/fingerprint'
import emitter from '@utils/emitter'
import { useOrganizationComputed, useOrganizationMethods } from '@/state/organization/helpers'
import { useBrandingStore } from '@state/branding/brandingStore'
import { useLicenseStore } from '@state/license/licenseStore'
import Moment from 'moment'
import i18n, { setLanguageAttribute, updateApplicationLocale, loadModuleTranslations } from '@i18n'
import { getUserConsentApi } from '@modules/organization/privacy-setting-api'
import { shouldShowUserConsent } from '@modules/auth/user-consent-guard'
import { LANGUAGE_MAP } from '@utils/language-map'
import { applyFontFamily } from '@utils/font-family-map'
import { getTenantPreferenceApi } from '@state/preference/api'

import { useMspConfigStore } from '@/state/msp-config'
import { useSsoConfigStore } from '@state/sso-config/ssoConfigStore'
import { usePreferenceStore } from '@/state/preference'
import { useUserSecurityConfigMethods } from '@/state/user-security-config/helpers'
import { useAiTextIntelligenceMethods } from '@/state/ai-text-intelligence'
import { useLicenseComputed } from '@state/license/helpers'
import { useAiGovernanceComputed } from '@/state/ai-governance/helpers'
import { ConfigProvider } from 'ant-design-vue'
import constants from './constants'

// AI Chatbot — deferred so its ~231 KB (chat UI + SSE + tool renderers) stays out
// of the boot chunk. The v-if below already gates rendering to logged-in,
// AI-Studio-licensed, AI-enabled tenants, so it loads only when actually shown.
// Imported from the .vue directly (not the barrel) to avoid pulling its re-exports.
const AiChatbot = defineAsyncComponent(() => import('@/components/ai-chatbot/AiChatbot.vue'))

// Components (simplified for now)
// const TransitionedRouter = defineAsyncComponent(() =>
//   import("@components/transitioned-router.vue")
// );

// State
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { organization, organizationIsRtl } = useOrganizationComputed()
const { fetchOrganization: fetchOrganizationMethod } = useOrganizationMethods()
const brandingStore = useBrandingStore()
const licenseStore = useLicenseStore()
const preferenceStore = usePreferenceStore()
const { fetchUserSecurityConfigs } = useUserSecurityConfigMethods()
const { fetchAllAiConfigs } = useAiTextIntelligenceMethods()
const { availableModules } = useLicenseComputed()
const { isAiEnabled } = useAiGovernanceComputed()
import { useRagCrawling } from '@/modules/ai-management/views/knowledge/components/website-crawling/useRagCrawling'

const layout = ref(null)
const loading = ref(true)
const userConsent = ref({})
const notificationTitleCount = ref(0)

// Computed
const loggedIn = computed(() => authStore.loggedIn)
const isPortalLogin = computed(() => authStore.isPortalLogin)
const user = computed(() => authStore.user)
const branding = computed(() => brandingStore.branding)
const isRtl = computed(() => authStore.isRtl)

// Theme exactly like Vue 2: watch preference store theme directly
const theme = computed(() => preferenceStore.theme)

// Check if AI Studio license is available
const hasAiStudioLicense = computed(() => {
  return availableModules.value?.includes(constants.AI_STUDIO) || false
})

// Ant Design v4 theme configuration
const antdTheme = computed(() => ({
  token: {
    colorText: 'var(--page-text-color)',
    colorTextSecondary: 'var(--neutral-regular)',
    colorTextDisabled: 'var(--neutral-light)',
    colorTextPlaceholder: 'var(--neutral-light)',
    colorTextHeading: 'var(--page-text-color)',
    colorTextDescription: 'var(--neutral-regular)',
    colorTextLabel: 'var(--page-text-color)',
    colorTextBase: 'var(--page-text-color)',
  },
}))

// Layout components
const LoginLayout = defineAsyncComponent(() => import('@views/layouts/login-layout.vue'))
const Layout = defineAsyncComponent(() => import('@views/layouts/main.vue'))
const SupportPortalLayout = defineAsyncComponent(
  () => import('@views/layouts/support-portal-layout.vue')
)

// Current layout based on route meta
const currentLayout = computed(() => {
  const layoutName = route.meta?.layout || 'Layout'

  switch (layoutName) {
    case 'LoginLayout':
      return LoginLayout
    case 'SupportPortalLayout':
      return SupportPortalLayout
    case 'Layout':
    default:
      return Layout
  }
})

defineOptions({
  name: 'Flotmate',
})

// Function to update document title (similar to Vue 2 titleTemplate)
const updateDocumentTitle = () => {
  const routeTitle = route.meta?.title
  const brandingValue = branding.value || {}
  const isPortalLoginValue = isPortalLogin.value

  // Get the base title from branding (similar to Vue 2)
  const templateTitle = isPortalLoginValue
    ? brandingValue.name
    : brandingValue.technicianPortalTitle

  const supportPortalTitle = `${templateTitle || 'ServiceOps'} - ${
    brandingValue.customerPortalTitle || 'Support Portal'
  }`

  // Build the full title
  let fullTitle
  if (routeTitle) {
    // If route has a title, use it as the primary title
    const title = typeof routeTitle === 'function' ? routeTitle() : routeTitle
    fullTitle = templateTitle ? `${templateTitle} - ${title}` : title
  } else {
    // Use just the branding title
    fullTitle = isPortalLoginValue ? supportPortalTitle : templateTitle || 'ServiceOps'
  }

  // here we dont need to merge the keys, as even for arabic or any languages
  // we need to show the count first only
  document.title = notificationTitleCount.value
    ? `(${notificationTitleCount.value}) ${fullTitle}`
    : fullTitle
}

// Header sends the bell count; cleared when the panel is opened
emitter.on('notification_title_count', (count) => {
  notificationTitleCount.value = count
  updateDocumentTitle()
})

// Watch route changes to determine layout and title
watch(
  () => route,
  () => {
    if (!route.name) return

    let newLayout
    if (!loggedIn.value) {
      newLayout = 'LoginLayout'
    } else {
      newLayout = 'Layout'
    }

    // Check for custom layout in route meta
    if (route.matched.length) {
      for (let i = 0; i < route.matched.length; i++) {
        if (route.matched[i].meta.layout) {
          newLayout = route.matched[i].meta.layout
          break
        }
      }
    }
    layout.value = newLayout

    // Set document title based on route meta and branding (similar to Vue 2 titleTemplate)
    updateDocumentTitle()
  },
  { immediate: true, deep: true }
)

// Watch branding changes to update title
watch(branding, () => {
  updateDocumentTitle()
})

// Watch organization default language
watch(
  () => organization.value?.defaultLanguage,
  async (value) => {
    if (!loggedIn.value && value) {
      const lang = LANGUAGE_MAP[value]
      if (lang) {
        // Use updateApplicationLocale to load translations from API
        await updateApplicationLocale(lang)
        Moment.locale(lang)
      }
    }
  },
  { immediate: true }
)

// flush: 'sync' ensures body[data-theme] flips in the same tick as the theme change,
// before ConfigProvider re-renders with new tokens. Without sync, CSS variables and
// Ant Design hash-class swap can fall on different frames and cause layout flicker.
watch(
  theme,
  (newValue) => {
    if (newValue === 'dark_theme') {
      document.body.setAttribute('data-theme', 'dark-theme')
    } else {
      document.body.removeAttribute('data-theme')
    }
  },
  { immediate: true, flush: 'sync' }
)

// RTL watcher - add/remove rtl class to body for Arabic language (when logged in)
watch(
  isRtl,
  (newValue) => {
    if (loggedIn.value) {
      if (newValue) {
        document.body.classList.add('rtl')
      } else {
        document.body.classList.remove('rtl')
      }
    }
  },
  { immediate: true }
)

// RTL watcher for organization language (when not logged in)
watch(
  organizationIsRtl,
  (newValue) => {
    if (!loggedIn.value) {
      if (newValue) {
        document.body.classList.add('rtl')
      } else {
        document.body.classList.remove('rtl')
      }
    }
  },
  { immediate: true }
)

// Watch user for consent handling
watch(
  user,
  (newValue) => {
    // Skip consent check if already on consent page
    if (router.currentRoute.value.name === 'auth.user-consent') {
      return
    }

    // Shares the decision with the login handlers' isUserConsentRequired guard
    // so watcher-timing and handler paths stay in lockstep.
    if (newValue && shouldShowUserConsent(newValue, userConsent.value)) {
      return router.push({ name: 'auth.user-consent' })
    }
  },
  { immediate: true }
)

// User consent API
const getUserConsent = async () => {
  try {
    const consent = await getUserConsentApi()
    return consent
  } catch (error) {
    return { enabled: false }
  }
}

// RAG Crawling listener
const { startListening: startRagListening } = useRagCrawling()

// Personal font wins. The tenant default rides on neither /organization nor
// /myuser, so it needs its own GET — only when the user has no override.
// getTenantPreferenceApi falls back to /public/tenantpreference when logged
// out, so the login page gets the org font too.
// Logged in, /me already carries the effective font, so in practice this GET
// only runs on the login page.
const applyEffectiveFontFamily = () => {
  const personal = user.value?.userFontFamily
  applyFontFamily(personal)
  if (personal) {
    return
  }
  getTenantPreferenceApi()
    .then((prefs) => applyFontFamily(prefs.defaultFontFamily?.value))
    .catch(() => {})
}

// Not immediate: on a cold visit the public token doesn't exist yet, and a 401
// on /public/tenantpreference makes client.js wipe auth.blob and reload.
// init() applies the font once the token is in place; this covers later changes
// (login, refreshUser after a profile save).
watch(() => user.value?.userFontFamily, applyEffectiveFontFamily)

watch(
  () => loggedIn.value,
  async (newValue) => {
    if (newValue) {
      fetchAITextIntelligenceAppConfig()
      startRagListening()

      // Run post-login initialization that init() skips when user wasn't logged in
      await authStore.validate()
      // Branding is otherwise only fetched once in init(), so a second login in the same tab
      // would keep showing the previous tenant's logo/portal titles until a hard reload.
      await fetchBranding()
      await fetchLicense()
      await fetchOrganization()
      try {
        await fetchUserSecurityConfigs()
        await authStore.getUser()
      } catch {
        // avoid blocking on user security config failure
      }
      try {
        const mspConfigStore = useMspConfigStore()
        await mspConfigStore.init()
      } catch {
        // avoid blocking on MSP failure
      }
    }
  }
)

// Initialize app
const init = async () => {
  try {
    // Initialize auth store first (like Vue 2)
    authStore.init()

    const fingerprint = await generateFingerprint()

    // Handle fingerprint authentication for portal login
    if (!loggedIn.value) {
      try {
        await authStore.fingerprint(fingerprint)
      } catch (error) {
        // Don't continue if fingerprint auth fails for portal login
        loading.value = false
        return
      }
    }

    // Token (user or public) exists from here on, so the tenant GET is safe.
    applyEffectiveFontFamily()

    // Load initial translations
    if (!loggedIn.value) {
      // For login page, load auth module
      await loadModuleTranslations('auth-module', 'en')
    } else {
      // For logged in users, load based on current module
      await updateApplicationLocale('en')
    }

    // Fetch organization first (now with proper authentication)
    await fetchOrganization()

    // Set user language if logged in - follow Vue 2 pattern exactly
    if (user.value && user.value.userLanguage) {
      const lang = LANGUAGE_MAP[user.value.userLanguage]
      if (lang) {
        // Use updateApplicationLocale to load translations from API
        await updateApplicationLocale(lang)
        Moment.locale(lang)
      }
    } else if (!loggedIn.value) {
      // For non-logged in users, ensure English is set with auth module
      setLanguageAttribute('en')
      Moment.locale('en')
    }

    // Handle white-listed paths
    const whiteListPaths = ['register', 'activate', '404']
    const currentPath = window.location.pathname.replace('/', '')

    if (currentPath === 'register' && whiteListPaths.indexOf(currentPath) === -1) {
      window.location = '/register'
      return
    }

    if (whiteListPaths.indexOf(currentPath) >= 0) {
      loading.value = false
      return
    }

    // Fetch remaining data
    const promiseList = [fetchBranding(), fetchLicense(), getUserConsent()]

    const [_b, _l, consent, _ai] = await Promise.all(promiseList)
    userConsent.value = consent

    // Refresh user if logged in
    if (loggedIn.value) {
      await authStore.validate()
      await fetchAITextIntelligenceAppConfig()

      // Initialize user security config (required for session timeout, etc.)
      try {
        await fetchUserSecurityConfigs()
        await authStore.getUser()
      } catch (e) {
        // avoid blocking app init on user security config failure
      }

      // Initialize MSP and SSO configs in parallel (independent, both app-wide)
      const mspConfigStore = useMspConfigStore()
      const ssoConfigStore = useSsoConfigStore()
      await Promise.all([
        mspConfigStore.init().catch(() => {}),
        ssoConfigStore.fetch().catch(() => {}),
      ])
    }

    loading.value = false
  } catch (error) {
    // Handle specific errors
    if (error.response) {
      if (
        error.response.status !== 403 &&
        error.response.data &&
        error.response.data.code !== 'FAuthx13.template'
      ) {
        if (error.response.data && error.response.data.code === 'FAuthx16.template') {
          router.replace({ name: 'auth.login' })
        } else {
          router.replace({ name: '404' })
        }
      }
    }

    loading.value = false
  }
}

// Organization fetching
const fetchOrganization = async () => {
  try {
    await fetchOrganizationMethod()
  } catch (error) {
    // Handle organization fetch error silently
  }
}

// Branding fetching
const fetchBranding = async () => {
  try {
    await brandingStore.fetch({ force: true })
  } catch (error) {
    // Handle branding fetch error silently
  }
}

// License fetching
const fetchLicense = async () => {
  try {
    await licenseStore.fetch()
  } catch (error) {
    // Handle license fetch error silently
  }
}

const fetchAITextIntelligenceAppConfig = async () => {
  try {
    await fetchAllAiConfigs()
  } catch (error) {
    // Handle error silently
  }
}

// AI Chatbot auth headers
const getAiChatHeaders = () => {
  const token = authStore.accessToken
  if (token) {
    return {
      Authorization: `Bearer ${token}`,
    }
  }
  return {}
}

onMounted(async () => {
  // Initialize auth FIRST so headers are set before any API calls
  // try { authStore.init(); } catch (e) {}

  // Initialize preference store for theme listeners (no fetching here)
  // try { await preferenceStore.init(); } catch (e) {}

  // Force-apply theme once like Vue 2 (after preferences are initialized)
  try {
    const themeValue = theme.value
    if (themeValue === 'dark_theme') {
      document.body.setAttribute('data-theme', 'dark-theme')
    } else {
      document.body.removeAttribute('data-theme')
    }
  } catch {
    // ignore
  }
  init()
})
</script>

<template>
  <ConfigProvider :theme="antdTheme">
    <div v-if="!loading" style="display: flex; flex-direction: column; min-height: 100vh">
      <!-- Dynamic Layout Content -->
      <div class="flex-1">
        <component :is="currentLayout">
          <RouterView />
        </component>
      </div>

      <!-- Portal targets for modals and chat -->
      <portal-target name="image-preview"></portal-target>
      <portal-target name="chat-container"></portal-target>

      <!-- AI Chatbot - Now triggered from header button -->
      <AiChatbot
        v-if="loggedIn && hasAiStudioLicense && isAiEnabled"
        :get-headers="getAiChatHeaders"
        :show-floating-button="false"
      />
    </div>
  </ConfigProvider>
</template>

<!-- Global LESS styles are now imported in main.js -->
