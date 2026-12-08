import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'

const mockAuth = vi.hoisted(() => ({
  loggedIn: true,
  isPortalLogin: true,
  user: { id: 1, userType: 'technician' },
  samlRequest: undefined,
  changeLoginType: vi.fn(),
  refreshUser: vi.fn(() => Promise.resolve({ id: 1, userType: 'technician' })),
}))

const mockPreference = vi.hoisted(() => ({
  loading: false,
  chatEnabled: false,
  fetch: vi.fn(() => Promise.resolve({})),
  fetchTenantPreference: vi.fn(() => Promise.resolve({})),
}))

const mockBranding = vi.hoisted(() => ({ companyFavicon: null }))
const mockSso = vi.hoisted(() => ({ ssoConfig: {} }))
const mockRouter = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }))
const holder = vi.hoisted(() => ({ route: null }))
const emitter = vi.hoisted(() => ({ on: vi.fn(), off: vi.fn(), emit: vi.fn() }))
const initCommonStoreApi = vi.hoisted(() => vi.fn())
const isAdminRoute = vi.hoisted(() => vi.fn(() => false))
const isPanelActive = vi.hoisted(() => vi.fn(() => false))
const toggleCollapsed = vi.hoisted(() => vi.fn())
const findFirstFocusableElement = vi.hoisted(() => vi.fn())
const adminSidebar = vi.hoisted(() => ({ effectiveCollapsed: { value: false } }))

vi.mock('vue-router', async () => {
  const { reactive } = await import('vue')
  // The layout watches the route object itself, so a plain object would neither be a
  // valid watch source nor ever fire.
  holder.route = reactive({
    name: 'dashboard',
    path: '/dashboard',
    fullPath: '/dashboard',
    meta: {},
  })
  return { useRoute: () => holder.route, useRouter: () => mockRouter }
})
vi.mock('@state/auth/authStore', () => ({ useAuthStore: () => mockAuth }))
vi.mock('@state/preference/preferenceStore', () => ({ usePreferenceStore: () => mockPreference }))
vi.mock('@state/branding/brandingStore', () => ({ useBrandingStore: () => mockBranding }))
vi.mock('@state/sso-config/ssoConfigStore', () => ({ useSsoConfigStore: () => mockSso }))
vi.mock('@/state/status/statusStore', () => ({ useStatusStore: () => ({}) }))
vi.mock('@/composables/useCommonStoreApi', () => ({
  useCommonStoreApi: () => initCommonStoreApi,
}))
vi.mock('@/components/ai-chatbot/composables/useAiPanelMode', () => ({
  useAiPanelMode: () => ({ isPanelActive }),
}))
vi.mock('@/modules/admin/use-admin-sidebar', () => ({
  useAdminSidebar: () => ({ effectiveCollapsed: adminSidebar.effectiveCollapsed, toggleCollapsed }),
}))
vi.mock('@/composables/useLastAppRoute', () => ({ isAdminRoute }))
// The split view hooks router guards of its own; the layout only hosts it.
vi.mock('@components/detail-split-view/index.vue', () => ({
  default: { name: 'DetailSplitView', template: '<div><slot name="list" /></div>' },
}))
vi.mock('@utils/emitter', () => ({ default: emitter }))
vi.mock('@utils/focus', () => ({ findFirstFocusableElement }))

import Layout from '../main.vue'

// The layout nests eight providers between itself and the slot; a shallow mount would
// stop at the first, so the real tree needs pass-through stubs to reach the content.
const passthrough = (name, extraProps = []) => ({
  name,
  props: extraProps,
  template: `<div class="${name}"><slot /></div>`,
})
const stubs = {
  ScreenBlocker: passthrough('ScreenBlocker'),
  FlotoContentLoader: {
    name: 'FlotoContentLoader',
    props: ['loading'],
    template: '<div><slot v-if="!loading" /><slot v-else name="waiting" /></div>',
  },
  FlotoThemeComponent: passthrough('FlotoThemeComponent', ['portal']),
  FlotoShortcutHandler: passthrough('FlotoShortcutHandler'),
  SocketListener: passthrough('SocketListener'),
  ChatProvider: passthrough('ChatProvider'),
  ChatSocketProvider: passthrough('ChatSocketProvider', ['socketPath']),
  PopupManagerProvider: passthrough('PopupManagerProvider'),
  FlotoLicenseChecker: passthrough('FlotoLicenseChecker'),
  SetupGuideProvider: passthrough('SetupGuideProvider'),
  FlotoScrollView: passthrough('FlotoScrollView'),
  FlotoFixedView: passthrough('FlotoFixedView'),
  MLayout: passthrough('MLayout'),
  MLayoutContent: passthrough('MLayoutContent'),
  Header: { name: 'Header', props: ['pinned'], template: '<div class="header" />' },
  NavBar: { name: 'NavBar', props: ['pinned'], template: '<div class="navbar" />' },
  AdminSidebar: { name: 'AdminSidebar', template: '<div class="admin-sidebar" />' },
  CollaborationContainer: { name: 'CollaborationContainer', template: '<div />' },
  SetupHelpBubble: { name: 'SetupHelpBubble', template: '<div />' },
}

const mountLayout = (options = {}) =>
  mount(Layout, { global: { stubs }, slots: { default: '<div class="page" />' }, ...options })

describe('main.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockAuth.loggedIn = true
    mockAuth.isPortalLogin = false
    mockAuth.user = { id: 1, userType: 'technician' }
    mockAuth.samlRequest = undefined
    mockAuth.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
    mockPreference.loading = false
    mockPreference.chatEnabled = false
    mockPreference.fetch.mockResolvedValue({})
    mockPreference.fetchTenantPreference.mockResolvedValue({})
    mockBranding.companyFavicon = null
    mockSso.ssoConfig = {}
    isAdminRoute.mockReturnValue(false)
    isPanelActive.mockReturnValue(false)
    adminSidebar.effectiveCollapsed = { value: false }
    document.head.innerHTML = ''
    document.body.innerHTML = ''
    Object.assign(holder.route, {
      name: 'dashboard',
      path: '/dashboard',
      fullPath: '/dashboard',
      meta: {},
    })
  })

  // Bug 45385: the login screen sets the portal type before it knows who logged in, so
  // this layout is the first place that can tell the profile came from the wrong /me
  // endpoint. Without the refetch the cxo sidebar stays empty until a reload.
  describe('correcting the login type on mount', () => {
    it('refetches the profile when a cxo user was fetched from the requester endpoint', async () => {
      mockAuth.isPortalLogin = true
      mockAuth.user = { id: 1, userType: 'technician', cxoUser: true }

      shallowMount(Layout)
      await flushPromises()

      expect(mockAuth.changeLoginType).toHaveBeenCalledWith('technician-portal')
      expect(mockAuth.refreshUser).toHaveBeenCalledTimes(1)
    })

    // /requester/me has no `roles`, so a "Logged-in User Roles" form-rule condition
    // failed for every technician until a hard refresh — not just cxo users.
    it('refetches a non-cxo technician fetched from the requester endpoint', async () => {
      mockAuth.isPortalLogin = true
      mockAuth.user = { id: 1, userType: 'technician', cxoUser: false }

      shallowMount(Layout)
      await flushPromises()

      expect(mockAuth.changeLoginType).toHaveBeenCalledWith('technician-portal')
      expect(mockAuth.refreshUser).toHaveBeenCalledTimes(1)
    })

    it('does not refetch when the profile already came from the technician endpoint', async () => {
      mockAuth.isPortalLogin = false
      mockAuth.user = { id: 1, userType: 'technician', cxoUser: true }

      shallowMount(Layout)
      await flushPromises()

      expect(mockAuth.changeLoginType).toHaveBeenCalledWith('technician-portal')
      expect(mockAuth.refreshUser).not.toHaveBeenCalled()
    })

    it('sends a non-technician to the support portal instead of refetching', async () => {
      mockAuth.isPortalLogin = true
      mockAuth.user = { id: 2, userType: 'requester' }

      shallowMount(Layout)
      await flushPromises()

      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'support-portal' })
      expect(mockAuth.refreshUser).not.toHaveBeenCalled()
    })

    it('sends a requester away even when the profile came from the technician endpoint', async () => {
      mockAuth.isPortalLogin = false
      mockAuth.user = { id: 2, userType: 'requester' }

      shallowMount(Layout)
      await flushPromises()

      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'support-portal' })
      expect(mockAuth.changeLoginType).not.toHaveBeenCalled()
    })

    it('gives up quietly when there is no profile to inspect', async () => {
      mockAuth.user = null
      mockAuth.loggedIn = false

      shallowMount(Layout)
      await flushPromises()

      expect(mockRouter.replace).not.toHaveBeenCalled()
      expect(mockAuth.changeLoginType).not.toHaveBeenCalled()
    })
  })

  describe('bringing up the workspace', () => {
    it('loads the user and tenant preferences before opening the layout', async () => {
      shallowMount(Layout)
      await flushPromises()
      expect(mockPreference.fetch).toHaveBeenCalled()
      expect(mockPreference.fetchTenantPreference).toHaveBeenCalled()
      expect(initCommonStoreApi).toHaveBeenCalled()
    })

    it('keeps the spinner up until the login type is settled', () => {
      const wrapper = mountLayout()
      expect(wrapper.find('.page').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'MIcon' }).exists()).toBe(true)
    })

    it('shows the workspace once preferences are in', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.find('.page').exists()).toBe(true)
    })

    it('keeps the spinner up while preferences are still loading', async () => {
      mockPreference.loading = true
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.find('.page').exists()).toBe(false)
    })

    it('leaves the workspace closed when preference loading fails', async () => {
      mockPreference.fetch.mockRejectedValue(new Error('500'))
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.find('.page').exists()).toBe(false)
    })

    it('does not load preferences for a signed-out session', async () => {
      mockAuth.loggedIn = false
      shallowMount(Layout)
      await flushPromises()
      expect(mockPreference.fetch).not.toHaveBeenCalled()
    })
  })

  describe('the admin section', () => {
    beforeEach(() => isAdminRoute.mockReturnValue(true))

    it('hides the main navbar and shows the admin sidebar instead', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'NavBar' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'AdminSidebar' }).exists()).toBe(true)
    })

    it('renders the page inside the admin shell', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.find('.admin-shell__content .page').exists()).toBe(true)
    })

    it('drives the header pin state from the shared sidebar collapse', async () => {
      adminSidebar.effectiveCollapsed = { value: true }
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'Header' }).props('pinned')).toBe(false)
    })

    it('routes the header hamburger to the sidebar collapse, not the navbar pin', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      await wrapper.findComponent({ name: 'Header' }).vm.$emit('change', true)
      expect(toggleCollapsed).toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.pinned).toBe(false)
    })
  })

  describe('outside the admin section', () => {
    it('shows the navbar and no admin sidebar', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'NavBar' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'AdminSidebar' }).exists()).toBe(false)
    })

    it('renders the page directly, without the admin shell', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.find('.admin-shell').exists()).toBe(false)
      expect(wrapper.find('.page').exists()).toBe(true)
    })

    // main.vue:177 watches the route object and guards with `newValue !== oldValue`.
    // Watching a reactive object hands the same reference to both, so the guard is
    // always false and the menu is never unpinned on navigation. Pinned as-is.
    it('leaves the menu pinned across a route change', async () => {
      const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => cb())
      const wrapper = mountLayout()
      await flushPromises()
      await wrapper.findComponent({ name: 'Header' }).vm.$emit('change', true)
      expect(wrapper.vm.$.setupState.pinned).toBe(true)

      holder.route.fullPath = '/requests'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.pinned).toBe(true)
      raf.mockRestore()
    })

    it('pins the navbar on the next animation frame', async () => {
      const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => cb())
      const wrapper = mountLayout()
      await flushPromises()
      await wrapper.findComponent({ name: 'Header' }).vm.$emit('change', true)
      expect(wrapper.vm.$.setupState.pinned).toBe(true)
      expect(toggleCollapsed).not.toHaveBeenCalled()
      raf.mockRestore()
    })
  })

  describe('the chat bar', () => {
    it('reserves space only when both the config and the preference allow chat', async () => {
      mockPreference.chatEnabled = true
      const wrapper = mountLayout()
      await flushPromises()
      await wrapper
        .findComponent({ name: 'ChatProvider' })
        .vm.$emit('chat-config', { enabled: true })
      expect(wrapper.vm.$.setupState.isChatEnabled).toBe(true)
      expect(wrapper.find('.content-layout').classes()).toContain('pb-4')
    })

    it('reclaims the space when the tenant preference has chat off', async () => {
      mockPreference.chatEnabled = false
      const wrapper = mountLayout()
      await flushPromises()
      await wrapper
        .findComponent({ name: 'ChatProvider' })
        .vm.$emit('chat-config', { enabled: true })
      expect(wrapper.vm.$.setupState.isChatEnabled).toBe(false)
      expect(wrapper.find('.content-layout').classes()).toContain('chat-disabled')
    })

    it('reclaims the space when the chat config itself is off', async () => {
      mockPreference.chatEnabled = true
      const wrapper = mountLayout()
      await flushPromises()
      await wrapper
        .findComponent({ name: 'ChatProvider' })
        .vm.$emit('chat-config', { enabled: false })
      expect(wrapper.vm.$.setupState.isChatEnabled).toBe(false)
    })

    it('starts with chat off until the provider reports its config', async () => {
      mockPreference.chatEnabled = true
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.vm.$.setupState.isChatEnabled).toBe(false)
    })
  })

  describe('the ai panel', () => {
    it('widens the layout for the panel when it is open', async () => {
      isPanelActive.mockReturnValue(true)
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.find('.mainLayoutWrapper').classes()).toContain('ai-panel-open')
    })

    it('leaves the panel target collapsed when it is closed', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.find('.mainLayoutWrapper').classes()).not.toContain('ai-panel-open')
      expect(wrapper.find('#ai-panel-target').exists()).toBe(true)
    })
  })

  describe('the tenant favicon', () => {
    it('creates the icon link when the page has none', async () => {
      mockBranding.companyFavicon = 'https://cdn.test/acme.ico'
      shallowMount(Layout)
      await flushPromises()
      const link = document.querySelector("link[rel*='icon']")
      expect(link.href).toBe('https://cdn.test/acme.ico')
      expect(link.rel).toBe('shortcut icon')
    })

    it('reuses the existing icon link rather than stacking up new ones', async () => {
      const existing = document.createElement('link')
      existing.rel = 'icon'
      document.head.appendChild(existing)
      mockBranding.companyFavicon = 'https://cdn.test/acme.ico'
      shallowMount(Layout)
      await flushPromises()
      expect(document.querySelectorAll("link[rel*='icon']")).toHaveLength(1)
    })

    it('leaves the page icon alone when the tenant has no favicon', async () => {
      shallowMount(Layout)
      await flushPromises()
      expect(document.querySelector("link[rel*='icon']")).toBeNull()
    })
  })

  describe('skip to content', () => {
    it('focuses the main content region when the page marks one', async () => {
      const main = document.createElement('div')
      main.id = 'main-content'
      main.tabIndex = -1
      document.body.appendChild(main)
      const focus = vi.spyOn(main, 'focus')

      const wrapper = shallowMount(Layout)
      const event = { stopPropagation: vi.fn(), preventDefault: vi.fn() }
      wrapper.vm.$.setupState.handleClickSkipToContent(event)

      expect(focus).toHaveBeenCalled()
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('falls back to the first focusable element in the content when it does not', async () => {
      const target = { focus: vi.fn() }
      findFirstFocusableElement.mockReturnValue(target)

      const wrapper = shallowMount(Layout)
      wrapper.vm.$.setupState.handleClickSkipToContent({
        stopPropagation: vi.fn(),
        preventDefault: vi.fn(),
      })

      expect(findFirstFocusableElement).toHaveBeenCalledWith(null, 'breadcrumb')
      expect(target.focus).toHaveBeenCalled()
    })

    it('does nothing when there is nothing focusable to jump to', () => {
      findFirstFocusableElement.mockReturnValue(null)
      const wrapper = shallowMount(Layout)
      expect(() =>
        wrapper.vm.$.setupState.handleClickSkipToContent({
          stopPropagation: vi.fn(),
          preventDefault: vi.fn(),
        })
      ).not.toThrow()
    })
  })

  describe('logging out', () => {
    const logoutHandler = () => emitter.on.mock.calls.find((c) => c[0] === 'auth:logout')[1]
    const originalLocation = window.location

    beforeEach(() => {
      delete window.location
      window.location = { ...originalLocation, href: '' }
    })

    afterEach(() => {
      window.location = originalLocation
    })

    it('listens for the logout event, and stops listening when unmounted', async () => {
      const wrapper = shallowMount(Layout)
      await flushPromises()
      expect(emitter.on).toHaveBeenCalledWith('auth:logout', expect.any(Function))
      wrapper.unmount()
      expect(emitter.off).toHaveBeenCalledWith('auth:logout', expect.any(Function))
    })

    it('sends an ordinary session back to login, remembering where it was', () => {
      shallowMount(Layout)
      logoutHandler()({ loginSource: 'form' })
      expect(mockRouter.replace).toHaveBeenCalledWith({
        name: 'auth.login',
        query: { redirectFrom: '/dashboard' },
      })
    })

    it('hands an sso session to the identity provider logout url', () => {
      mockSso.ssoConfig = { idpLogoutUrl: 'https://idp.test/logout' }
      shallowMount(Layout)
      logoutHandler()({ loginSource: 'sso_login' })
      expect(window.location.href).toBe('https://idp.test/logout')
      expect(mockRouter.replace).not.toHaveBeenCalled()
    })

    it('appends the saml request, choosing the right query separator', () => {
      mockSso.ssoConfig = { idpLogoutUrl: 'https://idp.test/logout?x=1' }
      mockAuth.samlRequest = 'req&token'
      shallowMount(Layout)
      logoutHandler()({ loginSource: 'sso_login' })
      expect(window.location.href).toBe('https://idp.test/logout?x=1&SAMLRequest=req%26token')
    })

    it('starts the query string when the logout url carries none', () => {
      mockSso.ssoConfig = { idpLogoutUrl: 'https://idp.test/logout' }
      mockAuth.samlRequest = 'req'
      shallowMount(Layout)
      logoutHandler()({ loginSource: 'sso_login' })
      expect(window.location.href).toBe('https://idp.test/logout?SAMLRequest=req')
    })

    it('falls back to the provider login url when there is no logout url', () => {
      mockSso.ssoConfig = { idpLoginUrl: 'https://idp.test/login' }
      shallowMount(Layout)
      logoutHandler()({ loginSource: 'sso_login' })
      expect(window.location.href).toBe('https://idp.test/login')
    })

    it('falls back to the app login when sso names no urls at all', () => {
      mockSso.ssoConfig = {}
      shallowMount(Layout)
      logoutHandler()({ loginSource: 'sso_login' })
      expect(mockRouter.replace).toHaveBeenCalledWith({
        name: 'auth.login',
        query: { redirectFrom: '/dashboard' },
      })
    })
  })

  describe('module init after translations land', () => {
    const localeHandler = () =>
      emitter.on.mock.calls.find((c) => c[0] === 'app:globallyLocaleLoaded')[1]

    it('waits for the login type before kicking off module init', async () => {
      const wrapper = shallowMount(Layout)
      localeHandler()()
      expect(wrapper.vm.$.setupState.actionForAllModulesInitiated).toBe(false)
    })

    it('kicks off module init once the login type is settled', async () => {
      const wrapper = shallowMount(Layout)
      await flushPromises()
      localeHandler()()
      expect(wrapper.vm.$.setupState.actionForAllModulesInitiated).toBe(true)
    })

    it('stops listening after the first event, so init runs once', () => {
      shallowMount(Layout)
      localeHandler()()
      expect(emitter.off).toHaveBeenCalledWith('app:globallyLocaleLoaded', expect.any(Function))
    })

    it('runs module init straight away when translations were already loaded', async () => {
      window.globallyLocaleLoaded = true
      const wrapper = shallowMount(Layout)
      await flushPromises()
      expect(wrapper.vm.$.setupState.actionForAllModulesInitiated).toBe(true)
      delete window.globallyLocaleLoaded
    })
  })
})
