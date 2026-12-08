import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: vi.fn((name, opts) => ({ name, ...opts })),
    getModuleRoute: vi.fn((mod, name, opts) => ({ name: `${mod}.${name}`, ...opts })),
  }),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({ quals: [] })),
  transformSearchCriteriaForServer: vi.fn(() => ({
    paramName: 'approverStatus',
    value: 'pending',
  })),
}))

vi.mock('@modules/my-approval/my-approval-api', () => ({
  getMyApprovalsApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Approval 1', module: 'request' },
        { id: 2, name: 'Approval 2', module: 'change' },
        { id: 3, name: 'Approval 3', module: 'asset' },
      ],
      total: 3,
    })
  ),
}))

vi.mock('@components/approval/approval-api', () => ({
  getApprovalSettingApi: vi.fn(() =>
    Promise.resolve({ canApprove: true, canReject: true, canReferBack: false })
  ),
}))

vi.mock('@constants', () => ({
  default: { APPROVAL: 'approval' },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: vi.fn((v) => JSON.parse(JSON.stringify(v))),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import PendingApprovals from '../pending-approvals.vue'
import { getMyApprovalsApi } from '@modules/my-approval/my-approval-api'
import { getApprovalSettingApi } from '@components/approval/approval-api'

const stubs = {
  FlotoLink: true,
  FlotoNoData: true,
  PendignApprovalItem: true,
  MDivider: true,
  MIcon: true,
}

function mountComponent() {
  return shallowMount(PendingApprovals, { global: { stubs } })
}

describe('PendingApprovals', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('component name is PendignApprovals', () => {
    expect(mountComponent().vm.$options.name).toBe('PendignApprovals')
  })

  it('pendignApprovals starts as empty array', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.pendignApprovals).toEqual([])
  })

  it('total starts as 0', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.total).toBe(0)
  })

  it('approvalSettings starts as empty object', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.approvalSettings).toEqual({})
  })

  it('calls getMyApprovalsApi on mount', async () => {
    mountComponent()
    await nextTick()
    expect(getMyApprovalsApi).toHaveBeenCalled()
  })

  it('calls getApprovalSettingApi on mount', async () => {
    mountComponent()
    await nextTick()
    expect(getApprovalSettingApi).toHaveBeenCalled()
  })

  it('availablePendingApprovals computed slices to max 3 items', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    expect(wrapper.vm.availablePendingApprovals).toHaveLength(3)
  })

  it('total is set after API resolves', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    expect(wrapper.vm.total).toBe(3)
  })

  it('approvalSettings is set after getApprovalSettingApi resolves', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    expect(wrapper.vm.approvalSettings).toEqual({
      canApprove: true,
      canReject: true,
      canReferBack: false,
    })
  })

  it('shows FlotoNoData when availablePendingApprovals is empty', () => {
    const wrapper = mountComponent()
    // Before API resolves, list is empty
    expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
  })

  it('getMyOpenPendignApprovals is callable after mount', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.getMyOpenPendignApprovals).toBe('function')
  })

  it('availablePendingApprovals is at most 3 even with more items', async () => {
    getMyApprovalsApi.mockResolvedValueOnce({
      items: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }],
      total: 5,
    })
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    expect(wrapper.vm.availablePendingApprovals.length).toBeLessThanOrEqual(3)
  })
})
