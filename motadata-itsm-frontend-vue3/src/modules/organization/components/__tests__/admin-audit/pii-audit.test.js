import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: { USER: 'user', REQUEST: 'request', SERVICE_CATALOG: 'service_catalog' },
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request'] } }),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((ts) => `date-${ts}`) }))
vi.mock('lodash/isEqual', () => ({ default: (a, b) => JSON.stringify(a) === JSON.stringify(b) }))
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

const mockGetPiiAuditApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../../admin-audit-api', () => ({
  getPiiAuditApi: (...a) => mockGetPiiAuditApi(...a),
}))
vi.mock('../../admin-audit/audit-filter-picker.vue', () => ({
  default: { template: '<div />', name: 'AuditFilterPicker' },
}))
vi.mock('../../admin-audit/admin-audit-list.vue', () => ({
  default: { template: '<div />', name: 'AdminAuditList' },
}))

import PiiAudit from '../../admin-audit/pii-audit.vue'

const listStub = {
  template: '<div />',
  setup() {
    return { refresh: vi.fn() }
  },
}

function mountPii() {
  return shallowMount(PiiAudit, {
    global: { stubs: { AdminAuditList: listStub } },
  })
}

describe('PiiAudit component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mountPii().exists()).toBe(true)
  })

  it('starts with showTimeFilter false', () => {
    expect(mountPii().vm.showTimeFilter).toBe(false)
  })

  it('availableModules always includes user', () => {
    const wrapper = mountPii()
    const keys = wrapper.vm.availableModules.map((m) => m.key)
    expect(keys).toContain('user')
  })

  it('availableModules includes request when license has it', () => {
    const wrapper = mountPii()
    const keys = wrapper.vm.availableModules.map((m) => m.key)
    expect(keys).toContain('request')
  })

  it('getPiiAuditItems calls getPiiAuditApi with refModel wrapped in array', async () => {
    const wrapper = mountPii()
    wrapper.vm.dataFilter.refModel = 'user'
    await wrapper.vm.getPiiAuditItems(10, 0)
    expect(mockGetPiiAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({ refModel: ['user'] }),
      10,
      0
    )
  })

  it('filterChanged updates dataFilter', async () => {
    const wrapper = mountPii()
    await wrapper.vm.filterChanged({ technicianIds: [5] })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.dataFilter.technicianIds).toEqual([5])
  })
})
