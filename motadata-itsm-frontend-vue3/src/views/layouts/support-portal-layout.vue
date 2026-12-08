<template>
  <FlotoThemeComponent portal="support-portal">
    <ChatProvider
      @chat-config="
        (config) => {
          isChatEnabled = config.enabled
        }
      "
    >
      <MLayout class="mainLayout">
        <FlotoAnchorLink
          id="skip-to-content"
          aria-label="Skip to main content"
          class="skip-to-content-link"
          @click="handleClickSkipToContent"
        >
          Skip to main content
        </FlotoAnchorLink>
        <Header portal-mode :pinned="pinned" @change="handleChangePinnedMenu" />
        <MLayout class="relative contentContainer">
          <NavBar
            v-if="loggedIn"
            :key="route.fullPath"
            portal-mode
            :pinned="pinned"
            @change="handleChangePinnedMenu"
          />
          <FlotoShortcutHandler v-if="!storeLoading" is-portal>
            <div class="mainLayoutWrapper" :class="{ 'ai-panel-open': isAiPanelMode }">
              <MLayout
                class="mainLayoutContent"
                :class="{ pinned: pinned, 'no-navbar': !loggedIn }"
              >
                <FlotoLicenseChecker
                  :support-portal-layout-class="!loggedIn ? 'min-h-0' : undefined"
                >
                  <SocketListener :supported-vuex-actions="moduleActions">
                    <PopupManagerProvider :key="route.fullPath">
                      <FlotoScrollView>
                        <MLayoutContent class="content-layout" :class="{ 'pb-8': isChatEnabled }">
                          <!-- Request / change details open as a panel over the list, as on
                               the technician portal; which routes qualify is in
                               panel-modules-registry. -->
                          <DetailSplitView>
                            <template #list>
                              <slot />
                            </template>
                          </DetailSplitView>
                          <SupportChannel v-if="isChatEnabled" socket-path="/chat-server" />
                        </MLayoutContent>
                      </FlotoScrollView>
                    </PopupManagerProvider>
                  </SocketListener>
                </FlotoLicenseChecker>
              </MLayout>
              <!-- AI Panel portal target (for panel mode) -->
              <div id="ai-panel-target" class="ai-panel-container"></div>
            </div>
          </FlotoShortcutHandler>
        </MLayout>
      </MLayout>
    </ChatProvider>
  </FlotoThemeComponent>
</template>

<script setup>
import ChatProvider from '@components/chat/chat-provider.vue'
import DetailSplitView from '@components/detail-split-view/index.vue'
import SupportChannel from '@components/chat/support-channel.vue'
import Header from '@components/layout/header.vue'
import NavBar from '@components/layout/navbar.vue'
import PopupManagerProvider from '@components/providers/popup-manager-provider.vue'
import SocketListener from '@components/socket-listener.vue'
import Bus from '@utils/emitter'
import { findFirstFocusableElement } from '@utils/focus'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

// Store composables
import { useAiPanelMode } from '@/components/ai-chatbot/composables/useAiPanelMode'
import { useCommonStoreApi } from '@/composables/useCommonStoreApi'
import { useInitSupportPortalModule } from '@/modules/support-portal/composables/useInitSupportPortalModule'
import Constants from '@constants'
import { useAssetTypeMethods } from '@state/asset-type/helpers'
import { useAuthComputed, useAuthMethods } from '@state/auth/helpers'
import { useBrandingComputed, useBrandingMethods } from '@state/branding/helpers'
import { useCategoryConfigMethods } from '@state/category/helpers'
import { useCiTypeMethods } from '@state/ci-type/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useSsoConfigComputed, useSsoConfigMethods } from '@state/sso-config/helpers'
import {
  useSupportPortalConfigComputed,
  useSupportPortalConfigMethods,
} from '@state/support-portal-config/helpers'
import { useTaskMethods } from '@state/task/helpers'

// Define component name
defineOptions({
  name: 'SupportPortalLayout',
})

// Router
const route = useRoute()
const router = useRouter()

// Reactive state
const storeLoading = ref(true)
const pinned = ref(false)
const isChatEnabled = ref(false)

// AI Panel mode state (global, can be used outside provider)
const aiPanelMode = useAiPanelMode()
const isAiPanelMode = computed(() => aiPanelMode.isPanelActive())

// Store composables
const { loggedIn, user } = useAuthComputed()
const { changeLoginType } = useAuthMethods()
const { companyFavicon } = useBrandingComputed()
const { fetchBranding } = useBrandingMethods()
const { allowGuestToCreateIncident, allowGuestToRequestForService } =
  useSupportPortalConfigComputed()
const { fetchConfigs } = useSupportPortalConfigMethods()
const { ssoConfig, samlRequest } = useSsoConfigComputed()
const { fetchSsoConfig } = useSsoConfigMethods()
const { fetchPreferences, fetchTenantPreferences } = usePreferenceMethods()
const { fetchCategoryConfig } = useCategoryConfigMethods()
const { fetchTaskType } = useTaskMethods()
const { initAssetTypes } = useAssetTypeMethods()
const { initCiTypes } = useCiTypeMethods()
const { hasProjectRequesterLicense, availableModules: availableModulesInLicense } =
  useLicenseComputed()
const initSupportPortalModule = useInitSupportPortalModule()
const initCommonStoreApi = useCommonStoreApi()
// Computed properties
const moduleInitMethods = computed(() => {
  return [
    'status/request',
    'urgency',
    'impact',
    'priority',
    'location',
    'source',
    'department',
    'category/request',
    'category/serviceCatalog',
    'userGroup/technician',
    'userGroup/requester',
    'form/request',
    'form/feedback',
    'timezone',
    'currency',
    'auth',
    'userSecurityConfig',
    ...(loggedIn.value
      ? [
          'status/problem',
          'status/change',
          'status/release',
          'status/asset',
          'status/cmdb',
          'status/purchase',
          'status/task',
          'status/asset_movement',
          'technician',
          'category/problem',
          'category/change',
          'category/release',
          'category/serviceCatalog',
          'category/asset',
          'form/problem',
          'form/change',
          'form/release',
          'form/asset',
          'form/purchase',
          'assetType',
          'ciType',
          'auth',
          'userGroup/user',
          ...(hasProjectRequesterLicense.value &&
          availableModulesInLicense.value.indexOf(Constants.PROJECT) >= 0
            ? ['form/project', 'form/task', 'customRules/project', 'projectRiskType', 'projectType']
            : []),
        ]
      : []),
  ]
})

const moduleActions = computed(() => {
  if (user.value && user.value.userType === 'technician') {
    return undefined
  }
  return moduleInitMethods.value
})
// Watchers
watch(loggedIn, () => {
  fillStores()
})

watch(
  companyFavicon,
  (newValue) => {
    if (newValue) {
      let link = document.querySelector("link[rel*='icon']")
      if (!link) {
        // Create the link element if it doesn't exist
        link = document.createElement('link')
        document.getElementsByTagName('head')[0].appendChild(link)
      }
      link.type = 'image/x-icon'
      link.rel = 'shortcut icon'
      link.href = newValue
    }
  },
  { immediate: true }
)

watch(route, (newValue, oldValue) => {
  if (newValue !== oldValue) {
    handleChangePinnedMenu(false)
  }
})
// Methods
const fillStores = async () => {
  if (loggedIn.value || allowGuestToCreateIncident.value || allowGuestToRequestForService.value) {
    // Note: In Vue 3 with Pinia, we don't need to dispatch to all modules
    // Instead, we can initialize specific stores as needed
    try {
      await Promise.all([
        initSupportPortalModule(),
        initCommonStoreApi(),
        fetchCategoryConfig(),
        initAssetTypes(),
        initCiTypes(),
      ])
    } catch (error) {}
    storeLoading.value = false
  } else {
    storeLoading.value = false
  }
}

// The split-view overlay is teleported to <body>, so it reads the nav-rail width
// from :root to butt its maximized edge against the rail (same as main.vue).
watch(
  pinned,
  (p) => document.documentElement.style.setProperty('--app-rail-width', p ? '170px' : '54px'),
  { immediate: true }
)

const handleChangePinnedMenu = (value) => {
  requestAnimationFrame(() => {
    pinned.value = value
  })
}

const handleClickSkipToContent = (event) => {
  const mainContent = document.getElementById('main-content')
  if (mainContent) {
    event.stopPropagation()
    event.preventDefault()
    mainContent.focus()
  } else {
    const focusableElement = findFirstFocusableElement(
      document.querySelector('.content-layout'),
      'breadcrumb'
    )

    if (focusableElement) {
      focusableElement.focus()
    }
  }
}

// Logout handler - defined at module level for cleanup
const logoutHandler = (user) => {
  if (user.loginSource === 'sso_login') {
    if (ssoConfig.value.idpLogoutUrl) {
      const connectorString = ssoConfig.value.idpLogoutUrl.indexOf('?') >= 0 ? '&' : '?'
      return (window.location.href = `${ssoConfig.value.idpLogoutUrl}${
        samlRequest.value
          ? `${connectorString}SAMLRequest=${encodeURIComponent(samlRequest.value)}`
          : ''
      }`)
    } else if (ssoConfig.value.idpLoginUrl) {
      return (window.location.href = `${ssoConfig.value.idpLoginUrl}`)
    }
  }
  if (route.path !== '/support-portal/') {
    // Note: In Vue 3, we need to use a different approach for module routes
    router.replace({
      name: 'auth.login',
      query: { redirectFrom: route.fullPath },
    })
  }
}

// Lifecycle hooks
onMounted(async () => {
  // Initialize SSO config and other configs (independent — fetch in parallel)
  await Promise.all([fetchSsoConfig(), fetchConfigs(), fetchBranding()])
  fillStores()

  // Register logout handler
  Bus.on('auth:logout', logoutHandler)

  // Set login type for support portal
  changeLoginType('support-portal')

  if (loggedIn.value) {
    await fetchPreferences()
    await fetchTenantPreferences()
    await fetchTaskType()

    // Initialize asset and CI type stores for support portal
    // Make sure license store is initialized first
    try {
      await Promise.all([initAssetTypes(), initCiTypes()])
    } catch (error) {}
  } else {
    await fetchTenantPreferences()
  }
})

// Cleanup - must be at top level, not inside onMounted
onBeforeUnmount(() => {
  Bus.off('auth:logout', logoutHandler)
})
</script>

<style lang="less" scoped>
// Define layout variables
@layout-header-height: 50px; // Match header h-16 (64px) to prevent overlap

.mainLayout {
  height: 100vh;
  position: relative;
}

.skip-to-content-link {
  position: absolute;
  left: 200px;
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: 8px;
  color: var(--default-button-text);
  background: var(--default-button-bg);
  border: 1px solid var(--default-button-border);
  border-radius: 15px;
  box-shadow: none;
  opacity: 0;
  transition: all 0.3s ease-in-out 0.2s;
  transform: translateY(-100%);
}

.skip-to-content-link:focus {
  z-index: 20;
  opacity: 1;
  transform: translateY(50%);
}

.mainLayoutContent {
  padding: 0; // Remove top padding since contentContainer is absolutely positioned
  padding-left: 54px; // Account for collapsed navbar width
  transition: padding-left 0.2s ease; // Smooth transition when navbar expands/collapses
  height: 100%; // Set explicit height for scroll container
  overflow: hidden; // Prevent body scroll, let FlotoScrollView handle it
  // background-color: var(--neutral-lightest) !important;
  &.pinned {
    padding-left: 170px; // Account for expanded navbar width
  }
  &.no-navbar {
    padding-left: 0; // No navbar when not logged in
  }
}

.contentContainer {
  min-height: calc(100vh - @layout-header-height);
  position: absolute;
  top: @layout-header-height;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1;
}

.content-layout {
  height: calc(100vh - 64px);
  // min-height: calc(100vh - 64px); // Set explicit height for proper inheritance
  // max-height: calc(100vh - 64px); // Set explicit height for proper inheritance
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

// Wrapper for flexbox layout when AI panel is open
.mainLayoutWrapper {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
  height: 100%;

  &.ai-panel-open {
    // width: calc(100vw - 450px);
    // AI panel container becomes visible and takes 30% width
    .ai-panel-container {
      width: 450px;
      flex-shrink: 0;
    }

    // Main content takes remaining space
    .mainLayoutContent {
      flex: 1;
      min-width: 0;
    }
  }
}

// AI panel container (portal target)
.ai-panel-container {
  width: 0;
  overflow: hidden;
  transition: width 0.3s ease;
  display: flex;
  flex-direction: column;
  border-left: 1px solid var(--border-color);
}
</style>
