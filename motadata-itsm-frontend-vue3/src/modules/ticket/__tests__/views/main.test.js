import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// Hoisted mutable mocks
const mockRoute = vi.hoisted(() => ({
  params: { ticketType: 'request' },
  query: {},
  meta: {},
  name: 'ticket-list',
  fullPath: '/t/request',
}))

const mockAvailableModules = vi.hoisted(() => ({ value: ['request', 'problem', 'change', 'release'] }))
const mockMyAllowedModules = vi.hoisted(() => ({ value: ['request', 'problem', 'change', 'release'] }))
const mockDestroyPage = vi.hoisted(() => vi.fn())
const mockInitTicketModule = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

// Mock vue-router
const mockPush = vi.hoisted(() => vi.fn())
const mockReplace = vi.hoisted(() => vi.fn())
const mockOnBeforeRouteLeave = vi.hoisted(() => vi.fn())
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn(), currentRoute: { value: mockRoute } }),
  useRoute: () => mockRoute,
  onBeforeRouteLeave: mockOnBeforeRouteLeave,
  RouterView: { template: '<div />' },
}))

// Mock constants
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

// Mock state helpers
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: mockAvailableModules }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: mockMyAllowedModules }),
  usePreferenceMethods: () => ({ fetchTenantPreferences: vi.fn() }),
}))

vi.mock('@state/page/helpers', () => ({
  usePageMethods: () => ({ destroyPage: mockDestroyPage }),
}))

vi.mock('../../composables/useInitTicketModule', () => ({
  useInitTicketModule: () => mockInitTicketModule,
}))

vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: {
    name: 'FormRulesProvider',
    template: '<div><slot /></div>',
    props: ['moduleName'],
  },
}))

import MainView from '../../views/main.vue'

describe('main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.params = { ticketType: 'request' }
    mockRoute.name = 'ticket-list'
    mockRoute.fullPath = '/t/request'
    mockAvailableModules.value = ['request', 'problem', 'change', 'release']
    mockMyAllowedModules.value = ['request', 'problem', 'change', 'release']
  })

  const mountMain = (options = {}) =>
    shallowMount(MainView, {
      global: {
        mocks: {
          $route: mockRoute,
          $router: { push: mockPush, replace: mockReplace },
        },
        stubs: {
          FormRulesProvider: { template: '<div><slot /></div>' },
          RouterView: { template: '<div />' },
        },
        ...options.global,
      },
      ...options,
    })

  it('renders without errors', () => {
    const wrapper = mountMain()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls initTicketModule on mount for a valid module', async () => {
    mockRoute.params = { ticketType: 'request' }
    mountMain()
    await nextTick()
    expect(mockInitTicketModule).toHaveBeenCalledWith('request')
  })

  it('redirects to 404 for an invalid ticketType', async () => {
    mockRoute.params = { ticketType: 'invalid-type' }
    mountMain()
    await nextTick()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    expect(mockInitTicketModule).not.toHaveBeenCalled()
  })

  it('redirects to 404 when ticketType is missing', async () => {
    mockRoute.params = {}
    mountMain()
    await nextTick()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to upgrade-plan when module is not licensed', async () => {
    mockAvailableModules.value = ['problem', 'change', 'release']
    mockRoute.params = { ticketType: 'request' }
    mountMain()
    await nextTick()
    expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('redirects to 404 when module is not allowed for user', async () => {
    mockMyAllowedModules.value = ['problem', 'change', 'release']
    mockRoute.params = { ticketType: 'request' }
    mountMain()
    await nextTick()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('skips permission checks for feedback routes', async () => {
    mockRoute.name = 'feedback-page'
    mockRoute.params = { ticketType: 'request' }
    mountMain()
    await nextTick()
    expect(mockReplace).not.toHaveBeenCalled()
    expect(mockInitTicketModule).not.toHaveBeenCalled()
  })

  it('registers onBeforeRouteLeave callback', () => {
    mountMain()
    expect(mockOnBeforeRouteLeave).toHaveBeenCalled()
  })
})
