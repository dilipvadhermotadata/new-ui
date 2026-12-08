import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { shallowMount } from '@vue/test-utils'

// --- Module mocks (must be before component import) ---

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    params: {},
    query: { selectedModule: 'request', id: '5' },
    fullPath: '/reports/report-history',
  })),
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  })),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({})),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => '/reports'),
  })),
}))

vi.mock('@constants', () => ({
  default: {
    REPORT_HISTORY: 'report_history',
  },
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, values, type, source) => ({
    field,
    operator: op,
    value: values,
    valueType: type,
    source,
  })),
}))

// Mock reports-api
const mockGetReportHistoryApi = vi.fn()

vi.mock('../../reports-api', () => ({
  getReportHistoryApi: (...args) => mockGetReportHistoryApi(...args),
}))

vi.mock('../../components/report-execution-log-list.vue', () => ({
  default: {
    name: 'ReportExecutionLogList',
    props: ['fetchFn'],
    template:
      '<div class="stub-ReportExecutionLogList"><slot name="add-controls" :refreshList="() => {}" /></div>',
  },
}))

import ReportHistoryView from '../report-history.vue'
import { useRoute } from 'vue-router'
import { buildRelationalQualificationStructure } from '@data/qualification'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

describe('ReportHistory (report-history.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
    useRoute.mockReturnValue({
      params: {},
      query: { selectedModule: 'request', id: '5' },
      fullPath: '/reports/report-history',
    })
  })

  function mountComponent(routeOverrides = {}) {
    if (Object.keys(routeOverrides).length) {
      useRoute.mockReturnValue({
        params: {},
        query: { selectedModule: 'request', id: '5' },
        fullPath: '/reports/report-history',
        ...routeOverrides,
      })
    }
    return shallowMount(ReportHistoryView)
  }

  describe('search persistence', () => {
    const restoredQual = { field: 'status', value: 'success' }

    it('reads the saved search under a per-module, per-report key', () => {
      mountComponent()
      expect(usePersistedSearch).toHaveBeenCalledWith('report_history', {
        key: 'report_history_request_5',
      })
    })

    it('uses an "all" key when no report id is in the route', () => {
      mountComponent({ query: { selectedModule: 'request' } })
      expect(usePersistedSearch).toHaveBeenCalledWith('report_history', {
        key: 'report_history_request_all',
      })
    })

    it('keys each report separately', () => {
      mountComponent({ query: { selectedModule: 'request', id: '1' } })
      mountComponent({ query: { selectedModule: 'request', id: '2' } })
      const keys = vi.mocked(usePersistedSearch).mock.calls.map(([, opts]) => opts.key)
      expect(keys).toEqual(['report_history_request_1', 'report_history_request_2'])
    })

    it('first fetch sends the restored search quals', async () => {
      vi.mocked(usePersistedSearch).mockReturnValue({ quals: [restoredQual] })
      mockGetReportHistoryApi.mockResolvedValueOnce({ items: [], total: 0 })
      const wrapper = mountComponent()
      await wrapper.vm.getReportHistory(50, 0)
      expect(mockGetReportHistoryApi).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ quals: expect.arrayContaining([restoredQual]) }),
        50,
        0
      )
    })

    it('turns persistence on for the search bar with the per-report key', () => {
      // shallowMount stubs the list too, so let its mock render #add-controls.
      const wrapper = shallowMount(ReportHistoryView, {
        global: { stubs: { ReportExecutionLogList: false } },
      })
      const bar = wrapper.findComponent({ name: 'FlotoSearchBar' })
      expect(bar.attributes('persist-criteria')).toBe('true')
      expect(bar.attributes('persist-key')).toBe('report_history_request_5')
    })
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.find('.stub-FlotoFixedView').exists()).toBe(true)
  })

  it('renders ReportExecutionLogList with getReportHistory as fetchFn', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'ReportExecutionLogList' })
    expect(list.exists()).toBe(true)
    expect(list.props('fetchFn')).toBe(wrapper.vm.getReportHistory)
  })

  it('getReportHistory calls API with moduleName', async () => {
    mockGetReportHistoryApi.mockResolvedValueOnce({
      items: [{ id: 1 }],
      total: 1,
    })

    const wrapper = mountComponent()
    await wrapper.vm.getReportHistory(50, 0)

    expect(mockGetReportHistoryApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ quals: expect.any(Array) }),
      50,
      0
    )
  })

  it('getReportHistory adds refId qualification when id exists', async () => {
    mockGetReportHistoryApi.mockResolvedValueOnce({
      items: [],
      total: 0,
    })

    const wrapper = mountComponent()
    await wrapper.vm.getReportHistory(50, 0)

    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'refId',
      'in',
      [5],
      'long',
      'db'
    )
  })

  it('getReportHistory does not add refId qualification when id is absent', async () => {
    mockGetReportHistoryApi.mockResolvedValueOnce({
      items: [],
      total: 0,
    })

    const wrapper = mountComponent({
      query: { selectedModule: 'request' },
    })
    await wrapper.vm.getReportHistory(50, 0)

    expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
  })

  it('applyCriteria updates criteria and calls refreshList', () => {
    const wrapper = mountComponent()
    const refreshList = vi.fn()
    const newCriteria = { quals: [{ field: 'name', value: 'test' }] }

    wrapper.vm.applyCriteria(newCriteria, refreshList)

    expect(wrapper.vm.searchCriterias).toEqual(newCriteria)
    expect(refreshList).toHaveBeenCalled()
  })

  it('sets moduleName from route query', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.moduleName).toBe('request')
  })

  it('sets id from route query', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.id).toBe('5')
  })

  describe('applyCriteria', () => {
    it('replaces searchCriterias with new criteria', () => {
      const wrapper = mountComponent()
      const refreshList = vi.fn()
      const criteria = { quals: [{ field: 'status', value: 'done' }] }

      wrapper.vm.applyCriteria(criteria, refreshList)

      expect(wrapper.vm.searchCriterias).toEqual(criteria)
    })

    it('calls refreshList exactly once', () => {
      const wrapper = mountComponent()
      const refreshList = vi.fn()

      wrapper.vm.applyCriteria({ quals: [] }, refreshList)

      expect(refreshList).toHaveBeenCalledTimes(1)
    })
  })

  describe('getReportHistory with different route configs', () => {
    it('does not add refId qualification when id is undefined', async () => {
      mockGetReportHistoryApi.mockResolvedValueOnce({ items: [], total: 0 })

      const wrapper = mountComponent({
        query: { selectedModule: 'problem' },
      })

      await wrapper.vm.getReportHistory(25, 0)

      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
      expect(mockGetReportHistoryApi).toHaveBeenCalledWith(
        'problem',
        expect.objectContaining({ quals: [] }),
        25,
        0
      )
    })

    it('converts string id to number for qualification', async () => {
      mockGetReportHistoryApi.mockResolvedValueOnce({ items: [], total: 0 })

      const wrapper = mountComponent({
        query: { selectedModule: 'request', id: '42' },
      })

      await wrapper.vm.getReportHistory(50, 0)

      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'refId',
        'in',
        [42],
        'long',
        'db'
      )
    })

    it('passes correct limit and offset to API', async () => {
      mockGetReportHistoryApi.mockResolvedValueOnce({ items: [], total: 0 })

      const wrapper = mountComponent()
      await wrapper.vm.getReportHistory(100, 50)

      expect(mockGetReportHistoryApi).toHaveBeenCalledWith('request', expect.any(Object), 100, 50)
    })
  })

  describe('initial state from route', () => {
    it('sets moduleName from route query selectedModule', () => {
      const wrapper = mountComponent({
        query: { selectedModule: 'change', id: '7' },
      })
      expect(wrapper.vm.moduleName).toBe('change')
    })

    it('initializes searchCriterias with the empty search', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.searchCriterias).toEqual({ type: 'FlatQualificationRest', quals: [] })
    })
  })

  describe('getReportHistory quals accumulation bug', () => {
    it('accumulates refId qualifications on repeated calls (source bug)', async () => {
      mockGetReportHistoryApi.mockResolvedValue({ items: [], total: 0 })

      const wrapper = mountComponent()

      // First call: should push one refId qualification
      await wrapper.vm.getReportHistory(50, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledTimes(1)

      // Second call: the bug causes another push onto the same quals array
      await wrapper.vm.getReportHistory(50, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledTimes(2)

      // The quals array now has 2 refId entries (this is the bug)
      expect(wrapper.vm.searchCriterias.quals.length).toBe(2)
    })

    it('does not accumulate quals when id is absent', async () => {
      mockGetReportHistoryApi.mockResolvedValue({ items: [], total: 0 })

      const wrapper = mountComponent({
        query: { selectedModule: 'request' },
      })

      await wrapper.vm.getReportHistory(50, 0)
      await wrapper.vm.getReportHistory(50, 0)

      expect(wrapper.vm.searchCriterias.quals.length).toBe(0)
    })
  })

  describe('getReportHistory passes searchCriterias after applyCriteria', () => {
    it('uses updated searchCriterias in API call', async () => {
      mockGetReportHistoryApi.mockResolvedValue({ items: [], total: 0 })

      const wrapper = mountComponent({
        query: { selectedModule: 'asset' },
      })

      const refreshList = vi.fn()
      const criteria = { quals: [{ field: 'name', operator: 'contains', value: 'test' }] }
      wrapper.vm.applyCriteria(criteria, refreshList)

      await wrapper.vm.getReportHistory(20, 10)

      expect(mockGetReportHistoryApi).toHaveBeenCalledWith(
        'asset',
        expect.objectContaining({
          quals: expect.arrayContaining([{ field: 'name', operator: 'contains', value: 'test' }]),
        }),
        20,
        10
      )
    })
  })

  describe('getReportHistory return value', () => {
    it('returns the API response', async () => {
      const apiResponse = { items: [{ id: 1, name: 'R1' }], total: 1 }
      mockGetReportHistoryApi.mockResolvedValueOnce(apiResponse)

      const wrapper = mountComponent({
        query: { selectedModule: 'request' },
      })

      const result = await wrapper.vm.getReportHistory(50, 0)
      expect(result).toEqual(apiResponse)
    })
  })
})
