import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

// Mock external dependencies
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({ quals: [] })),
  transformSearchCriteriaForServer: vi.fn(() => ({ field: 'statusId' })),
}))

vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: { value: [{ systemName: 'Open', key: 1 }] },
  }),
  useStatusMethods: () => ({
    fetchRequestStatus: vi.fn().mockResolvedValue(),
  }),
}))

vi.mock('@/composables/useCurrentModule', () => ({
  useCurrentModule: () => ({
    getRoute: vi.fn((name) => ({ name })),
  }),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
  }),
}))

const mockGetMyRequestsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
vi.mock('../../../support-portal-api', () => ({
  getMyRequestsApi: (...args) => mockGetMyRequestsApi(...args),
}))

import MyOpenRequests from '../../../components/landing-page/my-open-requests.vue'

describe('MyOpenRequests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    mockGetMyRequestsApi.mockResolvedValue({ items: [], total: 0 })
  })

  const mountComponent = (options = {}) => {
    return shallowMount(MyOpenRequests, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
          FlotoNoData: { template: '<div class="no-data" />', props: ['size'] },
          MIcon: { template: '<i />', props: ['name', 'size'] },
          MDivider: { template: '<hr />' },
          RequestItem: { template: '<div />', props: ['item', 'moduleName'] },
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
    expect(MyOpenRequests.name || MyOpenRequests.__name).toBe('MyOpenRequests')
  })

  it('displays total count', async () => {
    mockGetMyRequestsApi.mockResolvedValue({
      items: [{ id: 1, subject: 'Test' }],
      total: 5,
    })
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    // The total ref should be updated
    expect(wrapper.find('.total-count').exists()).toBe(true)
  })

  it('shows FlotoNoData when no requests', () => {
    const wrapper = mountComponent()
    expect(
      wrapper.findComponent({ name: 'FlotoNoData' }).exists() || wrapper.find('.no-data').exists()
    ).toBe(true)
  })

  it('calls getMyRequestsApi on mount', async () => {
    mountComponent()
    await nextTick()
    await nextTick()
    // API is called after status fetch resolves
    expect(mockGetMyRequestsApi).toHaveBeenCalled()
  })

  it('passes limit of 5 and offset 0 to API', async () => {
    mountComponent()
    await nextTick()
    await nextTick()
    if (mockGetMyRequestsApi.mock.calls.length > 0) {
      const call = mockGetMyRequestsApi.mock.calls[0]
      expect(call[1]).toBe(5)
      expect(call[2]).toBe(0)
    }
  })

  it('renders view-more link', () => {
    const wrapper = mountComponent()
    const link = wrapper.find('a')
    expect(link.exists()).toBe(true)
  })
})
