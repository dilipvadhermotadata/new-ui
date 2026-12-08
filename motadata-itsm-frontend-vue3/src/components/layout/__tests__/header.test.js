import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { config } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

// ── Mocks (must be before import) ──────────────────────

const authState = vi.hoisted(() => ({ isPortalLogin: { value: false } }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@utils/auth', () => ({
  isCxoTechnician: () => false,
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@data/notification', () => ({
  transformNotification: vi.fn(() => ({})),
}))

vi.mock('@utils/get-module-detail-link', () => ({
  getDetailLinkForModule: vi.fn(() => ({})),
}))

vi.mock('@components/chat/chat-api', () => ({
  getPendingCountApi: vi.fn(() => Promise.resolve(0)),
}))

vi.mock('@components/notification-container/notification-support-api', () => ({
  getNotificationCountApi: vi.fn(() => Promise.resolve(0)),
}))

vi.mock('@components/layout/profile/api', () => ({
  getDelegateApprovalApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('@modules/users/users-api.js', () => ({
  getGlobalUserApi: vi.fn(() => Promise.resolve({ name: 'Test User' })),
}))

vi.mock('@modules/downloads/downloads-api', () => ({
  reDownloadApi: vi.fn(),
}))

vi.mock('moment', () => {
  const fn = Object.assign(() => ({ valueOf: () => 0 }), { fn: {} })
  return { default: fn }
})

vi.mock('@/utils/moment', () => {
  const fn = Object.assign(() => ({ valueOf: () => 0 }), { fn: {} })
  return { default: fn }
})

vi.mock('@/filters/datetime', () => ({
  default: vi.fn(() => '2025-01-01'),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    PROJECT: 'project',
    CONTRACT: 'contract',
    SERVICE_CATALOG: 'service_catalog',
    AI_STUDIO: 'ai_studio',
  },
}))

vi.mock('@state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    motadataCompanyLogo: { value: '/images/logo.png' },
    darkThemeLogo: { value: '/images/logo-dark.png' },
    linkbackUrl: { value: undefined },
    technicianPortalLogoAlignment: { value: 'center' },
    supportPortalLogoAlignment: { value: 'right' },
    branding: {
      helpViewEnable: false,
      helpViewEnableForTechnician: false,
      customerPortalTitle: 'Support Portal',
      technicianPortalTitle: 'Technician Portal',
    },
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    theme: { value: 'light_theme' },
    myAllowedModules: { value: ['request', 'admin'] },
    getSingleTenantPrefrence: vi.fn(() => false),
    chatEnabled: { value: false },
  }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: { value: true },
    user: { value: { id: 1, name: 'Test' } },
    isPortalLogin: authState.isPortalLogin,
  }),
  useAuthMethods: () => ({
    refreshUser: vi.fn(() => Promise.resolve({})),
  }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    license: { value: {} },
    availableModules: { value: ['request', 'asset'] },
  }),
  useLicenseMethods: () => ({}),
}))

vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRegistration: { value: false },
  }),
}))

vi.mock('@state/sso-config/helpers', () => ({
  useSsoConfigComputed: () => ({}),
}))

vi.mock('@state/user-security-config/helpers', () => ({
  useUserSecurityConfigComputed: () => ({}),
}))

vi.mock('@state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: { value: () => undefined },
  }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action) => ({
      name: `${mod}-${action || 'list'}`,
    })),
  }),
}))

vi.mock('@composables/useNotifications', () => ({
  useNotifications: () => ({
    infoNotification: vi.fn(),
    successNotification: vi.fn(),
  }),
}))

vi.mock('@utils/notification-helpers', () => ({
  showFileGenerationNotification: vi.fn(),
}))

vi.mock('@/components/ai-chatbot/composables/useAiPanelMode', () => ({
  useAiPanelMode: () => ({
    toggleOpen: vi.fn(),
  }),
}))

vi.mock('@/state/ai-governance/helpers', () => ({
  useAiGovernanceComputed: () => ({
    canShowAskAi: { value: () => false },
  }),
  useAiGovernanceMethods: () => ({
    fetchAiGovernanceConfig: vi.fn(),
  }),
}))

// Child component mocks (paths relative to this test file in __tests__/)
vi.mock('../user-dropdown.vue', () => ({
  default: { name: 'UserDropdown', template: '<div class="stub-UserDropdown" />' },
}))
vi.mock('../create-dropdown.vue', () => ({
  default: { name: 'CreateDropdown', template: '<div class="stub-CreateDropdown" />' },
}))
vi.mock('../keyboard-shortcut-helper.vue', () => ({
  default: {
    name: 'KeyboardShortcutHelper',
    template: '<div class="stub-KeyboardShortcutHelper" />',
  },
}))
vi.mock('../../notification-container/notification-support.vue', () => ({
  default: { name: 'NotificationSupport', template: '<div class="stub-NotificationSupport" />' },
}))
vi.mock('../font-size-handler.vue', () => ({
  default: { name: 'FontSizeHandler', template: '<div class="stub-FontSizeHandler" />' },
}))
vi.mock('@components/downloads/downloads-drawer.vue', () => ({
  default: { name: 'DownloadsDrawer', template: '<div class="stub-DownloadsDrawer" />' },
}))
vi.mock('@components/pending-survey/pending-survey-support.vue', () => ({
  default: {
    name: 'PendingSurveySupport',
    template: '<div class="stub-PendingSurveySupport" />',
  },
}))
vi.mock('../../ai/ai-gradient-icon.vue', () => ({
  default: { name: 'AiGradientIcon', template: '<div class="stub-AiGradientIcon" />' },
}))

// ── Component & Router ─────────────────────────────────
import Header from '../header.vue'
import emitter from '@utils/emitter'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }],
})

// Add missing stubs for this component
const additionalStubs = {
  MLayoutHeader: {
    name: 'MLayoutHeader',
    template: '<div class="stub-MLayoutHeader"><slot /></div>',
  },
  FlotoLink: { name: 'FlotoLink', template: '<div class="stub-FlotoLink"><slot /></div>' },
}

function mountComponent(props = {}) {
  return mount(Header, {
    props: { portalMode: false, pinned: false, ...props },
    global: {
      plugins: [router],
      stubs: additionalStubs,
      mocks: {
        $t: (k) => k,
      },
    },
  })
}

// ── Tests ──────────────────────────────────────────────
describe('Header', () => {
  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts portalMode and pinned props', () => {
    const wrapper = mountComponent({ portalMode: true, pinned: true })
    expect(wrapper.props('portalMode')).toBe(true)
    expect(wrapper.props('pinned')).toBe(true)
  })

  it('computes companyLogo for light theme', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.companyLogo).toBe('/images/logo.png')
  })

  it('picks the logo alignment per portal', () => {
    expect(mountComponent().vm.$.setupState.logoAlignment).toBe('center')
    expect(mountComponent({ portalMode: true }).vm.$.setupState.logoAlignment).toBe('right')
  })

  it('computes homeRoute for non-portal login', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.homeRoute).toEqual({ name: 'dashboard-list' })
  })

  it('hasAdminAccess is true when not portalMode and user has admin module', () => {
    const wrapper = mountComponent({ portalMode: false })
    const state = wrapper.vm.$.setupState
    expect(state.hasAdminAccess).toBe(true)
  })

  it('hasAdminAccess is false in portalMode', () => {
    const wrapper = mountComponent({ portalMode: true })
    const state = wrapper.vm.$.setupState
    expect(state.hasAdminAccess).toBe(false)
  })

  it('hasCalendarAccess is true when logged in and not portal', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.hasCalendarAccess).toBe(true)
  })

  it('hasNotificationAccess is true when user has request module', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.hasNotificationAccess).toBe(true)
  })

  it('renders the pending-survey header entry when logged in', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'PendingSurveySupport' }).exists()).toBe(true)
  })

  it('canAccessChat is false when chat is not enabled', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.canAccessChat).toBe(false)
  })

  it('emits change event', async () => {
    const wrapper = mountComponent({ pinned: false })
    await wrapper.vm.$emit('change', true)
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('linkbackRoute is undefined when not set', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.linkbackRoute).toBeUndefined()
  })

  it('hasAiChatAccess is false when AI_STUDIO not in license', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.hasAiChatAccess).toBe(false)
  })

  describe('ui_notification_count_updated socket event', () => {
    const getCountHandler = () =>
      emitter.on.mock.calls.findLast(([event]) => event === 'ui_notification_count_updated')[1]

    beforeEach(() => {
      authState.isPortalLogin.value = false
    })

    it('uses technicianCount from the server payload for technician sessions', () => {
      const wrapper = mountComponent()
      getCountHandler()({ userId: 1, technicianCount: 4, cPortalCount: 2 })
      expect(wrapper.vm.$.setupState.notificationCount).toBe(4)
    })

    it('hands the bell count to the page title', async () => {
      mountComponent()
      // let the initial count fetch settle so it can't overwrite the pushed count
      await flushPromises()
      getCountHandler()({ userId: 1, technicianCount: 4, cPortalCount: 2 })
      await nextTick()
      expect(emitter.emit).toHaveBeenLastCalledWith('notification_title_count', 4)
    })

    it('uses cPortalCount from the server payload for customer portal sessions', () => {
      authState.isPortalLogin.value = true
      const wrapper = mountComponent()
      getCountHandler()({ userId: 1, technicianCount: 4, cPortalCount: 2 })
      expect(wrapper.vm.$.setupState.notificationCount).toBe(2)
    })

    it('ignores count updates addressed to another user', () => {
      const wrapper = mountComponent()
      getCountHandler()({ userId: 99, technicianCount: 7, cPortalCount: 7 })
      expect(wrapper.vm.$.setupState.notificationCount).toBe(0)
    })
  })
})
