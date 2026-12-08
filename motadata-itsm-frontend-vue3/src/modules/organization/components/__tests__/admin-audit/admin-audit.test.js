import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: {
    AGENT: 'agent',
    INTEGRATION_CONNECTOR: 'integration_connector',
    ADMIN_AUDIT: 'admin_audit',
  },
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((ts) => `date-${ts}`) }))
vi.mock('@utils/object-difference', () => ({ getValueExistProperties: vi.fn((d) => d) }))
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
const mockDownloadAuditApi = vi.fn().mockResolvedValue({})

vi.mock('../../../admin-audit-api', () => ({
  getAdminAuditApi: (...a) => mockGetAdminAuditApi(...a),
  downloadAuditApi: (...a) => mockDownloadAuditApi(...a),
}))
vi.mock('../../admin-audit/audit-filter-picker.vue', () => ({
  default: { template: '<div />', name: 'AuditFilterPicker' },
}))
vi.mock('../../admin-audit/admin-audit-list.vue', () => ({
  default: { template: '<div />', name: 'AdminAuditList' },
}))
vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: { template: '<div />', name: 'ExportButton' },
}))

import AdminAudit from '../../admin-audit/admin-audit.vue'

const listStub = {
  template: '<div />',
  setup() {
    return { refresh: vi.fn() }
  },
}

function mount(props = {}) {
  return shallowMount(AdminAudit, {
    props,
    global: { stubs: { AdminAuditList: listStub } },
  })
}

describe('AdminAudit component', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts with showTimeFilter false', () => {
    expect(mount().vm.showTimeFilter).toBe(false)
  })

  it('auditTitle defaults to configuration_activity', () => {
    expect(mount().vm.auditTitle).toBe('configuration_activity')
  })

  it('auditTitle is agent_audit when moduleName is agent', () => {
    expect(mount({ moduleName: 'agent' }).vm.auditTitle).toBe('agent_audit')
  })

  it('auditTitle is integration_connector_audit when moduleName matches', () => {
    expect(mount({ moduleName: 'integration_connector' }).vm.auditTitle).toBe(
      'integration_connector_audit'
    )
  })

  it('getAdminAuditItems calls API and updates items', async () => {
    mockGetAdminAuditApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const wrapper = mount()
    await wrapper.vm.getAdminAuditItems(10, 0)
    expect(mockGetAdminAuditApi).toHaveBeenCalled()
    expect(wrapper.vm.items).toHaveLength(1)
  })

  it('handleDownload calls downloadAuditApi with ADMIN_AUDIT model', async () => {
    const wrapper = mount()
    await wrapper.vm.handleDownload({ exportFormat: 'pdf' })
    expect(mockDownloadAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'admin_audit', exportFormat: 'pdf' })
    )
  })

  it('filterChanged updates dataFilter', async () => {
    const wrapper = mount()
    await wrapper.vm.filterChanged({ technicianIds: [1, 2] })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.dataFilter.technicianIds).toEqual([1, 2])
  })
})
