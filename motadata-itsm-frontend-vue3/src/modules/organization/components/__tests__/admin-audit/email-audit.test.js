import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@constants', () => ({ default: { EMAIL_ADMIN_AUDIT: 'email_admin_audit' } }))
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

const mockGetEmailAuditApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDownloadAuditApi = vi.fn().mockResolvedValue({})

vi.mock('../../../admin-audit-api', () => ({
  getEmailAuditApi: (...a) => mockGetEmailAuditApi(...a),
  downloadAuditApi: (...a) => mockDownloadAuditApi(...a),
}))
vi.mock('../../admin-audit/audit-filter-picker.vue', () => ({
  default: { template: '<div />', name: 'AuditFilterPicker' },
}))
vi.mock('../../admin-audit/email-audit-list.vue', () => ({
  default: { template: '<div />', name: 'EmailAuditList' },
}))
vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: { template: '<div />', name: 'ExportButton' },
}))

import EmailAudit from '../../admin-audit/email-audit.vue'

const listStub = {
  template: '<div />',
  setup() {
    return { refresh: vi.fn() }
  },
}

function mount() {
  return shallowMount(EmailAudit, {
    global: { stubs: { EmailAuditList: listStub } },
  })
}

describe('EmailAudit component', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts with showTimeFilter false', () => {
    expect(mount().vm.showTimeFilter).toBe(false)
  })

  it('getEmailAuditItems calls API and updates items', async () => {
    mockGetEmailAuditApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const wrapper = mount()
    await wrapper.vm.getEmailAuditItems(10, 0)
    expect(mockGetEmailAuditApi).toHaveBeenCalled()
    expect(wrapper.vm.items).toHaveLength(1)
  })

  it('handleDownload calls downloadAuditApi with EMAIL_ADMIN_AUDIT model', async () => {
    const wrapper = mount()
    await wrapper.vm.handleDownload({ exportFormat: 'excel' })
    expect(mockDownloadAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'email_admin_audit', exportFormat: 'excel' })
    )
  })

  it('filterChanged updates dataFilter', async () => {
    const wrapper = mount()
    await wrapper.vm.filterChanged({ emailStatus: 'sent' })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.dataFilter.emailStatus).toBe('sent')
  })
})
