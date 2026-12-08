import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({ default: { REPORT: 'report' } }))
vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    endOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  return { default: m }
})

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, values, type, source) => ({
    field,
    operator: op,
    value: values,
    valueType: type,
    source,
  })),
}))

const mockGetReportAuditApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockGetReportHistoryApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../reports-api', () => ({
  getReportHistoryApi: (...a) => mockGetReportHistoryApi(...a),
  getReportAuditApi: (...a) => mockGetReportAuditApi(...a),
}))

vi.mock('@/modules/organization/components/admin-audit/admin-audit-list.vue', () => ({
  default: { template: '<div />', name: 'AdminAuditList' },
}))
vi.mock('../report-execution-log-list.vue', () => ({
  default: { template: '<div />', name: 'ReportExecutionLogList' },
}))

import ReportHistoryDrawer from '../report-history-drawer.vue'
import { buildRelationalQualificationStructure } from '@data/qualification'

const listStub = {
  template: '<div />',
  setup() {
    return { refresh: vi.fn() }
  },
}

function mount(props = {}) {
  return shallowMount(ReportHistoryDrawer, {
    props: { moduleName: 'request', resourceId: 42, reportName: 'My Report', ...props },
    global: {
      stubs: {
        AdminAuditList: listStub,
        ReportExecutionLogList: listStub,
      },
    },
  })
}

describe('ReportHistoryDrawer component', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts with showDrawer false and activeTab report_history', () => {
    const wrapper = mount()
    expect(wrapper.vm.showDrawer).toBe(false)
    expect(wrapper.vm.activeTab).toBe('report_history')
  })

  it('triggerAction resets activeTab and opens drawer after delay', async () => {
    vi.useFakeTimers()
    const wrapper = mount()
    wrapper.vm.activeTab = 'activity_log'
    wrapper.vm.triggerAction()
    expect(wrapper.vm.activeTab).toBe('report_history')
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.showDrawer).toBe(true)
    vi.useRealTimers()
  })

  // The report action menu opens it from a dropdown row, not from the anchor.
  it('exposes open() so a host can trigger the drawer from elsewhere', () => {
    vi.useFakeTimers()
    const wrapper = mount()
    wrapper.vm.activeTab = 'activity_log'
    wrapper.vm.open()
    expect(wrapper.vm.activeTab).toBe('report_history')
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.showDrawer).toBe(true)
    vi.useRealTimers()
  })

  it('getReportHistoryAuditItems calls getReportAuditApi with resourceId/date range quals', async () => {
    const wrapper = mount()
    await wrapper.vm.getReportHistoryAuditItems(10, 0)
    expect(mockGetReportAuditApi).toHaveBeenCalledWith(42, { quals: expect.any(Array) }, 10, 0)
  })

  it('getExecutionLogItems calls getReportHistoryApi with refId + createdTime between quals', async () => {
    const wrapper = mount()
    await wrapper.vm.getExecutionLogItems(10, 0)

    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'refId',
      'in',
      [42],
      'long',
      'db'
    )
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'createdTime',
      'between',
      expect.any(Array),
      'long',
      'db'
    )
    expect(mockGetReportHistoryApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ quals: expect.any(Array) }),
      10,
      0
    )
  })

  it('filterChanged updates dataFilter and triggers refresh', async () => {
    const wrapper = mount()
    await wrapper.vm.filterChanged({ startDate: 500, endDate: 1500 })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.dataFilter.startDate).toBe(500)
    expect(wrapper.vm.dataFilter.endDate).toBe(1500)
  })
})
