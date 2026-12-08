import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

// Mock vue-router
const mockPush = vi.fn()
const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    params: { moduleName: 'request', id: '10' },
    query: {},
    fullPath: '/reports/request/10/edit',
  })),
  useRouter: vi.fn(() => ({
    push: mockPush,
    replace: mockReplace,
    back: vi.fn(),
  })),
  onBeforeRouteLeave: vi.fn(),
}))

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// Mock constants
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    REPORT: 'report',
  },
}))

// Mock reports-api
const mockGetReportApi = vi.fn()
const mockUpdateReportApi = vi.fn()
vi.mock('../../reports-api', () => ({
  getReportApi: (...args) => mockGetReportApi(...args),
  updateReportApi: (...args) => mockUpdateReportApi(...args),
}))

// Mock license computed
const mockAvailableModules = ref(['customReport'])
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: mockAvailableModules,
  })),
}))

// Mock report-form component
vi.mock('../../components/report-form.vue', () => ({
  default: {
    name: 'ReportForm',
    template: '<div class="report-form-stub" />',
    props: ['defaultValue', 'processing'],
    emits: ['submit'],
  },
}))

import EditView from '../edit.vue'

describe('Edit Report View', () => {
  let wrapper
  const mockReportData = {
    id: 10,
    name: 'Test Report',
    moduleName: 'request',
    reportType: 'tabular',
    canEdit: true,
    columns: [],
    chart: { topType: 'none' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockAvailableModules.value = ['customReport']
    mockGetReportApi.mockResolvedValue({ ...mockReportData })
  })

  const mountComponent = () => {
    return shallowMount(EditView)
  }

  it('renders with loading state initially', () => {
    mockGetReportApi.mockReturnValue(new Promise(() => {})) // never resolves
    wrapper = mountComponent()
    // FlotoContentLoader is globally stubbed, check it renders
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.exists()).toBe(true)
    // ReportForm should not render since data has not loaded
    const reportForm = wrapper.findComponent({ name: 'ReportForm' })
    expect(reportForm.exists()).toBe(false)
  })

  it('fetches report data on mount with route params', async () => {
    wrapper = mountComponent()
    await flushPromises()
    expect(mockGetReportApi).toHaveBeenCalledWith('request', '10')
  })

  it('renders ReportForm when data is loaded', async () => {
    wrapper = mountComponent()
    await flushPromises()
    const reportForm = wrapper.findComponent({ name: 'ReportForm' })
    expect(reportForm.exists()).toBe(true)
    expect(reportForm.props('defaultValue')).toEqual(mockReportData)
  })

  it('redirects to upgrade-plan if not licensed and canEdit is true', async () => {
    mockAvailableModules.value = []
    mockGetReportApi.mockResolvedValueOnce({ ...mockReportData, canEdit: true })

    wrapper = mountComponent()
    await flushPromises()

    expect(mockPush).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('does not redirect if not licensed but canEdit is false', async () => {
    mockAvailableModules.value = []
    mockGetReportApi.mockResolvedValueOnce({ ...mockReportData, canEdit: false })

    wrapper = mountComponent()
    await flushPromises()

    expect(mockPush).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('does not redirect when customReport is licensed', async () => {
    mockAvailableModules.value = ['customReport']
    wrapper = mountComponent()
    await flushPromises()
    expect(mockPush).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('redirects to 404 on API error', async () => {
    mockGetReportApi.mockRejectedValueOnce(new Error('Not found'))

    wrapper = mountComponent()
    await flushPromises()

    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('handleSubmit calls updateReportApi and navigates to preview using replace (Bug 40012)', async () => {
    mockUpdateReportApi.mockResolvedValueOnce({ id: 10 })

    wrapper = mountComponent()
    await flushPromises()

    const reportForm = wrapper.findComponent({ name: 'ReportForm' })
    const updatedReport = { ...mockReportData, name: 'Updated Report' }
    await reportForm.vm.$emit('submit', updatedReport)
    await flushPromises()

    expect(mockUpdateReportApi).toHaveBeenCalledWith(updatedReport)
    // Must use replace (not push) so edit page is removed from history —
    // prevents Back button returning to edit instead of reports list (Bug 40012)
    expect(mockReplace).toHaveBeenCalledWith({
      name: 'reports.preview',
      params: { moduleName: 'request', id: 10 },
    })
    expect(mockPush).not.toHaveBeenCalledWith({
      name: 'reports.preview',
      params: expect.anything(),
    })
  })
})
