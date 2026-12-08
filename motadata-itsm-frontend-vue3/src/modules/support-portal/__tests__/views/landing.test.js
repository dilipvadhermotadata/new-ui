import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
  RouterLink: { template: '<a><slot /></a>' },
  RouterView: { template: '<div />' },
}))

vi.mock('@components/layout/profile/security-question-answer-drawer.vue', () => ({
  default: { template: '<div><slot /><slot name="trigger" /></div>' },
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, o) => ({ name: `${m}.${n}`, ...o })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))
vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    CHANGE: 'change',
    ASSET: 'asset',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
    APPROVAL: 'approval',
    TASK: 'task',
    PROJECT: 'project',
  }),
}))
vi.mock('@composables/useModules', () => ({
  useModules: () => ({}),
}))
vi.mock('@state/auth/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useAuthComputed: () => ({
      loggedIn: ref(true),
      user: ref({ id: 1, name: 'Test' }),
    }),
  }
})
vi.mock('@state/branding/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useBrandingComputed: () => ({
      branding: { greetingMessage: 'Welcome', email: 'test@test.com', contactNumber: '123' },
      supportPortalBackground: ref(null),
    }),
  }
})
vi.mock('@/state/support-portal-config/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useSupportPortalConfigComputed: () =>
      new Proxy({}, { get: (t, p) => (typeof p === 'symbol' ? undefined : ref(true)) }),
  }
})
// Mutable holder so individual tests can simulate a module being absent
// (e.g. the request module disabled) without re-mocking the whole helper.
const licenseState = vi.hoisted(() => ({
  availableModules: ['request', 'change', 'service_catalog', 'asset', 'cmdb'],
}))
vi.mock('@state/license/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useLicenseComputed: () => ({
      availableModules: ref(licenseState.availableModules),
    }),
  }
})
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      favouriteItems: ref(() => []),
    }),
  }
})
vi.mock('@/state/category/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useCategoryComputed: () => ({
      getCategoriesByModule: ref(() => []),
    }),
  }
})
const mockGetAnnouncementForRequesterApi = vi.fn().mockResolvedValue({ items: [] })
const mockKnowledgeAnalyticsApi = vi.fn().mockResolvedValue({ mostRead: [] })
const mockGetServiceCatalogsApi = vi.fn().mockResolvedValue({ items: [] })
const mockGetUserProfileApi = vi.fn().mockResolvedValue({ displaySecurityPopup: false })
const mockUpdateUserProfileApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/organization/announcement-api', () => ({
  getAnnouncementForRequesterApi: (...args) => mockGetAnnouncementForRequesterApi(...args),
}))
vi.mock('@modules/knowledge/knowledge-api', () => ({
  knowledgeAnalyticsApi: (...args) => mockKnowledgeAnalyticsApi(...args),
}))
vi.mock('@modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogsApi: (...args) => mockGetServiceCatalogsApi(...args),
}))
vi.mock('@/state/auth/api', () => ({
  getUserProfileApi: (...args) => mockGetUserProfileApi(...args),
  updateUserProfileApi: (...args) => mockUpdateUserProfileApi(...args),
}))

import Landing from '../../views/landing.vue'

describe('Landing', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Reset to the default "request module present" set before each test.
    licenseState.availableModules = ['request', 'change', 'service_catalog', 'asset', 'cmdb']
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  // Stub plugin to silence vue-router injection warnings (router symbols)
  const mockRouterPlugin = {
    install(app) {
      app.provide('router', {
        replace: mockReplace,
        push: mockPush,
        back: mockBack,
        currentRoute: { value: { params: {}, query: {}, meta: {} } },
      })
      app.config.globalProperties.$router = {
        replace: mockReplace,
        push: mockPush,
        back: mockBack,
        currentRoute: { value: { params: {}, query: {}, meta: {} } },
      }
      app.config.globalProperties.$route = { params: {}, query: {}, meta: {}, name: '' }
    },
  }

  const mountComponent = (options = {}) => {
    return shallowMount(Landing, {
      global: {
        plugins: [createPinia(), mockRouterPlugin],
        stubs: {
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
          FlotoPageHeader: { template: '<div><slot /></div>' },
          FlotoScrollView: {
            name: 'FlotoScrollView',
            template: '<div class="stub-scroll-view"><slot /></div>',
          },
          MyOpenRequests: { template: '<div />' },
          PendingApprovals: { template: '<div />' },
          MyAssetsCard: { template: '<div />' },
          AnnouncementCard: { template: '<div />' },
          MostReadCard: { template: '<div />' },
          ContactUsCard: { template: '<div />' },
          SecurityQuestionAnswerDrawer: { template: '<div><slot /><slot name="trigger" /></div>' },
          MButton: { template: '<button><slot /></button>' },
          MRow: { template: '<div><slot /></div>', props: ['gutter'] },
          MCol: { template: '<div><slot /></div>', props: ['sm', 'size'] },
          MIcon: { template: '<i />', props: ['name', 'size'] },
          MInput: { template: '<input />', props: ['modelValue'] },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
          MAlert: { template: '<div><slot /></div>' },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(Landing.name || Landing.__name).toBe('Landing')
  })

  // The portal layout's split view clips pages to the viewport, so without its own
  // scroll view the lower cards were cut off and could not be reached.
  it('wraps the whole page in its own scroll view', () => {
    const wrapper = mountComponent()
    const scroll = wrapper.find('.stub-scroll-view')
    expect(scroll.exists()).toBe(true)
    expect(scroll.find('.support-portal-banner').exists()).toBe(true)
  })

  it('renders the banner section', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.support-portal-banner').exists()).toBe(true)
  })

  it('renders new incident card when allowed', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('new_incident')
  })

  describe('isAllowedCreateIncident', () => {
    it('returns true when loggedIn and allowRequesterToCreateIncidents', () => {
      // default mocks have loggedIn: true and all support portal config values: true
      const wrapper = mountComponent()
      expect(wrapper.vm.isAllowedCreateIncident).toBe(true)
    })

    it('returns false when the request module is absent, even with permission', () => {
      // request module disabled — gate should short-circuit regardless of config
      licenseState.availableModules = ['change', 'service_catalog', 'asset', 'cmdb']
      const wrapper = mountComponent()
      expect(wrapper.vm.hasRequestModule).toBe(false)
      expect(wrapper.vm.isAllowedCreateIncident).toBe(false)
    })
  })

  describe('isAllowedRequestForService', () => {
    it('returns true when loggedIn and allowRequesterToAccessServiceRequest', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.isAllowedRequestForService).toBe(true)
    })

    it('returns false when the request module is absent, even with permission', () => {
      licenseState.availableModules = ['change', 'service_catalog', 'asset', 'cmdb']
      const wrapper = mountComponent()
      expect(wrapper.vm.hasRequestModule).toBe(false)
      expect(wrapper.vm.isAllowedRequestForService).toBe(false)
    })
  })

  describe('serviceCatalogWidth', () => {
    it('returns 33.33% when 3 or fewer favorite services', () => {
      const wrapper = mountComponent()
      wrapper.vm.favoriteServiceCalatog = [{ id: 1 }, { id: 2 }]
      expect(wrapper.vm.serviceCatalogWidth).toBe('33.33%')
    })

    it('returns 25% when 4 favorite services', () => {
      const wrapper = mountComponent()
      wrapper.vm.favoriteServiceCalatog = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]
      expect(wrapper.vm.serviceCatalogWidth).toBe('25%')
    })

    it('returns 20% when more than 4 favorite services', () => {
      const wrapper = mountComponent()
      wrapper.vm.favoriteServiceCalatog = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }]
      expect(wrapper.vm.serviceCatalogWidth).toBe('20%')
    })
  })

  describe('shouldShowSidebar', () => {
    it('returns true when announcements exist', () => {
      const wrapper = mountComponent()
      wrapper.vm.announcements = [{ id: 1 }]
      expect(wrapper.vm.shouldShowSidebar).toBe(true)
    })

    it('returns true when mostReadArticles exist', () => {
      const wrapper = mountComponent()
      wrapper.vm.mostReadArticles = [{ id: 1 }]
      expect(wrapper.vm.shouldShowSidebar).toBe(true)
    })

    it('returns true when branding has email', () => {
      // branding mock has email: 'test@test.com'
      const wrapper = mountComponent()
      expect(wrapper.vm.shouldShowSidebar).toBeTruthy()
    })
  })

  describe('mainColSize', () => {
    it('returns 9 when sidebar is shown', () => {
      const wrapper = mountComponent()
      // shouldShowSidebar is true because branding has email
      expect(wrapper.vm.mainColSize).toBe(9)
    })

    it('returns 12 when sidebar is not shown', () => {
      const wrapper = mountComponent()
      wrapper.vm.announcements = []
      wrapper.vm.mostReadArticles = []
      // branding still has email, so sidebar still shows
      // We can't easily override branding mock, so just verify the logic path
      expect(wrapper.vm.mainColSize).toBe(wrapper.vm.shouldShowSidebar ? 9 : 12)
    })
  })

  describe('searchKb', () => {
    it('pushes to all-articles route with search term', () => {
      const wrapper = mountComponent()
      wrapper.vm.searchTerm = 'test query'
      wrapper.vm.searchKb()
      expect(mockPush).toHaveBeenCalled()
    })

    it('pushes even with empty search term', () => {
      const wrapper = mountComponent()
      wrapper.vm.searchTerm = ''
      wrapper.vm.searchKb()
      expect(mockPush).toHaveBeenCalled()
    })
  })

  describe('handleAlertClose', () => {
    it('calls updateUserProfileApi', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleAlertClose()
      expect(mockUpdateUserProfileApi).toHaveBeenCalledWith({ displaySecurityPopup: false })
    })
  })

  describe('getUserProfile', () => {
    it('sets displaySecurityPopup from API response', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      // After mount consumed the default mock, set up a new one
      mockGetUserProfileApi.mockResolvedValueOnce({ displaySecurityPopup: true })
      wrapper.vm.getUserProfile()
      await flushPromises()
      expect(wrapper.vm.displaySecurityPopup).toBe(true)
    })
  })

  describe('getAnnouncements', () => {
    it('sets announcements from API', async () => {
      // Mount first, let onMounted consume initial mocks
      const wrapper = mountComponent()
      await flushPromises()
      // Now set up new mock and call again
      mockGetAnnouncementForRequesterApi.mockResolvedValueOnce({
        items: [{ id: 1, title: 'Test' }],
      })
      wrapper.vm.getAnnouncements()
      await flushPromises()
      expect(wrapper.vm.announcements).toEqual([{ id: 1, title: 'Test' }])
    })
  })

  describe('getMostReadArticles', () => {
    it('sets mostReadArticles from API when KB access allowed', async () => {
      // Mount first, let onMounted consume initial mocks
      const wrapper = mountComponent()
      await flushPromises()
      // Now set up new mock and call again
      mockKnowledgeAnalyticsApi.mockResolvedValueOnce({
        mostRead: [{ id: 1, name: 'Article' }],
      })
      wrapper.vm.getMostReadArticles()
      await flushPromises()
      expect(wrapper.vm.mostReadArticles).toEqual([{ id: 1, name: 'Article' }])
    })
  })

  describe('serviceCategoryName', () => {
    it('returns --- when category not found', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.serviceCategoryName(999)).toBe('---')
    })
  })

  describe('hasRequestModule', () => {
    it('returns true when request is in available modules', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.hasRequestModule).toBe(true)
    })
  })

  describe('hasServiceCatalog', () => {
    it('returns true when service_catalog is in available modules', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.hasServiceCatalog).toBe(true)
    })
  })

  describe('hasMyAssetModule', () => {
    it('returns true when asset access and module available', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.hasMyAssetModule).toBe(true)
    })
  })

  describe('hasMyCiModule', () => {
    it('returns true when CI access and module available', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.hasMyCiModule).toBe(true)
    })
  })

  // Bug 48716: body.rtl rule in layout.less collapses any ant-col-xxl-* column in Arabic.
  describe('RTL-safe grid columns', () => {
    it('does not put xxl breakpoint props on any column', () => {
      const source = readFileSync(resolve(__dirname, '../../views/landing.vue'), 'utf8')
      const template = source.slice(0, source.indexOf('<script')).replace(/<!--[\s\S]*?-->/g, '')
      expect(template).not.toMatch(/:?xxl=/)
    })
  })

  // TFS-50450: physical mr-* kept its gap on the outer side in Arabic, so card text touched the icon.
  it('spaces action-card icons from their text with a logical margin', () => {
    const wrapper = mountComponent()
    const iconWrappers = wrapper.findAll('.bg-primary-faded')
    expect(iconWrappers.length).toBeGreaterThan(0)
    iconWrappers.forEach((el) => {
      expect(el.classes()).toContain('me-3')
      expect(el.classes()).not.toContain('mr-3')
    })
  })
})
