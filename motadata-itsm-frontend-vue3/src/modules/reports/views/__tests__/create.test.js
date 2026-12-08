import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

// Mock vue-router
const mockPush = vi.fn()
const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ params: {}, query: {}, fullPath: '/reports/create' })),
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
    SERVICE_CATALOG: 'serviceCatalog',
  },
}))

// Mock reports-api
const mockCreateReportApi = vi.fn()
const mockGetReportApi = vi.fn()
vi.mock('../../reports-api', () => ({
  createReportApi: (...args) => mockCreateReportApi(...args),
  getReportApi: (...args) => mockGetReportApi(...args),
}))

// Mock license computed
const mockAvailableModules = ref(['customReport'])
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: mockAvailableModules,
  })),
}))

// Mock modules store
const mockGetModuleRoute = vi.fn(() => ({
  name: 'reports.preview',
  params: { moduleName: 'request', id: 1 },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    setCurrentModule: vi.fn(),
    getModuleRoute: mockGetModuleRoute,
  })),
}))

// Mock report-available-modules
vi.mock('../../helpers/report-available-modules', () => ({
  reportAvailableModules: ['request', 'problem', 'change'],
}))

// Mock getModuleOptions
vi.mock('@utils/handle-modules-permissions', () => ({
  getModuleOptions: vi.fn(() => [
    { value: 'request', label: 'Request' },
    { value: 'problem', label: 'Problem' },
  ]),
}))

// Mock report-form component
vi.mock('../../components/report-form.vue', () => ({
  default: {
    name: 'ReportForm',
    template: '<div class="report-form-stub" />',
    props: ['defaultValue', 'processing', 'reportCloneId'],
    emits: ['submit'],
  },
}))

import CreateView from '../create.vue'

describe('Create Report View', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    mockAvailableModules.value = ['customReport']
    // Reset window.history.state
    Object.defineProperty(window, 'history', {
      value: {
        state: {
          cloningId: undefined,
          selectedModule: undefined,
        },
      },
      writable: true,
      configurable: true,
    })
  })

  const mountComponent = () => {
    return shallowMount(CreateView)
  }

  it('renders ReportForm component', () => {
    wrapper = mountComponent()
    const reportForm = wrapper.findComponent({ name: 'ReportForm' })
    expect(reportForm.exists()).toBe(true)
  })

  it('sets default values when creating a new report', () => {
    wrapper = mountComponent()
    const reportForm = wrapper.findComponent({ name: 'ReportForm' })
    const defaultValue = reportForm.props('defaultValue')
    expect(defaultValue.reportType).toBe('tabular')
    expect(defaultValue.layout).toBe('portrait')
    expect(defaultValue.canEdit).toBe(true)
    expect(defaultValue.columns).toEqual([])
    expect(defaultValue.top).toBe(0)
  })

  it('sets moduleName to first available module when no selectedModule', () => {
    wrapper = mountComponent()
    const reportForm = wrapper.findComponent({ name: 'ReportForm' })
    const defaultValue = reportForm.props('defaultValue')
    expect(defaultValue.moduleName).toBe('request')
  })

  it('redirects to upgrade-plan if customReport not in license', async () => {
    mockAvailableModules.value = []
    wrapper = mountComponent()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('does not redirect when customReport is licensed', async () => {
    mockAvailableModules.value = ['customReport']
    wrapper = mountComponent()
    await flushPromises()
    expect(mockReplace).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('fetches report when cloningId exists', async () => {
    const clonedReport = {
      id: 99,
      name: 'Original Report',
      moduleName: 'request',
      reportType: 'tabular',
      chart: { visulizationType: 'line', topType: 'none' },
      customQuery: false,
    }
    Object.defineProperty(window, 'history', {
      value: {
        state: {
          cloningId: 99,
          selectedModule: 'request',
        },
      },
      writable: true,
      configurable: true,
    })
    mockGetReportApi.mockResolvedValueOnce(clonedReport)

    wrapper = mountComponent()
    await flushPromises()

    expect(mockGetReportApi).toHaveBeenCalledWith('request', 99)
  })

  // Bug 42808: when duplicating, ReportForm must not mount until the clone data
  // (with vulnType/patchType) has loaded, otherwise its immediate watchers fetch
  // supportedData/supportedQual without the type param → backend 500 "Invalid parameter 0.".
  it('does not render ReportForm while clone data is still loading', async () => {
    let resolveClone
    const clonePromise = new Promise((resolve) => {
      resolveClone = resolve
    })
    Object.defineProperty(window, 'history', {
      value: { state: { cloningId: 99, selectedModule: 'vuln' } },
      writable: true,
      configurable: true,
    })
    mockGetReportApi.mockReturnValueOnce(clonePromise)

    wrapper = mountComponent()

    // Before the clone resolves, the placeholder (no vulnType) must not be mounted.
    expect(wrapper.findComponent({ name: 'ReportForm' }).exists()).toBe(false)

    resolveClone({
      id: 99,
      name: 'Original',
      moduleName: 'vuln',
      vulnType: 'cve_view',
      reportType: 'tabular',
      chart: { visulizationType: 'line', topType: 'none' },
      customQuery: false,
    })
    await flushPromises()

    const reportForm = wrapper.findComponent({ name: 'ReportForm' })
    expect(reportForm.exists()).toBe(true)
    // Now it mounts with the real clone data, so the type param is present.
    expect(reportForm.props('defaultValue').vulnType).toBe('cve_view')
    expect(reportForm.props('defaultValue').name).toBe('copy_of_name')
  })

  it('redirects to the reports list when clone fetch fails (no blank page)', async () => {
    Object.defineProperty(window, 'history', {
      value: { state: { cloningId: 99, selectedModule: 'vuln' } },
      writable: true,
      configurable: true,
    })
    mockGetReportApi.mockRejectedValueOnce(new Error('load failed'))

    wrapper = mountComponent()
    await flushPromises()

    expect(mockReplace).toHaveBeenCalledWith({ name: 'reports' })
    // The gated form must not be left mounted on a failed clone.
    expect(wrapper.findComponent({ name: 'ReportForm' }).exists()).toBe(false)
  })

  it('renders ReportForm immediately for a fresh (non-clone) report', () => {
    // No cloningId → nothing to wait for, form mounts on first render.
    wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'ReportForm' }).exists()).toBe(true)
  })

  it('handleSubmit calls createReportApi and navigates on success', async () => {
    mockCreateReportApi.mockResolvedValueOnce({ id: 42 })
    wrapper = mountComponent()
    await flushPromises()

    const reportForm = wrapper.findComponent({ name: 'ReportForm' })
    const reportData = {
      moduleName: 'request',
      name: 'Test Report',
      reportType: 'tabular',
    }
    await reportForm.vm.$emit('submit', reportData)
    await flushPromises()

    expect(mockCreateReportApi).toHaveBeenCalledWith(reportData)
    expect(mockReplace).toHaveBeenCalled()
  })
})
