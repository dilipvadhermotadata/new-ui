<template>
  <ScreenBlocker>
    <FlotoContentLoader :loading="preferenceLoading || determinedLoginType !== true">
      <template v-slot:waiting>
        <MRow class="flex-1 mb-2 bg-[var(--page-background-color)]">
          <MCol class="flex flex-col flex-1 items-center justify-center h-screen">
            <MIcon name="spinner-third" class="fa-spin text-primary" size="3x" />
          </MCol>
        </MRow>
      </template>
      <FlotoThemeComponent portal="technician-portal">
        <FlotoShortcutHandler v-if="!preferenceLoading && determinedLoginType === true">
          <SocketListener>
            <ChatProvider @chat-config="chatConfigEnabled = Boolean($event.enabled)">
              <ChatSocketProvider socket-path="/chat-server">
                <PopupManagerProvider>
                  <MLayout class="mainLayout">
                    <FlotoAnchorLink
                      id="skip-to-content"
                      aria-label="Skip to main content"
                      class="skip-to-content-link"
                      @click="handleClickSkipToContent"
                    >
                      Skip to main content
                    </FlotoAnchorLink>
                    <Header
                      :pinned="isAdminSection ? !effectiveCollapsed : pinned"
                      @change="handleChangePinnedMenu"
                    />
                    <MLayout class="contentContainer">
                      <NavBar
                        v-if="!isAdminSection"
                        :key="route.fullPath"
                        :pinned="pinned"
                        @change="handleChangePinnedMenu"
                      />
                      <div class="mainLayoutWrapper" :class="{ 'ai-panel-open': isAiPanelMode }">
                        <MLayout
                          class="mainLayoutContent"
                          :class="{ pinned: pinned, 'admin-section': isAdminSection }"
                        >
                          <FlotoLicenseChecker>
                            <SetupGuideProvider>
                              <FlotoScrollView>
                                <MLayoutContent
                                  class="content-layout"
                                  :class="{
                                    'pb-4': isChatEnabled,
                                    'chat-disabled': !isChatEnabled,
                                  }"
                                >
                                  <FlotoFixedView v-if="isAdminSection">
                                    <div class="admin-shell">
                                      <AdminSidebar class="admin-shell__nav" data-tour="nav" />
                                      <div class="admin-shell__content" data-tour="content">
                                        <slot />
                                      </div>
                                    </div>
                                  </FlotoFixedView>
                                  <!-- Split-view detail panel only applies to technician-portal
                                       list/detail pages, not the admin section's own shell. -->
                                  <DetailSplitView v-else>
                                    <template #list>
                                      <slot />
                                    </template>
                                  </DetailSplitView>
                                </MLayoutContent>
                                <SetupHelpBubble />
                              </FlotoScrollView>
                            </SetupGuideProvider>
                          </FlotoLicenseChecker>
                        </MLayout>
                        <!-- AI Panel portal target (for panel mode) -->
                        <div id="ai-panel-target" class="ai-panel-container"></div>
                      </div>
                      <CollaborationContainer />
                    </MLayout>
                  </MLayout>
                </PopupManagerProvider>
              </ChatSocketProvider>
            </ChatProvider>
          </SocketListener>
        </FlotoShortcutHandler>
      </FlotoThemeComponent>
    </FlotoContentLoader>
  </ScreenBlocker>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import emitter from '@utils/emitter'
// import dispatchActionForAllModules from '@utils/dispatch-action-for-all-modules'
import NavBar from '@components/layout/navbar.vue'
import Header from '@components/layout/header.vue'
import SocketListener from '@components/socket-listener.vue'
import ChatSocketProvider from '@components/chat-socket-provider.vue'
import PopupManagerProvider from '@components/providers/popup-manager-provider.vue'
import CollaborationContainer from '@components/chat/collaboration-container.vue'
import DetailSplitView from '@components/detail-split-view/index.vue'
import ChatProvider from '@components/chat/chat-provider.vue'
import SetupGuideProvider from '@components/setup-guide/setup-guide-provider.vue'
import SetupHelpBubble from '@components/setup-guide/setup-help-bubble.vue'
import ScreenBlocker from '@components/screen-blocker.vue'
import { findFirstFocusableElement } from '@utils/focus'

// Import stores/composables for Vue 3
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useAuthStore } from '@state/auth/authStore'
import { useBrandingStore } from '@state/branding/brandingStore'
import { useSsoConfigStore } from '@state/sso-config/ssoConfigStore'
import { useCommonStoreApi } from '@/composables/useCommonStoreApi'
import { useStatusStore } from '@/state/status/statusStore'
import { useAiPanelMode } from '@/components/ai-chatbot/composables/useAiPanelMode'
import { useAdminSidebar } from '@/modules/admin/use-admin-sidebar'
import AdminSidebar from '@/modules/admin/components/admin-sidebar.vue'
import { isAdminRoute } from '@/composables/useLastAppRoute'

// Define component name
defineOptions({
  name: 'Layout',
})

// Router
const route = useRoute()
const router = useRouter()

// Stores
const preferenceStore = usePreferenceStore()
const authStore = useAuthStore()
const brandingStore = useBrandingStore()
const ssoConfigStore = useSsoConfigStore()
const initCommonStoreApi = useCommonStoreApi()
const statusStore = useStatusStore()

// Reactive state
const determinedLoginType = ref(false)
const pinned = ref(false)
const chatConfigEnabled = ref(false)
const actionForAllModulesInitiated = ref(false)

// Must stay in sync with CollaborationContainer's `initiated` condition, otherwise the
// layout reserves space for a chat bar that was never rendered.
const isChatEnabled = computed(() => chatConfigEnabled.value && preferenceStore.chatEnabled)

// AI Panel mode state (global, can be used outside provider)
const aiPanelMode = useAiPanelMode()
const isAiPanelMode = computed(() => aiPanelMode.isPanelActive())

// Publish the nav-rail width on :root so the split-view detail overlay — which
// is teleported to <body>, outside .mainLayoutContent where this var also lives
// — can still butt its maximized left edge against the rail.
watch(
  pinned,
  (p) => document.documentElement.style.setProperty('--app-rail-width', p ? '170px' : '54px'),
  { immediate: true }
)

// Same reason for the bottom edge: the teleported overlay is fixed to the
// viewport, but the list it sits over stops 14px short of the bottom — that's
// .content-layout's `100vh - 64px` cap over the 50px header, the strip the
// collapsed collaboration bar occupies. Publish that reserve so the overlay
// ends where the list does instead of running under the chat bar (0 when the
// chat bar isn't rendered and the list reaches the bottom).
watch(
  isChatEnabled,
  (on) => document.documentElement.style.setProperty('--app-content-bottom', on ? '14px' : '0px'),
  { immediate: true }
)

const isAdminSection = computed(() => isAdminRoute(route))

// Shared/persisted collapse state so the header hamburger and the sidebar's own toggle
// drive the same admin nav.
const { effectiveCollapsed, toggleCollapsed } = useAdminSidebar()

// Computed properties
const preferenceLoading = computed(() => preferenceStore.loading)
const loggedIn = computed(() => authStore.loggedIn)
const user = computed(() => authStore.user)
const isPortalLogin = computed(() => authStore.isPortalLogin)
const companyFavicon = computed(() => brandingStore.companyFavicon)
const ssoConfig = computed(() => ssoConfigStore.ssoConfig)
const samlRequest = computed(() => authStore.samlRequest)

// Watchers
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
const fetchPreferences = () => {
  return preferenceStore.fetch()
}

const fetchTenantPreferences = () => {
  return preferenceStore.fetchTenantPreference()
}

const changeLoginType = (type) => {
  authStore.changeLoginType(type)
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

const handleChangePinnedMenu = (value) => {
  // In the admin section the same top-left hamburger toggles the admin sidebar's
  // shared/persisted collapse state instead of the (hidden) NavBar's pinned state.
  if (isAdminSection.value) {
    toggleCollapsed()
    return
  }
  requestAnimationFrame(() => {
    pinned.value = value
  })
}

// Setup lifecycle hooks
onMounted(() => {
  // SSO config is now fetched in App.vue in parallel with MSP config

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
    router.replace({
      name: 'auth.login',
      query: { redirectFrom: route.fullPath },
    })
  }

  emitter.on('auth:logout', logoutHandler)

  const globallyLocaleLoadedHandler = () => {
    if (determinedLoginType.value && !actionForAllModulesInitiated.value) {
      actionForAllModulesInitiated.value = true
    }
    // Remove the listener after first execution (once behavior)
    emitter.off('app:globallyLocaleLoaded', globallyLocaleLoadedHandler)
  }
  emitter.on('app:globallyLocaleLoaded', globallyLocaleLoadedHandler)

  // Cleanup function for unmount
  onUnmounted(() => {
    emitter.off('auth:logout', logoutHandler)
    emitter.off('app:globallyLocaleLoaded', globallyLocaleLoadedHandler)
  })
})
// Additional mounted logic
onMounted(async () => {
  // Wait for user to be loaded if not already available
  if (!user.value && loggedIn.value) {
    // Wait a bit for user to be loaded
    await new Promise((resolve) => setTimeout(resolve, 100))
  }

  // Check if user exists before accessing properties
  if (!user.value) {
    console.warn('⚠️ User is null, skipping user type checks')
    return
  }

  if (isPortalLogin.value) {
    if (user.value.userType !== 'technician') {
      return router.replace({
        name: 'support-portal',
      })
    }
  }
  if (user.value.userType !== 'technician') {
    return router.replace({
      name: 'support-portal',
    })
  }

  // The login screen picks the portal type before it knows who logged in (it defaults
  // to support-portal), so a technician can be fetched from /requester/me — a payload
  // with no `roles`, which blanks the cxo sidebar and fails logged-in-user form-rule
  // conditions until a reload. We only know the truth here, so correct the type and refetch.
  const fetchedFromRequesterEndpoint = isPortalLogin.value
  changeLoginType('technician-portal')
  if (fetchedFromRequesterEndpoint) {
    await authStore.refreshUser()
  }

  if (loggedIn.value) {
    try {
      await fetchPreferences()
      await fetchTenantPreferences()
      initCommonStoreApi()
      determinedLoginType.value = true

      // Automatically run the `init` action for every module, if one exists.
      if (window.globallyLocaleLoaded && !actionForAllModulesInitiated.value) {
        actionForAllModulesInitiated.value = true
      }
    } catch (error) {
      console.error('Error during initialization:', error)
    }
  }
})
</script>

<style lang="less" scoped>
// Define layout variables
@layout-header-height: 50px; // Match header h-16 (64px) to prevent overlap

.mainLayout {
  height: 100vh;
  position: relative;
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

.mainLayoutContent {
  padding: 0; // Remove top padding since contentContainer is absolutely positioned
  padding-left: 54px; // Account for collapsed navbar width
  transition: padding-left 0.2s ease; // Smooth transition when navbar expands/collapses
  height: 100%; // Set explicit height for scroll container
  overflow: hidden; // Prevent body scroll, let FlotoScrollView handle it
  flex: 1;
  min-width: 0;
  // Published for position:fixed descendants, which escape the padding above
  // and so cannot infer how much room the NavBar is taking. The detail-split
  // overlay reads this to butt its left edge against the rail.
  --app-rail-width: 54px;
  // background-color: var(--neutral-lightest) !important;
  &.pinned {
    padding-left: 170px; // Account for expanded navbar width
    --app-rail-width: 170px;
  }

  // In the admin section the NavBar is hidden and the admin sidebar is rendered in its
  // place (as an in-flow flex sibling inside the content). Drop the reserved NavBar
  // padding so the admin sidebar sits flush against the left edge.
  // No padding transition here: the NavBar is gone in one frame, so animating the
  // padding away drags the whole admin shell (sidebar included) in from the right.
  &.admin-section {
    padding-left: 0;
    transition: padding-left 0s;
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
  max-height: calc(100vh - 64px); // Set max height but allow content to expand
  min-height: calc(100vh - 64px); // Ensure minimum height
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  min-width: 0;

  // When chat is disabled there is no bottom chat bar, so reclaim that space and fall
  // back to the header offset alone (50px is intentional here, not the old 48px).
  &.chat-disabled {
    max-height: calc(100vh - @layout-header-height);
    min-height: calc(100vh - @layout-header-height);
  }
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
</style>
