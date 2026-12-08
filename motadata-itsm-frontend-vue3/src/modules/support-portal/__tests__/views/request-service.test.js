import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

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
  useRoute: () => ({ params: { searchTerm: '' }, query: {}, meta: {}, name: '' }),
}))

vi.mock('@/modules/service-catalog/views/request-service.vue', () => ({
  default: { template: '<div class="request-service-page" />', props: ['backLink', 'createdLink'] },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: vi.fn((n, opts) => ({ name: n, ...opts })),
    getModuleRoute: vi.fn((m, n) => ({ name: `${m}.${n}` })),
  }),
}))

import RequestService from '../../views/request-service.vue'

describe('RequestService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(RequestService, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoFixedView: { template: '<div><slot /></div>' },
          RequestServicePage: {
            template: '<div class="request-service-page" />',
            props: ['backLink', 'createdLink'],
          },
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
    expect(RequestService.name || RequestService.__name).toBe('RequestService')
  })
})
