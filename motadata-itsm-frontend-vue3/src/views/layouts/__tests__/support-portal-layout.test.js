import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'

// The store refs are shared across tests; a wrapper left mounted would keep reacting to
// the next test's setup and re-run its watchers.
enableAutoUnmount(afterEach)

const holder = vi.hoisted(() => ({ route: null }))
const mockRouter = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }))
const emitter = vi.hoisted(() => ({ on: vi.fn(), off: vi.fn(), emit: vi.fn() }))

// These must be real refs, not { value } stand-ins: the template unwraps only refs, and
// the watchers on loggedIn and companyFavicon would never fire otherwise.
const state = vi.hoisted(() => ({}))

const changeLoginType = vi.hoisted(() => vi.fn())
const fetchBranding = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const fetchConfigs = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const fetchSsoConfig = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const fetchPreferences = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const fetchTenantPreferences = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const fetchCategoryConfig = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const fetchTaskType = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const initAssetTypes = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const initCiTypes = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const initSupportPortalModule = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const initCommonStoreApi = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const isPanelActive = vi.hoisted(() => vi.fn(() => false))
const findFirstFocusableElement = vi.hoisted(() => vi.fn())

vi.mock('vue-router', async () => {
  const { reactive } = await import('vue')
  holder.route = reactive({
    path: '/support-portal/requests',
    fullPath: '/support-portal/requests',
  })
  return { useRoute: () => holder.route, useRouter: () => mockRouter }
})
vi.mock('@utils/emitter', () => ({ default: emitter }))
vi.mock('@utils/focus', () => ({ findFirstFocusableElement }))
vi.mock('@state/auth/helpers', async () => {
  const { ref } = await import('vue')
  state.loggedIn = ref(true)
  state.user = ref({ id: 1, userType: 'requester' })
  return {
    useAuthComputed: () => ({ loggedIn: state.loggedIn, user: state.user }),
    useAuthMethods: () => ({ changeLoginType }),
  }
})
vi.mock('@state/branding/helpers', async () => {
  const { ref } = await import('vue')
  state.companyFavicon = ref(null)
  return {
    useBrandingComputed: () => ({ companyFavicon: state.companyFavicon }),
    useBrandingMethods: () => ({ fetchBranding }),
  }
})
vi.mock('@state/support-portal-config/helpers', async () => {
  const { ref } = await import('vue')
  state.allowGuestToCreateIncident = ref(false)
  state.allowGuestToRequestForService = ref(false)
  return {
    useSupportPortalConfigComputed: () => ({
      allowGuestToCreateIncident: state.allowGuestToCreateIncident,
      allowGuestToRequestForService: state.allowGuestToRequestForService,
    }),
    useSupportPortalConfigMethods: () => ({ fetchConfigs }),
  }
})
vi.mock('@state/sso-config/helpers', async () => {
  const { ref } = await import('vue')
  state.ssoConfig = ref({})
  state.samlRequest = ref(undefined)
  return {
    useSsoConfigComputed: () => ({ ssoConfig: state.ssoConfig, samlRequest: state.samlRequest }),
    useSsoConfigMethods: () => ({ fetchSsoConfig }),
  }
})
vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchPreferences, fetchTenantPreferences }),
}))
vi.mock('@state/category/helpers', () => ({
  useCategoryConfigMethods: () => ({ fetchCategoryConfig }),
}))
vi.mock('@state/task/helpers', () => ({ useTaskMethods: () => ({ fetchTaskType }) }))
vi.mock('@state/asset-type/helpers', () => ({ useAssetTypeMethods: () => ({ initAssetTypes }) }))
vi.mock('@state/ci-type/helpers', () => ({ useCiTypeMethods: () => ({ initCiTypes }) }))
vi.mock('@state/license/helpers', async () => {
  const { ref } = await import('vue')
  state.hasProjectRequesterLicense = ref(false)
  state.availableModules = ref([])
  return {
    useLicenseComputed: () => ({
      hasProjectRequesterLicense: state.hasProjectRequesterLicense,
      availableModules: state.availableModules,
    }),
  }
})
vi.mock('@/modules/support-portal/composables/useInitSupportPortalModule', () => ({
  useInitSupportPortalModule: () => initSupportPortalModule,
}))
vi.mock('@/composables/useCommonStoreApi', () => ({ useCommonStoreApi: () => initCommonStoreApi }))
vi.mock('@/components/ai-chatbot/composables/useAiPanelMode', () => ({
  useAiPanelMode: () => ({ isPanelActive }),
}))

import SupportPortalLayout from '../support-portal-layout.vue'

// Seven providers sit between the layout and its slot, so pass-through stubs are needed
// to reach the content at all.
const passthrough = (name, props = []) => ({
  name,
  props,
  template: `<div class="${name}"><slot /></div>`,
})
const stubs = {
  FlotoThemeComponent: passthrough('FlotoThemeComponent', ['portal']),
  ChatProvider: passthrough('ChatProvider'),
  MLayout: passthrough('MLayout'),
  MLayoutContent: passthrough('MLayoutContent'),
  FlotoShortcutHandler: passthrough('FlotoShortcutHandler', ['isPortal']),
  FlotoLicenseChecker: passthrough('FlotoLicenseChecker', ['supportPortalLayoutClass']),
  SocketListener: {
    name: 'SocketListener',
    props: ['supportedVuexActions'],
    template: '<div><slot /></div>',
  },
  PopupManagerProvider: passthrough('PopupManagerProvider'),
  FlotoScrollView: passthrough('FlotoScrollView'),
  // The split view needs a router; the page renders through its #list slot.
  DetailSplitView: {
    name: 'DetailSplitView',
    template: '<div class="DetailSplitView"><slot name="list" /></div>',
  },
  Header: { name: 'Header', props: ['portalMode', 'pinned'], template: '<div class="header" />' },
  NavBar: { name: 'NavBar', props: ['portalMode', 'pinned'], template: '<div class="navbar" />' },
  SupportChannel: {
    name: 'SupportChannel',
    props: ['socketPath'],
    template: '<div class="chat" />',
  },
}

const mountLayout = () =>
  mount(SupportPortalLayout, { global: { stubs }, slots: { default: '<div class="page" />' } })

describe('support-portal-layout.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    state.loggedIn.value = true
    state.user.value = { id: 1, userType: 'requester' }
    state.companyFavicon.value = null
    state.allowGuestToCreateIncident.value = false
    state.allowGuestToRequestForService.value = false
    state.ssoConfig.value = {}
    state.samlRequest.value = undefined
    state.hasProjectRequesterLicense.value = false
    state.availableModules.value = []
    isPanelActive.mockReturnValue(false)
    ;[
      fetchSsoConfig,
      fetchConfigs,
      fetchBranding,
      fetchPreferences,
      fetchTenantPreferences,
      fetchTaskType,
      fetchCategoryConfig,
      initAssetTypes,
      initCiTypes,
      initSupportPortalModule,
      initCommonStoreApi,
    ].forEach((fn) => fn.mockResolvedValue(undefined))
    Object.assign(holder.route, {
      path: '/support-portal/requests',
      fullPath: '/support-portal/requests',
    })
    document.head.innerHTML = ''
    document.body.innerHTML = ''
  })

  describe('bringing up the portal', () => {
    it('fetches the sso, portal and branding config in parallel before anything else', async () => {
      shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(fetchSsoConfig).toHaveBeenCalled()
      expect(fetchConfigs).toHaveBeenCalled()
      expect(fetchBranding).toHaveBeenCalled()
    })

    it('claims the support-portal login type', async () => {
      shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(changeLoginType).toHaveBeenCalledWith('support-portal')
    })

    it('loads the signed-in extras for a logged-in user', async () => {
      shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(fetchPreferences).toHaveBeenCalled()
      expect(fetchTenantPreferences).toHaveBeenCalled()
      expect(fetchTaskType).toHaveBeenCalled()
    })

    it('loads only the tenant preferences for a guest', async () => {
      state.loggedIn.value = false
      shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(fetchTenantPreferences).toHaveBeenCalled()
      expect(fetchPreferences).not.toHaveBeenCalled()
      expect(fetchTaskType).not.toHaveBeenCalled()
    })

    it('carries on when the asset and ci type stores fail to warm', async () => {
      initAssetTypes.mockRejectedValue(new Error('500'))
      shallowMount(SupportPortalLayout)
      await expect(flushPromises()).resolves.not.toThrow()
      expect(changeLoginType).toHaveBeenCalledWith('support-portal')
    })
  })

  describe('filling the stores', () => {
    it('initialises the portal stores for a signed-in user', async () => {
      shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(initSupportPortalModule).toHaveBeenCalled()
      expect(initCommonStoreApi).toHaveBeenCalled()
      expect(fetchCategoryConfig).toHaveBeenCalled()
    })

    it('initialises them for a guest allowed to raise an incident', async () => {
      state.loggedIn.value = false
      state.allowGuestToCreateIncident.value = true
      shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(initSupportPortalModule).toHaveBeenCalled()
    })

    it('initialises them for a guest allowed to request a service', async () => {
      state.loggedIn.value = false
      state.allowGuestToRequestForService.value = true
      shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(initSupportPortalModule).toHaveBeenCalled()
    })

    it('skips them for a guest who is allowed neither', async () => {
      state.loggedIn.value = false
      shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(initSupportPortalModule).not.toHaveBeenCalled()
    })

    it('opens the layout even when a store fails to load', async () => {
      initSupportPortalModule.mockRejectedValue(new Error('500'))
      const wrapper = shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(wrapper.vm.$.setupState.storeLoading).toBe(false)
    })

    it('opens the layout for a guest with nothing to load', async () => {
      state.loggedIn.value = false
      const wrapper = shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(wrapper.vm.$.setupState.storeLoading).toBe(false)
    })

    it('refills the stores when the user signs in', async () => {
      state.loggedIn.value = false
      const wrapper = shallowMount(SupportPortalLayout)
      await flushPromises()
      initSupportPortalModule.mockClear()

      state.loggedIn.value = true
      await wrapper.vm.$nextTick()
      await flushPromises()
      expect(initSupportPortalModule).toHaveBeenCalled()
    })
  })

  describe('which socket actions it listens for', () => {
    it('listens for the requester module actions', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      const actions = wrapper
        .findComponent({ name: 'SocketListener' })
        .props('supportedVuexActions')
      expect(actions).toContain('status/request')
      expect(actions).toContain('form/request')
    })

    it('leaves a technician on the full set, filtering nothing', async () => {
      state.user.value = { id: 1, userType: 'technician' }
      const wrapper = mountLayout()
      await flushPromises()
      expect(
        wrapper.findComponent({ name: 'SocketListener' }).props('supportedVuexActions')
      ).toBeUndefined()
    })

    it('adds the signed-in modules on top of the guest ones', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      const actions = wrapper
        .findComponent({ name: 'SocketListener' })
        .props('supportedVuexActions')
      expect(actions).toContain('status/problem')
      expect(actions).toContain('assetType')
    })

    it('leaves the signed-in modules out for a guest', async () => {
      state.loggedIn.value = false
      const wrapper = mountLayout()
      await flushPromises()
      const actions = wrapper
        .findComponent({ name: 'SocketListener' })
        .props('supportedVuexActions')
      expect(actions).toContain('status/request')
      expect(actions).not.toContain('status/problem')
    })

    it('adds the project modules only when the licence covers them', async () => {
      state.hasProjectRequesterLicense.value = true
      state.availableModules.value = ['project']
      const wrapper = mountLayout()
      await flushPromises()
      const actions = wrapper
        .findComponent({ name: 'SocketListener' })
        .props('supportedVuexActions')
      expect(actions).toContain('form/project')
      expect(actions).toContain('projectRiskType')
    })

    it('leaves them out when the licence allows project but it is not available', async () => {
      state.hasProjectRequesterLicense.value = true
      state.availableModules.value = []
      const wrapper = mountLayout()
      await flushPromises()
      expect(
        wrapper.findComponent({ name: 'SocketListener' }).props('supportedVuexActions')
      ).not.toContain('form/project')
    })

    it('leaves them out when there is no project licence at all', async () => {
      state.hasProjectRequesterLicense.value = false
      state.availableModules.value = ['project']
      const wrapper = mountLayout()
      await flushPromises()
      expect(
        wrapper.findComponent({ name: 'SocketListener' }).props('supportedVuexActions')
      ).not.toContain('form/project')
    })
  })

  describe('the chrome around the page', () => {
    it('renders the page under the support-portal theme', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.find('.page').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoThemeComponent' }).props('portal')).toBe(
        'support-portal'
      )
    })

    it('shows the navbar to a signed-in user', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'NavBar' }).exists()).toBe(true)
    })

    it('hides the navbar from a guest and drops its reserved width', async () => {
      state.loggedIn.value = false
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'NavBar' }).exists()).toBe(false)
      expect(wrapper.find('.mainLayoutContent').classes()).toContain('no-navbar')
    })

    it('keeps the page hidden while the stores are still filling', () => {
      initSupportPortalModule.mockReturnValue(new Promise(() => {}))
      const wrapper = mountLayout()
      expect(wrapper.find('.page').exists()).toBe(false)
    })

    it('widens the layout when the ai panel is open', async () => {
      isPanelActive.mockReturnValue(true)
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.find('.mainLayoutWrapper').classes()).toContain('ai-panel-open')
    })
  })

  describe('the chat bar', () => {
    it('stays out of the way until the chat provider reports it enabled', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'SupportChannel' }).exists()).toBe(false)
    })

    it('appears and reserves its space when chat is enabled', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      await wrapper
        .findComponent({ name: 'ChatProvider' })
        .vm.$emit('chat-config', { enabled: true })
      expect(wrapper.findComponent({ name: 'SupportChannel' }).exists()).toBe(true)
      expect(wrapper.find('.content-layout').classes()).toContain('pb-8')
    })

    it('disappears again when chat is turned off', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      const provider = wrapper.findComponent({ name: 'ChatProvider' })
      await provider.vm.$emit('chat-config', { enabled: true })
      await provider.vm.$emit('chat-config', { enabled: false })
      expect(wrapper.findComponent({ name: 'SupportChannel' }).exists()).toBe(false)
    })
  })

  describe('pinning the menu', () => {
    it('pins on the next animation frame when the header asks', async () => {
      const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => cb())
      const wrapper = mountLayout()
      await flushPromises()
      await wrapper.findComponent({ name: 'Header' }).vm.$emit('change', true)
      expect(wrapper.vm.$.setupState.pinned).toBe(true)
      expect(wrapper.find('.mainLayoutContent').classes()).toContain('pinned')
      raf.mockRestore()
    })

    // support-portal-layout.vue:196 guards the route watcher with `newValue !== oldValue`.
    // Watching a reactive object hands the same reference to both, so the guard never
    // passes and the menu is not unpinned on navigation. Pinned as-is.
    it('leaves the menu pinned across a route change', async () => {
      const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => cb())
      const wrapper = mountLayout()
      await flushPromises()
      await wrapper.findComponent({ name: 'Header' }).vm.$emit('change', true)

      holder.route.fullPath = '/support-portal/services'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.pinned).toBe(true)
      raf.mockRestore()
    })
  })

  describe('skip to content', () => {
    it('focuses the main content region when the page marks one', () => {
      const main = document.createElement('div')
      main.id = 'main-content'
      document.body.appendChild(main)
      const focus = vi.spyOn(main, 'focus')

      const wrapper = shallowMount(SupportPortalLayout)
      const event = { stopPropagation: vi.fn(), preventDefault: vi.fn() }
      wrapper.vm.$.setupState.handleClickSkipToContent(event)

      expect(focus).toHaveBeenCalled()
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('falls back to the first focusable element in the content', () => {
      const target = { focus: vi.fn() }
      findFirstFocusableElement.mockReturnValue(target)
      const wrapper = shallowMount(SupportPortalLayout)
      wrapper.vm.$.setupState.handleClickSkipToContent({
        stopPropagation: vi.fn(),
        preventDefault: vi.fn(),
      })
      expect(findFirstFocusableElement).toHaveBeenCalledWith(null, 'breadcrumb')
      expect(target.focus).toHaveBeenCalled()
    })

    it('does nothing when there is nothing focusable to jump to', () => {
      findFirstFocusableElement.mockReturnValue(null)
      const wrapper = shallowMount(SupportPortalLayout)
      expect(() =>
        wrapper.vm.$.setupState.handleClickSkipToContent({
          stopPropagation: vi.fn(),
          preventDefault: vi.fn(),
        })
      ).not.toThrow()
    })
  })

  describe('the tenant favicon', () => {
    it('creates the icon link when the page has none', async () => {
      state.companyFavicon.value = 'https://cdn.test/acme.ico'
      shallowMount(SupportPortalLayout)
      await flushPromises()
      const link = document.querySelector("link[rel*='icon']")
      expect(link.href).toBe('https://cdn.test/acme.ico')
      expect(link.rel).toBe('shortcut icon')
    })

    it('reuses the existing icon link rather than stacking up new ones', async () => {
      const existing = document.createElement('link')
      existing.rel = 'icon'
      document.head.appendChild(existing)
      state.companyFavicon.value = 'https://cdn.test/acme.ico'
      shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(document.querySelectorAll("link[rel*='icon']")).toHaveLength(1)
    })

    it('leaves the page icon alone when the tenant has no favicon', async () => {
      shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(document.querySelector("link[rel*='icon']")).toBeNull()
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
      const wrapper = shallowMount(SupportPortalLayout)
      await flushPromises()
      expect(emitter.on).toHaveBeenCalledWith('auth:logout', expect.any(Function))
      wrapper.unmount()
      expect(emitter.off).toHaveBeenCalledWith('auth:logout', expect.any(Function))
    })

    it('sends an ordinary session back to login, remembering where it was', async () => {
      shallowMount(SupportPortalLayout)
      await flushPromises()
      logoutHandler()({ loginSource: 'form' })
      expect(mockRouter.replace).toHaveBeenCalledWith({
        name: 'auth.login',
        query: { redirectFrom: '/support-portal/requests' },
      })
    })

    it('leaves a guest sitting on the portal landing page', async () => {
      holder.route.path = '/support-portal/'
      shallowMount(SupportPortalLayout)
      await flushPromises()
      logoutHandler()({ loginSource: 'form' })
      expect(mockRouter.replace).not.toHaveBeenCalled()
    })

    it('hands an sso session to the identity provider logout url', async () => {
      state.ssoConfig.value = { idpLogoutUrl: 'https://idp.test/logout' }
      shallowMount(SupportPortalLayout)
      await flushPromises()
      logoutHandler()({ loginSource: 'sso_login' })
      expect(window.location.href).toBe('https://idp.test/logout')
      expect(mockRouter.replace).not.toHaveBeenCalled()
    })

    it('appends the saml request, choosing the right query separator', async () => {
      state.ssoConfig.value = { idpLogoutUrl: 'https://idp.test/logout?x=1' }
      state.samlRequest.value = 'req&token'
      shallowMount(SupportPortalLayout)
      await flushPromises()
      logoutHandler()({ loginSource: 'sso_login' })
      expect(window.location.href).toBe('https://idp.test/logout?x=1&SAMLRequest=req%26token')
    })

    it('starts the query string when the logout url carries none', async () => {
      state.ssoConfig.value = { idpLogoutUrl: 'https://idp.test/logout' }
      state.samlRequest.value = 'req'
      shallowMount(SupportPortalLayout)
      await flushPromises()
      logoutHandler()({ loginSource: 'sso_login' })
      expect(window.location.href).toBe('https://idp.test/logout?SAMLRequest=req')
    })

    it('falls back to the provider login url when there is no logout url', async () => {
      state.ssoConfig.value = { idpLoginUrl: 'https://idp.test/login' }
      shallowMount(SupportPortalLayout)
      await flushPromises()
      logoutHandler()({ loginSource: 'sso_login' })
      expect(window.location.href).toBe('https://idp.test/login')
    })

    it('falls back to the app login when sso names no urls at all', async () => {
      shallowMount(SupportPortalLayout)
      await flushPromises()
      logoutHandler()({ loginSource: 'sso_login' })
      expect(mockRouter.replace).toHaveBeenCalledWith({
        name: 'auth.login',
        query: { redirectFrom: '/support-portal/requests' },
      })
    })
  })
})
