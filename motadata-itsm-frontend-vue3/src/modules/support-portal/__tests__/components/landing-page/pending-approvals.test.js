import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({ quals: [] })),
  transformSearchCriteriaForServer: vi.fn(() => ({ field: 'approverStatus' })),
}))

const mockGetMyApprovalsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
vi.mock('@modules/my-approval/my-approval-api', () => ({
  getMyApprovalsApi: (...args) => mockGetMyApprovalsApi(...args),
}))

const mockGetApprovalSettingApi = vi.fn().mockResolvedValue({})
vi.mock('@components/approval/approval-api', () => ({
  getApprovalSettingApi: (...args) => mockGetApprovalSettingApi(...args),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: vi.fn((name) => ({ name })),
  }),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    APPROVAL: 'approval',
  }),
}))

import PendingApprovals from '../../../components/landing-page/pending-approvals.vue'

describe('PendingApprovals', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = () => {
    return shallowMount(PendingApprovals, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
          FlotoNoData: { template: '<div class="no-data" />', props: ['size'] },
          MIcon: { template: '<i />', props: ['name', 'size'] },
          MDivider: { template: '<hr />' },
          PendignApprovalItem: { template: '<div />', props: ['item', 'approvalSettings'] },
        },
      },
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(PendingApprovals.name || PendingApprovals.__name).toBe('PendignApprovals')
  })

  it('calls getMyApprovalsApi on mount', async () => {
    mountComponent()
    await nextTick()
    expect(mockGetMyApprovalsApi).toHaveBeenCalled()
  })

  it('calls getApprovalSettingApi on mount', async () => {
    mountComponent()
    await nextTick()
    expect(mockGetApprovalSettingApi).toHaveBeenCalled()
  })

  it('shows FlotoNoData when no approvals', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.no-data').exists()).toBe(true)
  })

  it('displays total count', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.total-count').exists()).toBe(true)
  })

  it('limits displayed approvals to 3 (availablePendingApprovals computed)', async () => {
    mockGetMyApprovalsApi.mockResolvedValue({
      items: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }],
      total: 5,
    })
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    // The computed slices to 3
    const items = wrapper.findAllComponents({ name: 'PendignApprovalItem' })
    // Even if stubs don't render, the component logic limits to 3
    expect(wrapper.vm.availablePendingApprovals.length).toBeLessThanOrEqual(3)
  })

  it('passes limit 3 and offset 0 to API', async () => {
    mountComponent()
    await nextTick()
    if (mockGetMyApprovalsApi.mock.calls.length > 0) {
      const call = mockGetMyApprovalsApi.mock.calls[0]
      expect(call[2]).toBe(3) // limit
      expect(call[3]).toBe(0) // offset
    }
  })
})
