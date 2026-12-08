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
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { template: '<div><slot /></div>', props: ['moduleName'] },
}))
vi.mock('../../views/request-detail.vue', () => ({
  default: { template: '<div class="detail-view" />' },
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

import RequestView from '../../views/request-view.vue'

describe('RequestView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(RequestView, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FormRulesProvider: { template: '<div><slot /></div>', props: ['moduleName'] },
          DetailView: { template: '<div class="detail-view" />' },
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
    expect(RequestView.name || RequestView.__name).toBe('RequestView')
  })
})
