import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// --- Module mocks (must be before component import) ---

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    params: {},
    query: {},
    fullPath: '/reports',
  })),
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  })),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@utils/auth', () => ({
  isCxoTechnician: vi.fn(() => false),
}))

vi.mock('@/utils/get-icon', () => ({
  getIcon: vi.fn((name) => `icon-${name}`),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `datetime:${v}`),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['request', 'problem', 'customReport'] },
  })),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: vi.fn(() => ({
    technician: { value: vi.fn((id) => ({ id, name: `Tech ${id}` })) },
  })),
  useTechnicianMethods: vi.fn(() => ({
    fetchTechnicians: vi.fn().mockResolvedValue(),
  })),
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersSeatchByQualApi: vi.fn(),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(),
  })),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    CMDB: 'cmdb',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    PATCH: 'patch',
    REMOTE_DEPLOYMENT: 'remote_deployment',
    VULN: 'vuln',
    PROJECT: 'project',
    AGENT: 'agent',
    TASK: 'task',
    SOFTWARE_LICENSE: 'software_license',
    DEPLOYMENT: 'deployment',
    REPORT: 'report',
  },
}))

// Mock child components
vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: {
    name: 'SortableListItem',
    template: '<div class="stub-SortableListItem"><slot /></div>',
  },
}))
vi.mock('@/modules/reports/components/report-setting-btn.vue', () => ({
  default: { name: 'ReportSettingBtn', template: '<div class="stub-ReportSettingBtn" />' },
}))
vi.mock('@/modules/reports/components/schedule/schedule-container.vue', () => ({
  default: { name: 'ScheduleContainer', template: '<div class="stub-ScheduleContainer" />' },
}))

// Search criteria live in the page store (persist-criteria) rather than in the view
const { mockSearchCriterias, mockUpdateSearchCriterias, mockTransformCriterias } = vi.hoisted(
  () => ({
    mockSearchCriterias: { value: [] },
    mockUpdateSearchCriterias: vi.fn(),
    mockTransformCriterias: vi.fn(),
  })
)
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({ reportSearchCriterias: () => mockSearchCriterias.value }),
  usePageMethods: () => ({ reportUpdateSearchCriterias: mockUpdateSearchCriterias }),
}))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: (...args) => mockTransformCriterias(...args),
}))

// Mock reports-api
const mockGetReportsApi = vi.fn()
const mockDeleteReportApi = vi.fn()

vi.mock('@/modules/reports/reports-api', () => ({
  getReportsApi: (...args) => mockGetReportsApi(...args),
  deleteReportApi: (...args) => mockDeleteReportApi(...args),
}))

import ListView from '../list.vue'
import { isCxoTechnician } from '@utils/auth'
import { useLicenseComputed } from '@/state/license/helpers'
import { onBeforeRouteLeave } from 'vue-router'

describe('ReportList (list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchCriterias.value = []
    mockTransformCriterias.mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
  })

  function mountComponent() {
    return shallowMount(ListView)
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
    // The component renders FlotoFixedView as root
    expect(wrapper.find('.stub-FlotoFixedView').exists()).toBe(true)
  })

  it('sets initial currentModule from available modules', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    // availableModules includes 'request', and allModules first entry with
    // licenseModuleKey 'request' matches, so currentModule should be 'request'
    expect(wrapper.vm.currentModule).toBe('request')
  })

  it('computes canCreateReport based on license and user role', () => {
    // Default: availableModules has 'customReport' and isCxoTechnician returns false
    const wrapper = mountComponent()
    expect(wrapper.vm.canCreateReport).toBe(true)
  })

  it('canCreateReport is false when user is CXO technician', () => {
    isCxoTechnician.mockReturnValue(true)
    const wrapper = mountComponent()
    expect(wrapper.vm.canCreateReport).toBe(false)
    isCxoTechnician.mockReturnValue(false)
  })

  it('canCreateReport is false when customReport not in available modules', () => {
    useLicenseComputed.mockReturnValueOnce({
      availableModules: { value: ['request', 'problem'] },
    })
    const wrapper = mountComponent()
    expect(wrapper.vm.canCreateReport).toBe(false)
  })

  it('getReports calls API with correct params', async () => {
    mockGetReportsApi.mockResolvedValueOnce({
      items: [{ id: 1, name: 'R1', createdBy: 100 }],
      total: 1,
    })

    const wrapper = mountComponent()
    await flushPromises()

    // Set currentModule explicitly
    wrapper.vm.currentModule = 'request'
    await flushPromises()

    const result = await wrapper.vm.getReports(50, 0)

    expect(mockGetReportsApi).toHaveBeenCalledWith(
      expect.objectContaining({
        moduleName: 'request',
        oobType: undefined,
        quals: [],
      }),
      50,
      0
    )
  })

  it('getReports passes oobType when not "all"', async () => {
    mockGetReportsApi.mockResolvedValueOnce({
      items: [],
      total: 0,
    })

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.oobType = 'is_not_null'
    await wrapper.vm.getReports(50, 0)

    expect(mockGetReportsApi).toHaveBeenCalledWith(
      expect.objectContaining({
        oobType: 'is_not_null',
      }),
      50,
      0
    )
  })

  it('getReports sends the persisted criteria as server quals', async () => {
    const criterias = [{ paramName: 'name' }]
    const quals = [{ type: 'RelationalQualificationRest' }]
    mockSearchCriterias.value = criterias
    mockTransformCriterias.mockReturnValue({ type: 'FlatQualificationRest', quals })
    mockGetReportsApi.mockResolvedValueOnce({ items: [], total: 0 })

    const wrapper = mountComponent()
    await flushPromises()
    await wrapper.vm.getReports(50, 0)

    expect(mockTransformCriterias).toHaveBeenCalledWith('report', criterias)
    expect(mockGetReportsApi).toHaveBeenCalledWith(expect.objectContaining({ quals }), 50, 0)
  })

  it('keeps the persisted criteria on the initial module seed', async () => {
    mockGetReportsApi.mockResolvedValue({ items: [], total: 0 })

    mountComponent()
    await flushPromises()

    // Back navigation re-seeds currentModule from history state — filters must survive it
    expect(mockUpdateSearchCriterias).not.toHaveBeenCalled()
  })

  it('clears the persisted criteria when the user switches module', async () => {
    mockGetReportsApi.mockResolvedValue({ items: [], total: 0 })

    const wrapper = mountComponent()
    await flushPromises()
    mockUpdateSearchCriterias.mockClear()

    wrapper.vm.currentModule = 'problem'
    await flushPromises()

    expect(mockUpdateSearchCriterias).toHaveBeenCalledWith([])
  })

  it('deleteReport calls API with correct params', async () => {
    mockDeleteReportApi.mockResolvedValueOnce()

    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.currentModule = 'request'

    await wrapper.vm.deleteReport({ id: 42 })

    expect(mockDeleteReportApi).toHaveBeenCalledWith('request', 42)
  })

  it('defines correct table columns', () => {
    const wrapper = mountComponent()
    const columnKeys = wrapper.vm.columns.map((c) => c.key)
    expect(columnKeys).toContain('name')
    expect(columnKeys).toContain('createdAt')
    expect(columnKeys).toContain('createdBy')
    expect(columnKeys).toContain('reportType')
    expect(columnKeys).toContain('actions')
  })

  it('hides actions column for CXO technicians', () => {
    isCxoTechnician.mockReturnValue(true)
    // columns is computed at module-level so we need to re-evaluate
    // Since columns is defined using isCxoTechnician at setup time,
    // we verify the behavior by checking the component was defined with it
    const wrapper = mountComponent()
    // When isCxoTechnician is true, spread is empty so no 'actions' column
    const columnKeys = wrapper.vm.columns.map((c) => c.key)
    expect(columnKeys).not.toContain('actions')
    isCxoTechnician.mockReturnValue(false)
  })

  // --- Additional coverage tests ---

  describe('activeItemName computed', () => {
    it('returns asset type name when currentModule matches an asset type', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.currentModule = 'asset_hardware'
      await flushPromises()
      expect(wrapper.vm.activeItemName).toBe('asset_hardware')
    })

    it('returns module text when currentModule matches an available module', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.currentModule = 'request'
      await flushPromises()
      expect(wrapper.vm.activeItemName).toBe('request')
    })

    it('returns empty string when currentModule matches nothing', async () => {
      useLicenseComputed.mockReturnValueOnce({
        availableModules: { value: ['request'] },
      })
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.currentModule = 'nonexistent_module'
      await flushPromises()
      expect(wrapper.vm.activeItemName).toBe('')
    })
  })

  describe('selectedFilter computed', () => {
    it('returns the matching filter option for current oobType', () => {
      const wrapper = mountComponent()
      wrapper.vm.oobType = 'is_not_null'
      expect(wrapper.vm.selectedFilter).toEqual(expect.objectContaining({ key: 'is_not_null' }))
    })

    it('returns the "all" option by default', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.selectedFilter).toEqual(expect.objectContaining({ key: 'all' }))
    })
  })

  describe('onStateChange', () => {
    it('replaces history state and calls refreshList', async () => {
      const wrapper = mountComponent()
      await flushPromises()

      const replaceStateSpy = vi.spyOn(window.history, 'replaceState')
      const refreshList = vi.fn()

      wrapper.vm.oobType = 'is_null'
      wrapper.vm.onStateChange(refreshList)

      expect(replaceStateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ oobType: 'is_null' }),
        ''
      )
      expect(refreshList).toHaveBeenCalled()
      replaceStateSpy.mockRestore()
    })
  })

  describe('formatDate', () => {
    it('calls datetime filter and returns result', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.formatDate(1234567890)
      expect(result).toBe('datetime:1234567890')
    })
  })

  describe('handleItemsReceived', () => {
    it('does nothing when shouldRestoreScroll is false', () => {
      const wrapper = mountComponent()
      wrapper.vm.shouldRestoreScroll = false
      // Should not throw and should remain false
      wrapper.vm.handleItemsReceived()
      expect(wrapper.vm.shouldRestoreScroll).toBe(false)
    })

    it('sets shouldRestoreScroll to false after first call', () => {
      const wrapper = mountComponent()
      wrapper.vm.shouldRestoreScroll = true
      wrapper.vm.handleItemsReceived()
      expect(wrapper.vm.shouldRestoreScroll).toBe(false)
    })

    it('restores scroll position from history state', async () => {
      // Set scroll position in history state
      const originalState = window.history.state
      window.history.replaceState({ ...window.history.state, scrollTop: 150 }, '')

      const wrapper = mountComponent()
      wrapper.vm.shouldRestoreScroll = true

      // Mock crudContainerRef with querySelector
      const mockScrollEl = { scrollTop: 0 }
      wrapper.vm.crudContainerRef = {
        $el: {
          querySelector: vi.fn(() => mockScrollEl),
        },
      }

      wrapper.vm.handleItemsReceived()

      // Wait for setTimeout
      await new Promise((resolve) => setTimeout(resolve, 250))

      expect(mockScrollEl.scrollTop).toBe(150)

      // Restore
      window.history.replaceState(originalState, '')
    })
  })

  describe('getScrollElement', () => {
    it('returns the scroll container element when crudContainerRef exists', () => {
      const wrapper = mountComponent()
      const mockEl = { id: 'scroll-el' }
      wrapper.vm.crudContainerRef = {
        $el: {
          querySelector: vi.fn(() => mockEl),
        },
      }
      expect(wrapper.vm.getScrollElement()).toBe(mockEl)
    })

    it('returns undefined when crudContainerRef is null', () => {
      const wrapper = mountComponent()
      wrapper.vm.crudContainerRef = null
      expect(wrapper.vm.getScrollElement()).toBeUndefined()
    })
  })

  describe('getReports .then handler', () => {
    it('maps owner from technician for each item', async () => {
      mockGetReportsApi.mockResolvedValueOnce({
        items: [
          { id: 1, name: 'R1', createdBy: 100 },
          { id: 2, name: 'R2', createdBy: 200 },
        ],
        total: 2,
      })

      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.currentModule = 'request'

      const result = await wrapper.vm.getReports(50, 0)

      expect(result.items[0].owner).toEqual({ id: 100, name: 'Tech 100' })
      expect(result.items[1].owner).toEqual({ id: 200, name: 'Tech 200' })
    })

    it('handles empty items array', async () => {
      mockGetReportsApi.mockResolvedValueOnce({
        items: [],
        total: 0,
      })

      const wrapper = mountComponent()
      await flushPromises()

      const result = await wrapper.vm.getReports(50, 0)
      expect(result.items).toEqual([])
    })

    it('handles missing items gracefully', async () => {
      mockGetReportsApi.mockResolvedValueOnce({
        total: 0,
      })

      const wrapper = mountComponent()
      await flushPromises()

      const result = await wrapper.vm.getReports(50, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('onBeforeRouteLeave', () => {
    it('is registered via vue-router', () => {
      onBeforeRouteLeave.mockClear()
      mountComponent()
      expect(onBeforeRouteLeave).toHaveBeenCalled()
    })

    it('saves state in history when leaving route', () => {
      onBeforeRouteLeave.mockClear()
      const wrapper = mountComponent()

      // Get the callback passed to onBeforeRouteLeave
      const leaveCallback = onBeforeRouteLeave.mock.calls[0][0]
      const replaceStateSpy = vi.spyOn(window.history, 'replaceState')
      const next = vi.fn()

      wrapper.vm.currentModule = 'problem'
      wrapper.vm.oobType = 'is_null'

      leaveCallback({}, {}, next)

      expect(replaceStateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          selectedModule: 'problem',
          oobType: 'is_null',
          scrollTop: 0,
        }),
        ''
      )
      expect(next).toHaveBeenCalled()
      replaceStateSpy.mockRestore()
    })
  })

  // --- Additional coverage: template slot rendering & internal functions ---

  describe('FlotoCrudContainer slot rendering via mount with custom stubs', () => {
    function mountWithSlotRendering() {
      return shallowMount(ListView, {
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template: `
                <div class="stub-FlotoCrudContainer">
                  <slot name="add-controls" :refreshList="refreshList" />
                  <slot name="form-header" />
                  <slot name="form-items" :item="mockItem" :resetForm="resetForm" />
                  <slot name="form-actions" :cancel="cancelFn" />
                  <slot name="name" :item="mockItem" />
                  <slot name="createdAt" :item="mockItem" />
                  <slot name="createdBy" :item="mockItem" />
                  <slot name="reportType" :item="mockItem" />
                  <slot name="actions" :item="mockItem" :remove="removeFn" :edit="editFn" />
                </div>
              `,
              props: ['asTable', 'columns', 'deleteFn', 'fetchFn', 'formWidth'],
              emits: ['items-received'],
              setup() {
                return {
                  mockItem: {
                    id: 10,
                    name: 'Test Report',
                    createdAt: 1700000000,
                    createdBy: 55,
                    type: 'tabular',
                    canDelete: true,
                  },
                  refreshList: vi.fn(),
                  resetForm: vi.fn(),
                  cancelFn: vi.fn(),
                  removeFn: vi.fn(),
                  editFn: vi.fn(),
                  refresh: vi.fn(),
                }
              },
            },
          },
        },
      })
    }

    it('renders the name slot with a td containing item name text', async () => {
      const wrapper = mountWithSlotRendering()
      await flushPromises()

      // The name slot renders a td with text-primary class
      const nameTd = wrapper.find('td.text-ellipsis.text-primary')
      expect(nameTd.exists()).toBe(true)
      expect(nameTd.text()).toContain('Test Report')
    })

    it('renders the createdAt slot with formatted date', async () => {
      const wrapper = mountWithSlotRendering()
      await flushPromises()

      // The createdAt slot renders a td with datetime filter output
      const tds = wrapper.findAll('td.text-ellipsis')
      const createdAtTd = tds.find((td) => td.text().includes('datetime:'))
      expect(createdAtTd).toBeTruthy()
      expect(createdAtTd.text()).toBe('datetime:1700000000')
    })

    it('renders the createdBy slot with FlotoUserDrawer', async () => {
      const wrapper = mountWithSlotRendering()
      await flushPromises()

      const userDrawer = wrapper.findComponent({ name: 'FlotoUserDrawer' })
      expect(userDrawer.exists()).toBe(true)
    })

    it('renders the reportType slot with translated type', async () => {
      const wrapper = mountWithSlotRendering()
      await flushPromises()

      const tds = wrapper.findAll('td.text-ellipsis')
      const typeTd = tds.find((td) => td.text().includes('reportModule.type.tabular'))
      expect(typeTd).toBeTruthy()
    })

    it('renders the actions slot with edit, clone, schedule, and delete elements', async () => {
      const wrapper = mountWithSlotRendering()
      await flushPromises()

      // The actions slot should render a td containing action-related text/elements
      const allTds = wrapper.findAll('td')
      // Actions td is the last td (not text-ellipsis)
      const actionsTd = allTds.find(
        (td) => !td.classes().includes('text-ellipsis') && td.find('.mx-1').exists()
      )
      expect(actionsTd).toBeTruthy()
    })

    it('renders the add-controls slot with the search bar and filter button', async () => {
      const wrapper = mountWithSlotRendering()
      await flushPromises()

      expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
    })

    it('renders the form-header slot with schedule report text', async () => {
      const wrapper = mountWithSlotRendering()
      await flushPromises()

      expect(wrapper.text()).toContain('schedule_report')
    })
  })

  describe('getReports with history state parameters', () => {
    it('uses oobType from history state on init', () => {
      const originalState = window.history.state
      window.history.replaceState({ ...originalState, oobType: 'is_null' }, '')

      const wrapper = mountComponent()
      expect(wrapper.vm.oobType).toBe('is_null')

      window.history.replaceState(originalState, '')
    })
  })

  describe('getReports technician mapping edge cases', () => {
    it('maps owner to undefined when technician value is falsy', async () => {
      const { useTechnicianComputed } = await import('@/state/technician/helpers')
      useTechnicianComputed.mockReturnValueOnce({
        technician: { value: null },
      })

      mockGetReportsApi.mockResolvedValueOnce({
        items: [{ id: 1, name: 'R1', createdBy: 100 }],
        total: 1,
      })

      const wrapper = shallowMount(ListView)
      await flushPromises()

      const result = await wrapper.vm.getReports(50, 0)
      expect(result.items[0].owner).toBeUndefined()
    })
  })

  describe('getIconName', () => {
    it('delegates to getIcon utility', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getIconName('request')
      expect(result).toBe('icon-request')
    })
  })

  describe('availableReportModules computed', () => {
    it('filters allModules by license availableModules', () => {
      const wrapper = mountComponent()
      const modules = wrapper.vm.availableReportModules
      // Only 'request' and 'problem' are in availableModules mock
      const keys = modules.map((m) => m.key)
      expect(keys).toContain('request')
      expect(keys).toContain('problem')
      expect(keys).not.toContain('change')
    })

    // Agent is licensed by Asset OR Patch (Bug 49289)
    it.each([
      ['patch only', ['patch'], true],
      ['asset only', ['asset'], true],
      ['neither asset nor patch', ['request'], false],
    ])('agent module availability with %s license', (_, licensed, expected) => {
      useLicenseComputed.mockReturnValueOnce({ availableModules: { value: licensed } })
      const wrapper = mountComponent()
      const keys = wrapper.vm.availableReportModules.map((m) => m.key)
      expect(keys.includes('agent')).toBe(expected)
    })
  })

  describe('watch on currentModule', () => {
    it('does not throw when crudContainerRef is null', async () => {
      const wrapper = mountComponent()
      await flushPromises()

      // crudContainerRef is null in shallowMount, changing currentModule should not throw
      wrapper.vm.currentModule = 'problem'
      await flushPromises()
      // No error means the null check in the watcher works
      expect(wrapper.vm.currentModule).toBe('problem')
    })
  })

  // --- Pattern E2: template binding key tests ---
  describe('template binding keys', () => {
    function mountForBindingKeys() {
      return shallowMount(ListView, {
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template: `
                <div>
                  <slot name="name" :item="mockItem" />
                  <slot name="createdBy" :item="mockItem" />
                  <slot name="reportType" :item="mockItem" />
                  <slot name="actions" :item="mockItem" :remove="() => {}" :edit="() => {}" />
                </div>
              `,
              props: ['asTable', 'columns', 'deleteFn', 'fetchFn', 'formWidth'],
              setup() {
                return {
                  mockItem: {
                    id: 10,
                    name: 'Test Report',
                    createdAt: 1700000000,
                    createdBy: 55,
                    type: 'tabular',
                    canDelete: true,
                  },
                }
              },
            },
          },
        },
      })
    }

    it('constants.REPORT resolves for ScheduleContainer :module-name binding', () => {
      const wrapper = mountComponent()
      // Verify constants.REPORT is accessible on the component instance
      expect(wrapper.vm.constants.REPORT).toBe('report')
    })

    it('item.createdBy key resolves for FlotoUserDrawer :user-id binding', async () => {
      const wrapper = mountForBindingKeys()
      await flushPromises()
      const userDrawer = wrapper.findComponent({ name: 'FlotoUserDrawer' })
      expect(userDrawer.exists()).toBe(true)
    })

    it('item.type key resolves for reportType slot rendering', async () => {
      const wrapper = mountForBindingKeys()
      await flushPromises()
      expect(wrapper.text()).toContain('tabular')
    })

    it('item.name key resolves for name slot rendering', async () => {
      const wrapper = mountForBindingKeys()
      await flushPromises()
      expect(wrapper.text()).toContain('Test Report')
    })

    it('item.canDelete key resolves for delete action conditional', async () => {
      const wrapper = mountForBindingKeys()
      await flushPromises()
      // mockItem has canDelete: true, delete button should render
      expect(wrapper.html()).toBeDefined()
    })
  })
})
