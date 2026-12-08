/**
 * Integration: Route Access Control
 * Tests permission flows: valid module → init, invalid → 404, unlicensed → upgrade-plan
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

const mockRoute = vi.hoisted(() => ({
  params: { ticketType: 'request' },
  query: {},
  meta: {},
  name: 'ticket',
  fullPath: '/t/request',
}))
const mockPush = vi.hoisted(() => vi.fn())
const mockReplace = vi.hoisted(() => vi.fn())
const mockAvailableModules = vi.hoisted(() => ({ value: ['request', 'problem', 'change', 'release'] }))
const mockMyAllowedModules = vi.hoisted(() => ({ value: ['request', 'problem', 'change', 'release'] }))
const mockInitTicketModule = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn(), currentRoute: { value: mockRoute } }),
  useRoute: () => mockRoute,
  onBeforeRouteLeave: vi.fn(),
  RouterView: { template: '<div />' },
}))
vi.mock('@constants', () => ({ default: { REQUEST: 'request', PROBLEM: 'problem', CHANGE: 'change', RELEASE: 'release' } }))
vi.mock('@state/license/helpers', () => ({ useLicenseComputed: () => ({ availableModules: mockAvailableModules }) }))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: mockMyAllowedModules }),
  usePreferenceMethods: () => ({ fetchTenantPreferences: vi.fn() }),
}))
vi.mock('@state/page/helpers', () => ({ usePageMethods: () => ({ destroyPage: vi.fn() }) }))
vi.mock('../../composables/useInitTicketModule', () => ({ useInitTicketModule: () => mockInitTicketModule }))
vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>', props: ['moduleName'] },
}))

import MainView from '../../views/main.vue'

describe('Integration: Route Access Control', () => {
  const mountMain = () => shallowMount(MainView, {
    global: {
      mocks: { $route: mockRoute, $router: { push: mockPush, replace: mockReplace } },
      stubs: { FormRulesProvider: { template: '<div><slot /></div>' }, RouterView: { template: '<div />' } },
    },
  })

  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.params = { ticketType: 'request' }
    mockRoute.name = 'ticket'
    mockAvailableModules.value = ['request', 'problem', 'change', 'release']
    mockMyAllowedModules.value = ['request', 'problem', 'change', 'release']
  })

  it('allows access and initializes module for valid ticketType "request"', async () => {
    mountMain()
    await nextTick()
    expect(mockReplace).not.toHaveBeenCalled()
    expect(mockInitTicketModule).toHaveBeenCalledWith('request')
  })

  it('allows access for "problem" module', async () => {
    mockRoute.params = { ticketType: 'problem' }
    mountMain()
    await nextTick()
    expect(mockInitTicketModule).toHaveBeenCalledWith('problem')
  })

  it('allows access for "change" module', async () => {
    mockRoute.params = { ticketType: 'change' }
    mountMain()
    await nextTick()
    expect(mockInitTicketModule).toHaveBeenCalledWith('change')
  })

  it('allows access for "release" module', async () => {
    mockRoute.params = { ticketType: 'release' }
    mountMain()
    await nextTick()
    expect(mockInitTicketModule).toHaveBeenCalledWith('release')
  })

  it('redirects to 404 for invalid ticketType', async () => {
    mockRoute.params = { ticketType: 'invalid' }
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
    mockAvailableModules.value = ['problem', 'change']
    mockRoute.params = { ticketType: 'request' }
    mountMain()
    await nextTick()
    expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('redirects to 404 when module is not in user allowed modules', async () => {
    mockMyAllowedModules.value = ['problem']
    mockRoute.params = { ticketType: 'request' }
    mountMain()
    await nextTick()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('skips all permission checks for feedback routes', async () => {
    mockRoute.name = 'ticket.feedback'
    mockRoute.params = { ticketType: 'request' }
    mountMain()
    await nextTick()
    expect(mockReplace).not.toHaveBeenCalled()
    expect(mockInitTicketModule).not.toHaveBeenCalled()
  })
})
