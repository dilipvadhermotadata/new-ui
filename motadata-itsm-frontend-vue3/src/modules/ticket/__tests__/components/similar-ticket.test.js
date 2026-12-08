import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))
vi.mock('@/state/auth/authStore', () => ({ useAuthStore: () => ({}) }))
vi.mock('@components/similarity-tab/similarity-api', () => ({
  getSimilarTicketOnCreateApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import SimilarTicket from '../../components/similar-ticket.vue'

describe('similar-ticket.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mount = (props = {}) =>
    shallowMount(SimilarTicket, {
      props: { moduleName: 'request', embeddingParametersRequestedData: {}, ...props },
      global: { stubs: { ResourceListTitle: { template: '<div />' } } },
    })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    expect(mount().props('moduleName')).toBe('request')
  })

  it('has columns computed with name key', () => {
    const wrapper = mount()
    expect(wrapper.vm.columns).toEqual([{ name: '', key: 'name', resizable: false }])
  })

  it('has a fetchSimilarTicketFn method', () => {
    expect(typeof mount().vm.fetchSimilarTicketFn).toBe('function')
  })

  it('renders a MRow layout wrapper', () => {
    expect(mount().find('.stub-MRow').exists()).toBe(true)
  })
})
