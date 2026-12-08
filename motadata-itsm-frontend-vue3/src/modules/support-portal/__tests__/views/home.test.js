import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()

const mockLoggedIn = vi.hoisted(() => ({ value: true }))
const mockGuestUserLandingPage = vi.hoisted(() => ({ value: 'login_page' }))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: mockLoggedIn,
    user: { value: { id: 1, name: 'Test' } },
  }),
}))
vi.mock('@state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    guestUserLandingPage: mockGuestUserLandingPage,
    branding: { greetingMessage: 'Welcome' },
    supportPortalBackground: { value: null },
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

import HomePage from '../../views/home.vue'

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    mockLoggedIn.value = true
    mockGuestUserLandingPage.value = 'login_page'
  })

  const mountComponent = (options = {}) => {
    return shallowMount(HomePage, {
      global: {
        plugins: [createPinia()],
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(HomePage.name || HomePage.__name).toBe('HomePage')
  })

  it('renders loading text', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('Loading...')
  })

  it('calls router.replace on mount', () => {
    mountComponent()
    expect(mockReplace).toHaveBeenCalledWith({ name: 'support-portal' })
  })

  it('redirects to support-portal when loggedIn is true', () => {
    mockLoggedIn.value = true
    mountComponent()
    expect(mockReplace).toHaveBeenCalledWith({ name: 'support-portal' })
  })

  describe('guest user branch', () => {
    it('redirects to login when loggedIn is false and guestUserLandingPage is login_page', () => {
      mockLoggedIn.value = false
      mockGuestUserLandingPage.value = 'login_page'
      mountComponent()
      expect(mockReplace).toHaveBeenCalledWith({ name: 'auth.login' })
    })

    it('redirects to support-portal when loggedIn is false and guestUserLandingPage is not login_page', () => {
      mockLoggedIn.value = false
      mockGuestUserLandingPage.value = 'landing_page'
      mountComponent()
      expect(mockReplace).toHaveBeenCalledWith({ name: 'support-portal' })
    })
  })

  describe('guestUserLandingPageRoute computed', () => {
    it('returns support-portal route when logged in regardless of guestUserLandingPage', () => {
      mockLoggedIn.value = true
      mockGuestUserLandingPage.value = 'login_page'
      const wrapper = mountComponent()
      expect(wrapper.vm.guestUserLandingPageRoute).toEqual({ name: 'support-portal' })
    })

    it('returns auth.login route when not logged in and setting is login_page', () => {
      mockLoggedIn.value = false
      mockGuestUserLandingPage.value = 'login_page'
      const wrapper = mountComponent()
      expect(wrapper.vm.guestUserLandingPageRoute).toEqual({ name: 'auth.login' })
    })

    it('returns support-portal route when not logged in and setting is not login_page', () => {
      mockLoggedIn.value = false
      mockGuestUserLandingPage.value = 'support_portal'
      const wrapper = mountComponent()
      expect(wrapper.vm.guestUserLandingPageRoute).toEqual({ name: 'support-portal' })
    })
  })
})
