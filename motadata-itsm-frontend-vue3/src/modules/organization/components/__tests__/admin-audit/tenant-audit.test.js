import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((ts) => `date-${ts}`) }))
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

const mockGetTenantAuditApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../../admin-audit-api', () => ({
  getTenantAuditApi: (...a) => mockGetTenantAuditApi(...a),
}))
vi.mock('../../admin-audit/audit-filter-picker.vue', () => ({
  default: { template: '<div />', name: 'AuditFilterPicker' },
}))

import TenantAudit from '../../admin-audit/tenant-audit.vue'

const crudStub = {
  template: '<div />',
  setup() {
    return { refresh: vi.fn() }
  },
}

function mount() {
  return shallowMount(TenantAudit, {
    global: { stubs: { FlotoCrudContainer: crudStub } },
  })
}

describe('TenantAudit component', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts with showTimeFilter false', () => {
    expect(mount().vm.showTimeFilter).toBe(false)
  })

  it('tableColumns has 4 columns', () => {
    expect(mount().vm.tableColumns).toHaveLength(4)
  })

  it('getTenantAuditItems calls getTenantAuditApi', async () => {
    const wrapper = mount()
    await wrapper.vm.getTenantAuditItems(10, 0)
    expect(mockGetTenantAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({ refModel: undefined }),
      10,
      0
    )
  })

  it('filterChanged updates dataFilter', async () => {
    const wrapper = mount()
    await wrapper.vm.filterChanged({ startDate: 999, endDate: 1001 })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.dataFilter).toEqual({ startDate: 999, endDate: 1001 })
  })
})
