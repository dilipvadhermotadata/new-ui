<template>
  <MLayoutHeader
    class="bordered border-b z-20 flex items-center headerCustom px-4 fixed w-full top-0"
  >
    <div class="w-full flex-1 flex items-center">
      <div
        class="flex items-center justify-start h-full min-w-0"
        :class="{ 'flex-1': logoAlignment !== 'left' }"
      >
        <MTooltip v-if="loggedIn" placement="left">
          <template v-slot:trigger>
            <a
              href="javascript:;"
              class="px-1 text-neutral"
              :aria-label="t(pinned ? 'collapse' : 'expand')"
              @click="$emit('change', !pinned)"
            >
              <MIcon
                :name="pinned ? 'panel-left-close' : 'panel-left-open'"
                size="xl"
                :class="{
                  'text-neutral-dark': theme !== 'dark_theme',
                  'text-white': theme === 'dark_theme',
                }"
              />
            </a>
          </template>
          <span>{{ t(pinned ? 'collapse' : 'expand') }}</span>
        </MTooltip>
      </div>
      <component
        :is="linkbackRoute ? 'a' : 'FlotoLink'"
        v-bind="linkbackRoute ? { href: linkbackRoute, target: '_blank' } : { to: homeRoute }"
        class="m-hide"
        :class="{ 'order-last': logoAlignment === 'right' }"
        :aria-label="t('logo')"
      >
        <img :alt="t('logo')" :src="companyLogo" height="50" class="mx-2 h-12" />
      </component>
      <div
        class="flex items-center justify-end h-full min-w-0"
        :class="{ 'flex-1': logoAlignment !== 'right' }"
      >
        <div class="flex items-center space-x-1 h-full justify-end">
          <!-- AI Assistant Button with gradient border -->
          <div v-if="loggedIn && hasAiChatAccess" id="ai-assistant" class="box mx-3">
            <MTooltip placement="top">
              <template v-slot:trigger>
                <div class="ai-gradient-border-btn">
                  <div
                    id="ai-assistant-btn"
                    class="ai-gradient-btn-inner flex items-center gap-x-1 cursor-pointer"
                    :aria-label="t('ask-ai')"
                    @click="toggleAiChat"
                  >
                    <AiGradientIcon name="ask-ai" class="!w-4 !h-4" />
                    <span class="text-[var(--page-text-color)]">{{ t('ask-ai') }}</span>
                  </div>
                </div>
              </template>
              {{ t('ask-ai') }}
            </MTooltip>
          </div>
          <CreateDropdown v-if="loggedIn" :portal-mode="portalMode" />
          <FontSizeHandler v-if="getSingleTenantPrefrence('enableApplicatonAccessibility')" />
          <div v-if="hasCalendarAccess" id="calendar" class="box">
            <FlotoLink
              id="calendar-view-btn"
              class="text-neutral-light admin-page-link"
              :aria-label="t('calendar')"
              :to="modulesStore.getModuleRoute('calendar')"
            >
              <MTooltip placement="top">
                <template v-slot:trigger>
                  <MIcon name="calendar" size="lg" />
                </template>
                {{ t('calendar') }}
              </MTooltip>
            </FlotoLink>
          </div>
          <div v-if="canAccessChat" id="chat" class="box">
            <MBadge :count="pendingCount">
              <FlotoLink
                id="chat-btn"
                class="text-neutral-light admin-page-link"
                :aria-label="t('chat')"
                :to="modulesStore.getModuleRoute('chat-manager')"
              >
                <MTooltip placement="top">
                  <template v-slot:trigger>
                    <MIcon name="comments-alt" size="lg" />
                  </template>
                  {{ t('chat') }}
                </MTooltip>
              </FlotoLink>
            </MBadge>
          </div>
          <div v-if="canAccessMyChats" id="my-chat" class="box">
            <FlotoLink
              id="my-chat-btn"
              class="text-neutral-light admin-page-link"
              :aria-label="t('my_chat_history')"
              :to="modulesStore.getModuleRoute('support-portal', 'chat-history')"
            >
              <MTooltip placement="top">
                <template v-slot:trigger>
                  <MIcon name="comments-alt" size="lg" />
                </template>
                {{ t('my_chat_history') }}
              </MTooltip>
            </FlotoLink>
          </div>
          <div
            v-if="hasNotificationAccess"
            id="notification-support"
            class="box notification-support"
          >
            <MTooltip placement="top">
              <template v-slot:trigger>
                <NotificationSupport
                  :count="notificationCount"
                  @onUpdateCount="notificationCount = 0"
                />
              </template>
              {{ t('notification') }}
            </MTooltip>
          </div>
          <PendingSurveySupport v-if="loggedIn" />
          <div v-if="!isPortalLogin" id="downloads-support" class="box notification-support">
            <MTooltip placement="top">
              <template v-slot:trigger>
                <DownloadsDrawer />
              </template>
              {{ t('downloads') }}
            </MTooltip>
          </div>
          <div v-if="hasAdminAccess" id="admin" class="box">
            <FlotoLink
              id="admin-view-btn"
              class="text-neutral-light admin-page-link"
              :aria-label="t('admin')"
              variant="transparent"
              :to="modulesStore.getModuleRoute('admin')"
            >
              <MTooltip placement="top">
                <template v-slot:trigger>
                  <MIcon name="cog" size="lg" />
                </template>
                {{ t('admin') }}
              </MTooltip>
            </FlotoLink>
            <!-- <a href="javascript:;" class="text-neutral">
              <MIcon name="info-circle" size="lg" />
            </a>
            <MBadge :count="2">
              <a href="javascript:;" class="text-neutral">
                <MIcon name="bell" size="lg" />
              </a>
            </MBadge> -->
          </div>
          <div v-if="loggedIn && !isCxoTechnician()" id="shortcut-helper" class="box m-hide">
            <KeyboardShortcutHelper />
          </div>
          <div v-if="isPortalLogin" id="home" class="box">
            <FlotoLink
              id="home-view-btn"
              class="text-neutral-light admin-page-link"
              :aria-label="t('go_to_home')"
              :to="homeRoute"
            >
              <MTooltip placement="top">
                <template v-slot:trigger>
                  <MIcon name="house" size="lg" />
                </template>
                {{ t('home') }}
              </MTooltip>
            </FlotoLink>
          </div>
          <div v-if="isPortalLogin && branding.helpViewEnable" id="help-view" class="box">
            <!-- URL type help button -->
            <MTooltip v-if="branding.helpViewType === 'url'">
              <template v-slot:trigger>
                <a :href="branding.helpViewUrlLink" target="_blank" class="inline-block">
                  <MButton
                    id="help-view-btn"
                    variant="transparent"
                    class="text-neutral-light admin-page-link"
                    :aria-label="t('help')"
                  >
                    <img
                      v-if="branding.helpViewIconForRequesterSrc"
                      :src="branding.helpViewIconForRequesterSrc"
                      style="max-height: 60px"
                    />
                    <template v-if="!branding.helpViewIconForRequesterSrc" #icon>
                      <MIcon name="info-circle" size="lg" />
                    </template>
                  </MButton>
                </a>
              </template>
              {{ t('help') }}
            </MTooltip>
            <MTooltip v-else>
              <template v-slot:trigger>
                <FlotoDownloadLink
                  :file-name="branding.helpViewAttachment[0].realName"
                  :url="`/public/download/file/${branding.helpViewAttachment[0].refFileName}`"
                >
                  <template v-slot="{ downloading }">
                    <MButton
                      id="help-view-btn"
                      variant="transparent"
                      class="text-neutral-light"
                      :aria-label="t('help')"
                    >
                      <img
                        v-if="branding.helpViewIconForRequesterSrc"
                        :src="branding.helpViewIconForRequesterSrc"
                        style="max-height: 60px"
                      />
                      <template v-if="!branding.helpViewIconForRequesterSrc && !downloading" #icon>
                        <MIcon name="info-circle" size="lg" />
                      </template>
                    </MButton>
                  </template>
                </FlotoDownloadLink>
              </template>
              {{ t('help') }}
            </MTooltip>
          </div>
          <div
            v-if="!isPortalLogin && branding.helpViewEnableForTechnician"
            id="help-view"
            class="box"
          >
            <!-- URL type help button for technician -->
            <MTooltip v-if="branding.helpViewTypeForTechnician === 'url'">
              <template v-slot:trigger>
                <a
                  :href="branding.helpViewUrlLinkForTechnician"
                  target="_blank"
                  class="inline-block"
                >
                  <MButton
                    id="help-view-btn"
                    variant="transparent"
                    class="text-neutral-light admin-page-link"
                    :aria-label="t('help')"
                  >
                    <img
                      v-if="branding.helpViewIconForTechnicianSrc"
                      :src="branding.helpViewIconForTechnicianSrc"
                      style="max-height: 60px"
                    />
                    <template v-if="!branding.helpViewIconForTechnicianSrc" #icon>
                      <MIcon name="info-circle" size="lg" />
                    </template>
                  </MButton>
                </a>
              </template>
              {{ t('help') }}
            </MTooltip>
            <MTooltip v-else>
              <template v-slot:trigger>
                <FlotoDownloadLink
                  :file-name="branding.helpViewAttachmentForTechnician[0].realName"
                  :url="`public/download/file/${branding.helpViewAttachmentForTechnician[0].refFileName}`"
                >
                  <template v-slot="{ downloading }">
                    <MButton
                      id="help-view-btn"
                      variant="transparent"
                      class="text-neutral-light admin-page-link"
                      :aria-label="t('help')"
                    >
                      <img
                        v-if="branding.helpViewIconForTechnicianSrc"
                        :src="branding.helpViewIconForTechnicianSrc"
                        style="max-height: 60px"
                      />
                      <template v-if="!branding.helpViewIconForTechnicianSrc && !downloading" #icon>
                        <MIcon name="info-circle" size="lg" />
                      </template>
                    </MButton>
                  </template>
                </FlotoDownloadLink>
              </template>
              {{ t('help') }}
            </MTooltip>
          </div>
          <div v-if="loggedIn" id="user-dropdown" class="box">
            <UserDropdown
              :portal-mode="portalMode"
              :customer-portal-title="branding.customerPortalTitle"
              :technician-portal-title="branding.technicianPortalTitle"
            />
          </div>
          <div v-if="portalMode && !loggedIn" class="box flex">
            <FlotoLink
              as-button
              :aria-label="t('login')"
              :to="
                modulesStore.getModuleRoute('auth', 'login', {
                  params: { portalLogin: true },
                })
              "
            >
              {{ t('login') }}
            </FlotoLink>
            <FlotoLink
              v-if="allowRegistration"
              class="ml-2"
              :aria-label="t('signup')"
              block
              as-button
              variant="primary"
              :to="modulesStore.getModuleRoute('auth', 'signup')"
            >
              {{ t('signup') }}
            </FlotoLink>
          </div>
        </div>
      </div>
    </div>
  </MLayoutHeader>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, inject } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { isCxoTechnician } from '@utils/auth'
import emitter from '@utils/emitter'
import { transformNotification } from '@data/notification'
import { getDetailLinkForModule } from '@utils/get-module-detail-link'
import { getPendingCountApi } from '@components/chat/chat-api'
import { getNotificationCountApi } from '@components/notification-container/notification-support-api'
import { getDelegateApprovalApi } from '@components/layout/profile/api'
import { getGlobalUserApi } from '@modules/users/users-api.js'
import { reDownloadApi } from '@modules/downloads/downloads-api'
import Moment from 'moment'
import datetime from '@/filters/datetime'

// Import Pinia stores
import { useBrandingComputed } from '@state/branding/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useAuthComputed, useAuthMethods } from '@state/auth/helpers'
import { useLicenseComputed, useLicenseMethods } from '@state/license/helpers'
import { useSupportPortalConfigComputed } from '@state/support-portal-config/helpers'
import { useSsoConfigComputed } from '@state/sso-config/helpers'
import { useUserSecurityConfigComputed } from '@state/user-security-config/helpers'
import { useTechnicianComputed } from '@state/technician/helpers'
import { useModulesStore } from '@state/modulesStore'

// Import child components
import UserDropdown from './user-dropdown.vue'
import CreateDropdown from './create-dropdown.vue'
import KeyboardShortcutHelper from './keyboard-shortcut-helper.vue'
import NotificationSupport from '../notification-container/notification-support.vue'
import PendingSurveySupport from '@components/pending-survey/pending-survey-support.vue'
import FontSizeHandler from './font-size-handler.vue'
import DownloadsDrawer from '@components/downloads/downloads-drawer.vue'
import { useNotifications } from '@composables/useNotifications'
import { showFileGenerationNotification } from '@utils/notification-helpers'
import constants from '@/constants'

// AI Chatbot - Global state (works outside AiChatProvider)
import { useAiPanelMode } from '@/components/ai-chatbot/composables/useAiPanelMode'
import AiGradientIcon from '../ai/ai-gradient-icon.vue'
import { useAiGovernanceComputed, useAiGovernanceMethods } from '@/state/ai-governance/helpers'
defineOptions({
  name: 'Header',
})

const { infoNotification, successNotification, errorNotification } = useNotifications()
// Props
const props = defineProps({
  portalMode: { type: Boolean, default: false },
  pinned: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['change', 'menu-pin-change'])

// Router and i18n
const router = useRouter()
const { t, tc } = useI18n()

// Stores
const brandingComputed = useBrandingComputed()
const { theme, myAllowedModules, getSingleTenantPrefrence, chatEnabled } = usePreferenceComputed()
const authComputed = useAuthComputed()
const authMethods = useAuthMethods()
const licenseComputed = useLicenseComputed()
const licenseMethods = useLicenseMethods()
const { allowRegistration } = useSupportPortalConfigComputed()
const ssoConfigComputed = useSsoConfigComputed()
const userSecurityConfig = useUserSecurityConfigComputed()
const technicianComputed = useTechnicianComputed()
const modulesStore = useModulesStore()
const { canShowAskAi } = useAiGovernanceComputed()
const { fetchAiGovernanceConfig } = useAiGovernanceMethods()

// Inject chat config context
const chatConfigContext = inject('chatConfig', {
  config: {},
})

// Reactive data
const pendingCount = ref(0)
const notificationCount = ref(0)
const notification = ref({})
const fullUser = ref({})
const pendingNotifications = ref({})

// Computed properties from stores
const { loggedIn, user, isPortalLogin } = authComputed
const { license, availableModules } = licenseComputed
const themeRef = computed(() => theme?.value)
// const myAllowedModulesRef = computed(() => myAllowedModules?.value || []);

// Branding computed properties
const companyLogo = computed(() => {
  if (themeRef.value === 'dark_theme') {
    return brandingComputed.darkThemeLogo?.value || '/images/motadata_full.png'
  }
  return brandingComputed.motadataCompanyLogo?.value || '/images/motadata_full.png'
})

const homeRoute = computed(() => {
  if (isPortalLogin.value) {
    return modulesStore.getModuleRoute('support-portal')
  }
  return modulesStore.getModuleRoute('dashboard')
})

const linkbackRoute = computed(() => {
  return brandingComputed.linkbackUrl?.value || undefined
})

const branding = computed(() => brandingComputed.branding)

const logoAlignment = computed(() => {
  const alignment = props.portalMode
    ? brandingComputed.supportPortalLogoAlignment?.value
    : brandingComputed.technicianPortalLogoAlignment?.value
  return ['center', 'right'].includes(alignment) ? alignment : 'left'
})

// AI Chat toggle (using global state)
const aiPanelMode = useAiPanelMode()
const toggleAiChat = () => {
  aiPanelMode.toggleOpen()
}

// Access control computed properties
const canAccessChat = computed(() => {
  if (isPortalLogin.value) {
    return false
  }
  if (!loggedIn.value) {
    return false
  }

  if (availableModules.value.indexOf(constants.REQUEST) === -1) {
    return false
  }
  if (isCxoTechnician()) {
    return false
  }

  const isChatEnabled = chatConfigContext.value?.enabled
  const supportChat = chatEnabled.value
  return supportChat && isChatEnabled
})

const canAccessMyChats = computed(() => {
  if (!isPortalLogin.value) {
    return false
  }
  if (!loggedIn.value) {
    return false
  }
  if (availableModules.value.indexOf(constants.REQUEST) === -1) {
    return false
  }
  if (isCxoTechnician()) {
    return false
  }
  const isChatEnabled = chatConfigContext.value?.enabled
  return isChatEnabled && chatConfigContext.value?.viewUserChatHistory
})

const hasAdminAccess = computed(() => {
  if (props.portalMode) {
    return false
  }
  if (loggedIn.value && myAllowedModules.value.indexOf('admin') >= 0) {
    return true
  }
  return false
})

const hasNotificationAccess = computed(() => {
  if (
    loggedIn.value &&
    !isCxoTechnician() &&
    (myAllowedModules.value.indexOf('request') >= 0 ||
      myAllowedModules.value.indexOf('change') >= 0 ||
      myAllowedModules.value.indexOf('problem') >= 0 ||
      myAllowedModules.value.indexOf('release') >= 0 ||
      myAllowedModules.value.indexOf('asset') >= 0 ||
      myAllowedModules.value.indexOf('project') >= 0 ||
      myAllowedModules.value.indexOf('cmdb') >= 0)
  ) {
    return true
  }
  return false
})

const hasCalendarAccess = computed(() => {
  if (loggedIn.value && !isPortalLogin.value && !isCxoTechnician()) {
    return true
  }
  return false
})

const hasAiChatAccess = computed(() => {
  if (!loggedIn.value) {
    return false
  }

  // 1. License Check (AI Studio or global AI flag)
  const hasLicense = availableModules.value?.includes(constants.AI_STUDIO)

  if (!hasLicense) {
    return false
  }

  // 2. Global Governance Check (Enabled status and Portal restriction)
  return canShowAskAi.value(props.portalMode)
})

// Methods
const handleLogoError = (event) => {
  // Fallback to default logo if the current logo fails to load
  event.target.src = '/images/motadata_full.png'
}

const handleNavigation = (route1, route2 = undefined) => {
  router.push(modulesStore.getModuleRoute(route1, route2))
}

const getDelegateApprovals = () => {
  getDelegateApprovalApi(user.value.id).then((data) => {
    getUserName(data.userId).then((userName) => {
      let message = ''
      userName = userName.length > 0 ? userName[0] : ''
      if (data.enabled && data.createdBy === user.value.id && Moment().valueOf() > data.startTime) {
        if (Moment().valueOf() > data.startTime && Moment().valueOf() < data.endTime) {
          message = `${t('delegate_start_end_message', {
            user: userName,
            start_date: datetime(data.startTime, undefined, false),
            end_date: datetime(data.endTime, undefined, false),
          })}`
        }
        if (!data.endTime && Moment().valueOf() > data.startTime) {
          message = t('delegate_start_message', {
            user: userName,
            start_date: datetime(data.startTime, undefined, false),
          })
        }
        successNotification({
          message: t('delegated_approval'),
          description: message,
        })
      }
    })
  })
}

const getUserName = (userId) => {
  const promiseList = []
  if (userId) {
    const technicianGetter = technicianComputed.technician?.value
    const user = typeof technicianGetter === 'function' ? technicianGetter(userId) : undefined
    if (user && user.id) {
      promiseList.push(Promise.resolve(user.name))
    } else {
      promiseList.push(
        getGlobalUserApi(userId, { archived: true }).then((data) => {
          return data.name
        })
      )
    }
  }
  return Promise.all(promiseList)
}

const handleNotificationClick = (payload) => {
  const notification = transformNotification(payload)
  if (notification.linkId) {
    const link = getDetailLinkForModule(
      notification.refModel,
      notification.linkId,
      modulesStore,
      notification.type
    )
    if (link.link) {
      return router.push(link.link)
    }
  }
}

const updateLoginDataBasedOnType = () => {
  if (loggedIn.value) {
    // User is fetched in App.vue init; no need to refresh here
    getPendingCountApi().then((data) => {
      pendingCount.value = data
    })
    getNotificationCountApi().then((data) => {
      notificationCount.value = data
    })
  }
}

const onMenuPinnedChange = () => {
  emit('menu-pin-change')
}

// Watchers
watch(
  isPortalLogin,
  () => {
    updateLoginDataBasedOnType()
  },
  { immediate: true }
)

// App.vue owns document.title, so hand it the bell count instead of writing the title here
watch(
  () => (hasNotificationAccess.value ? notificationCount.value : 0),
  (count) => emitter.emit('notification_title_count', count),
  { immediate: true }
)

// Event handlers
const handleChatCountUpdated = (payload) => {
  pendingCount.value = payload
}

const handleUiNotificationUpdated = (payload) => {
  if (payload.userId === user.value.id) {
    if (isPortalLogin.value && !payload.cPortalSupportedNotification) {
      return undefined
    }
    const message = (payload.title || '').split(' ').join('')
    if (Object.keys(pendingNotifications.value || {}).indexOf(message) >= 0) {
      return undefined
    }
    pendingNotifications.value[message] = setTimeout(() => {
      delete pendingNotifications.value[message]
    }, 5000)
    // Note: Replace with your notification system
    notification.value = payload
  }
}

const handleUiNotificationCountUpdated = (payload) => {
  if (payload.userId === user.value.id) {
    // Server pushes separate counts for technician and customer portal sessions
    notificationCount.value =
      (isPortalLogin.value ? payload.cPortalCount : payload.technicianCount) || 0
  }
}

const handleDownloadStatusUpdated = (payload) => {
  const { downloadState = '', id = 0, trackingId = 0 } = payload
  if (downloadState === 'failed') {
    showFileGenerationNotification(
      infoNotification,
      `${t('download_failed')}`,
      trackingId,
      {
        referenceId: t('reference_id'),
        copy: t('copy'),
        copied: t('copied'),
      },
      'info-notification'
    )
    return
  } else if (downloadState === 'completed') {
    reDownloadApi(id, payload.downloadSource)
  }
}

const handleConcurrentUserLogin = (user) => {
  errorNotification({
    message: t('error') || 'Error',
    description:
      t('concurrent_logout') ||
      'Your session has been terminated because you have logged in from another location.',
  })
  emitter.emit('auth:logout', user)
}

// Lifecycle
onMounted(() => {
  if (loggedIn.value) {
    fetchAiGovernanceConfig()
  }

  if (!isPortalLogin.value) {
    const globallyLocaleLoadedHandler = () => {
      getDelegateApprovals()
      // Remove the listener after it's called once
      emitter.off('app:globallyLocaleLoaded', globallyLocaleLoadedHandler)
    }
    emitter.on('app:globallyLocaleLoaded', globallyLocaleLoadedHandler)
  }

  // Set up event listeners
  emitter.on('pending_chat_count_updated', handleChatCountUpdated)
  emitter.on('ui_notification_updated', handleUiNotificationUpdated)
  emitter.on('download_status_updated', handleDownloadStatusUpdated)
  emitter.on('ui_notification_count_updated', handleUiNotificationCountUpdated)
  emitter.on('logout_concurrent', handleConcurrentUserLogin)
})

onBeforeUnmount(() => {
  // Clean up event listeners
  emitter.off('pending_chat_count_updated', handleChatCountUpdated)
  emitter.off('ui_notification_updated', handleUiNotificationUpdated)
  emitter.off('download_status_updated', handleDownloadStatusUpdated)
  emitter.off('ui_notification_count_updated', handleUiNotificationCountUpdated)
  emitter.off('logout_concurrent', handleConcurrentUserLogin)
  emitter.off('app:globallyLocaleLoaded')
  emitter.emit('notification_title_count', 0)
})
</script>

<style lang="less">
.notification-support {
  .@{ant-prefix}-scroll-number {
    top: 2px;
    right: 2px;
    scale: 0.8;
  }
}

// Animatable angle for the rotating border gradient
@property --gradient-angle {
  syntax: '<angle>';
  initial-value: 0deg;
  inherits: false;
}

@keyframes rotate-gradient {
  0% {
    --gradient-angle: 0deg;
  }
  100% {
    --gradient-angle: 360deg;
  }
}

// AI Assistant button with brand gradient border flowing around the edge
.ai-gradient-border-btn {
  position: relative;
  border: 1px solid transparent;
  border-radius: 6px;
  background:
    linear-gradient(var(--nav-panel-bg), var(--nav-panel-bg)) padding-box,
    conic-gradient(
        from var(--gradient-angle, 0deg),
        var(--ai-gradient-border-start),
        var(--ai-gradient-border-mid),
        var(--ai-gradient-border-end),
        var(--ai-gradient-border-start)
      )
      border-box;
  animation: rotate-gradient 3s linear infinite;

  @media (prefers-reduced-motion: reduce) {
    background:
      linear-gradient(var(--nav-panel-bg), var(--nav-panel-bg)) padding-box,
      var(--ai-gradient-border) border-box;
    animation: none;
  }

  .ai-gradient-btn-inner {
    background: var(--page-background-color);
    border-radius: 5px;
    padding: 6px 12px;
    position: relative;
    overflow: hidden;

    // Hover overlay with opacity transition (prevents gradient flash)
    &::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 5px;
      background: var(--ai-btn-hover-bg);
      opacity: 0;
      transition: opacity 0.2s ease;
      pointer-events: none;
    }

    &:hover::after {
      opacity: 1;
    }
  }
}
</style>
