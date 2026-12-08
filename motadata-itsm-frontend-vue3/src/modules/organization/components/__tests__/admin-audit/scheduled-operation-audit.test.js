import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
    EMAIL_INCOMING_ADMIN_AUDIT: 'email_incoming',
    EMAIL_OUTGOING_ADMIN_AUDIT: 'email_outgoing',
  },
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request', 'problem'] } }),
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

const mockGetScheduledOperationAuditListApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../../admin-audit-api', () => ({
  getScheduledOperationAuditListApi: (...a) => mockGetScheduledOperationAuditListApi(...a),
}))
vi.mock('../../admin-audit/audit-filter-picker.vue', () => ({
  default: { template: '<div />', name: 'AuditFilterPicker' },
}))
vi.mock('../../admin-audit/scheduled-operation-audit-list.vue', () => ({
  default: { template: '<div />', name: 'ScheduledOperationAuditList' },
}))

import ScheduledOperationAudit from '../../admin-audit/scheduled-operation-audit.vue'

const listStub = {
  template: '<div />',
  setup() {
    return { refresh: vi.fn() }
  },
}

function mount() {
  return shallowMount(ScheduledOperationAudit, {
    global: { stubs: { ScheduledOperationAuditList: listStub } },
  })
}

describe('ScheduledOperationAudit component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('availableModules includes request when licensed', () => {
    const wrapper = mount()
    const keys = wrapper.vm.availableModules.map((m) => m.key)
    expect(keys).toContain('request')
  })

  it('availableModules includes problem when licensed', () => {
    const wrapper = mount()
    const keys = wrapper.vm.availableModules.map((m) => m.key)
    expect(keys).toContain('problem')
  })

  it('getScheduledOperationAuditItems wraps refModel in array', async () => {
    const wrapper = mount()
    wrapper.vm.dataFilter.refModel = 'request'
    await wrapper.vm.getScheduledOperationAuditItems(10, 0)
    expect(mockGetScheduledOperationAuditListApi).toHaveBeenCalledWith(
      expect.objectContaining({ refModel: ['request'] }),
      10,
      0
    )
  })

  it('filterChanged updates dataFilter', async () => {
    const wrapper = mount()
    await wrapper.vm.filterChanged({ refModel: 'problem' })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.dataFilter.refModel).toBe('problem')
  })
})
