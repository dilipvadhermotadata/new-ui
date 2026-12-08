import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({ default: { DASHBOARD: 'dashboard' } }))
vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    endOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

const mockGetAdminAuditApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../../admin-audit-api', () => ({
  getAdminAuditApi: (...a) => mockGetAdminAuditApi(...a),
}))
vi.mock('../../admin-audit/admin-audit-list.vue', () => ({
  default: { template: '<div />', name: 'AdminAuditList' },
}))

import AdminAuditDrawer from '../../admin-audit/admin-audit-drawer.vue'

const listStub = {
  template: '<div />',
  setup() {
    return { refresh: vi.fn() }
  },
}

function mount(props = {}) {
  return shallowMount(AdminAuditDrawer, {
    props: { moduleName: 'request', resourceId: 42, ...props },
    global: { stubs: { AdminAuditList: listStub } },
  })
}

describe('AdminAuditDrawer component', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts with showDrawer false', () => {
    expect(mount().vm.showDrawer).toBe(false)
  })

  it('triggerAction emits trigger and sets showDrawer after delay', async () => {
    vi.useFakeTimers()
    const wrapper = mount()
    await wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.showDrawer).toBe(true)
    vi.useRealTimers()
  })

  it('getAdminAuditItems uses fetchFn prop when provided', async () => {
    const customFetchFn = vi.fn().mockResolvedValue({ items: [] })
    const wrapper = mount({ fetchFn: customFetchFn })
    await wrapper.vm.getAdminAuditItems(10, 0)
    expect(customFetchFn).toHaveBeenCalled()
    expect(mockGetAdminAuditApi).not.toHaveBeenCalled()
  })

  it('getAdminAuditItems falls back to getAdminAuditApi when no fetchFn', async () => {
    const wrapper = mount()
    await wrapper.vm.getAdminAuditItems(10, 0)
    expect(mockGetAdminAuditApi).toHaveBeenCalled()
  })

  it('dataFilter includes refModel for non-dashboard module', () => {
    const wrapper = mount({ moduleName: 'request' })
    expect(wrapper.vm.dataFilter.refModel).toEqual(['request'])
  })

  it('dataFilter excludes refModel for dashboard module', () => {
    const wrapper = mount({ moduleName: 'dashboard' })
    expect(wrapper.vm.dataFilter.refModel).toBeUndefined()
  })

  it('filterChanged updates dataFilter', async () => {
    const wrapper = mount()
    await wrapper.vm.filterChanged({ startDate: 500, endDate: 1500 })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.dataFilter.startDate).toBe(500)
    expect(wrapper.vm.dataFilter.endDate).toBe(1500)
  })
})
