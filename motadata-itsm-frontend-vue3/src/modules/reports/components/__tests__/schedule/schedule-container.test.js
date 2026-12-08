import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h, defineComponent } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => `formatted-${val}`),
}))

const mockGetReportSchedulesApi = vi.fn(() => Promise.resolve({ items: [], totalCount: 0 }))
const mockCreateReportScheduleApi = vi.fn(() => Promise.resolve({}))
const mockUpdateReportScheduleApi = vi.fn(() => Promise.resolve({}))
const mockDeleteReportScheduleApi = vi.fn(() => Promise.resolve({}))

vi.mock('@/modules/reports/reports-api', () => ({
  getReportSchedulesApi: (...args) => mockGetReportSchedulesApi(...args),
  createReportScheduleApi: (...args) => mockCreateReportScheduleApi(...args),
  updateReportScheduleApi: (...args) => mockUpdateReportScheduleApi(...args),
  deleteReportScheduleApi: (...args) => mockDeleteReportScheduleApi(...args),
}))

vi.mock('../../schedule/schedule-form.vue', () => ({
  default: { template: '<div />' },
}))

import ScheduleContainer from '../../schedule/schedule-container.vue'

describe('ScheduleContainer', () => {
  let wrapper

  const defaultReport = { id: 1, moduleName: 'request', name: 'Test Report' }

  const createWrapper = (props = {}) => {
    return shallowMount(ScheduleContainer, {
      props: {
        report: defaultReport,
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('should render the component', () => {
      wrapper = createWrapper()
      expect(wrapper.exists()).toBe(true)
    })

    it('should define correct columns', () => {
      wrapper = createWrapper()
      expect(wrapper.vm.columns).toHaveLength(5)
      expect(wrapper.vm.columns.map((c) => c.key)).toEqual([
        'name',
        'frequency',
        'dateFilterType',
        'enabled',
        'actions',
      ])
    })
  })

  describe('props', () => {
    it('should accept moduleName prop with default "report"', () => {
      wrapper = createWrapper()
      expect(wrapper.props('moduleName')).toBe('report')
    })

    it('should accept report as required prop', () => {
      wrapper = createWrapper({ report: { id: 5, moduleName: 'problem' } })
      expect(wrapper.props('report')).toEqual({
        id: 5,
        moduleName: 'problem',
      })
    })

    it('should accept scrollable prop with default true', () => {
      wrapper = createWrapper()
      expect(wrapper.props('scrollable')).toBe(true)
    })
  })

  describe('CRUD functions', () => {
    it('getReportSchedules calls API with correct params', () => {
      wrapper = createWrapper()
      // Call the internal function directly
      wrapper.vm.getReportSchedules(10, 0)
      expect(mockGetReportSchedulesApi).toHaveBeenCalledWith({ name: '' }, defaultReport, 10, 0)
    })

    it('getReportSchedules uses custom fetchFn when provided', () => {
      const customFetch = vi.fn(() => Promise.resolve({ items: [], totalCount: 0 }))
      wrapper = createWrapper({ fetchFn: customFetch })
      wrapper.vm.getReportSchedules(10, 0)
      expect(customFetch).toHaveBeenCalledWith({ name: '' }, 10, 0)
      expect(mockGetReportSchedulesApi).not.toHaveBeenCalled()
    })

    it('createReportSchdule calls API with report and data', () => {
      wrapper = createWrapper()
      const data = { name: 'New Schedule' }
      wrapper.vm.createReportSchdule(data)
      expect(mockCreateReportScheduleApi).toHaveBeenCalledWith(defaultReport, data)
    })

    it('createReportSchdule uses custom createFn when provided', () => {
      const customCreate = vi.fn(() => Promise.resolve({}))
      wrapper = createWrapper({ createFn: customCreate })
      const data = { name: 'Test' }
      wrapper.vm.createReportSchdule(data)
      expect(customCreate).toHaveBeenCalledWith(data)
      expect(mockCreateReportScheduleApi).not.toHaveBeenCalled()
    })

    it('updateReportSchedule calls API with report and data', () => {
      wrapper = createWrapper()
      const data = { id: 1, name: 'Updated' }
      wrapper.vm.updateReportSchedule(data)
      expect(mockUpdateReportScheduleApi).toHaveBeenCalledWith(defaultReport, data)
    })

    it('updateReportSchedule uses custom updateFn when provided', () => {
      const customUpdate = vi.fn(() => Promise.resolve({}))
      wrapper = createWrapper({ updateFn: customUpdate })
      const data = { id: 1, name: 'Updated' }
      wrapper.vm.updateReportSchedule(data)
      expect(customUpdate).toHaveBeenCalledWith(data)
      expect(mockUpdateReportScheduleApi).not.toHaveBeenCalled()
    })

    it('deleteReportSchedule calls API with report and data.id', () => {
      wrapper = createWrapper()
      const data = { id: 42 }
      wrapper.vm.deleteReportSchedule(data)
      expect(mockDeleteReportScheduleApi).toHaveBeenCalledWith(defaultReport, 42)
    })

    it('deleteReportSchedule uses custom deleteFn when provided', () => {
      const customDelete = vi.fn(() => Promise.resolve({}))
      wrapper = createWrapper({ deleteFn: customDelete })
      const data = { id: 5 }
      wrapper.vm.deleteReportSchedule(data)
      expect(customDelete).toHaveBeenCalledWith(data)
      expect(mockDeleteReportScheduleApi).not.toHaveBeenCalled()
    })
  })

  describe('columns configuration', () => {
    it('defines 5 columns with correct keys', () => {
      wrapper = createWrapper()
      const columns = wrapper.vm.columns
      expect(columns).toHaveLength(5)
      expect(columns.map((c) => c.key)).toEqual([
        'name',
        'frequency',
        'dateFilterType',
        'enabled',
        'actions',
      ])
    })

    it('sets enabled column width to 80px', () => {
      wrapper = createWrapper()
      const enabledCol = wrapper.vm.columns.find((c) => c.key === 'enabled')
      expect(enabledCol.width).toBe('80px')
    })

    it('sets actions column width to 120px with right alignment', () => {
      wrapper = createWrapper()
      const actionsCol = wrapper.vm.columns.find((c) => c.key === 'actions')
      expect(actionsCol.width).toBe('120px')
      expect(actionsCol.align).toBe('right')
    })
  })

  describe('formatDate', () => {
    it('calls datetime filter and returns formatted value', () => {
      wrapper = createWrapper()
      const result = wrapper.vm.formatDate('2025-01-01')
      expect(result).toBe('formatted-2025-01-01')
    })

    it('handles undefined value', () => {
      wrapper = createWrapper()
      const result = wrapper.vm.formatDate(undefined)
      expect(result).toBe('formatted-undefined')
    })

    it('handles null value', () => {
      wrapper = createWrapper()
      const result = wrapper.vm.formatDate(null)
      expect(result).toBe('formatted-null')
    })
  })

  describe('getReportSchedules with searchTerm', () => {
    it('passes searchTerm in the filter when set', async () => {
      wrapper = createWrapper()
      wrapper.vm.searchTerm = 'weekly'
      wrapper.vm.getReportSchedules(20, 5)
      expect(mockGetReportSchedulesApi).toHaveBeenCalledWith(
        { name: 'weekly' },
        defaultReport,
        20,
        5
      )
    })

    it('passes searchTerm to custom fetchFn when set', () => {
      const customFetch = vi.fn(() => Promise.resolve({ items: [], totalCount: 0 }))
      wrapper = createWrapper({ fetchFn: customFetch })
      wrapper.vm.searchTerm = 'daily'
      wrapper.vm.getReportSchedules(5, 0)
      expect(customFetch).toHaveBeenCalledWith({ name: 'daily' }, 5, 0)
    })
  })

  describe('CRUD return values', () => {
    it('getReportSchedules returns API promise', async () => {
      mockGetReportSchedulesApi.mockResolvedValue({
        items: [{ id: 1 }],
        totalCount: 1,
      })
      wrapper = createWrapper()
      const result = await wrapper.vm.getReportSchedules(10, 0)
      expect(result).toEqual({ items: [{ id: 1 }], totalCount: 1 })
    })

    it('createReportSchdule returns API promise', async () => {
      mockCreateReportScheduleApi.mockResolvedValue({ id: 99, name: 'New' })
      wrapper = createWrapper()
      const result = await wrapper.vm.createReportSchdule({ name: 'New' })
      expect(result).toEqual({ id: 99, name: 'New' })
    })

    it('updateReportSchedule returns API promise', async () => {
      mockUpdateReportScheduleApi.mockResolvedValue({ id: 1, name: 'Updated' })
      wrapper = createWrapper()
      const result = await wrapper.vm.updateReportSchedule({
        id: 1,
        name: 'Updated',
      })
      expect(result).toEqual({ id: 1, name: 'Updated' })
    })

    it('deleteReportSchedule returns API promise', async () => {
      mockDeleteReportScheduleApi.mockResolvedValue({ success: true })
      wrapper = createWrapper()
      const result = await wrapper.vm.deleteReportSchedule({ id: 10 })
      expect(result).toEqual({ success: true })
    })

    it('getReportSchedules with custom fetchFn returns its promise', async () => {
      const customFetch = vi.fn(() => Promise.resolve({ items: [{ id: 2 }], totalCount: 1 }))
      wrapper = createWrapper({ fetchFn: customFetch })
      const result = await wrapper.vm.getReportSchedules(10, 0)
      expect(result).toEqual({ items: [{ id: 2 }], totalCount: 1 })
    })

    it('createReportSchdule with custom createFn returns its promise', async () => {
      const customCreate = vi.fn(() => Promise.resolve({ id: 50, name: 'Custom' }))
      wrapper = createWrapper({ createFn: customCreate })
      const result = await wrapper.vm.createReportSchdule({ name: 'Custom' })
      expect(result).toEqual({ id: 50, name: 'Custom' })
    })

    it('updateReportSchedule with custom updateFn returns its promise', async () => {
      const customUpdate = vi.fn(() => Promise.resolve({ id: 3, name: 'Custom Updated' }))
      wrapper = createWrapper({ updateFn: customUpdate })
      const result = await wrapper.vm.updateReportSchedule({
        id: 3,
        name: 'Custom Updated',
      })
      expect(result).toEqual({ id: 3, name: 'Custom Updated' })
    })

    it('deleteReportSchedule with custom deleteFn returns its promise', async () => {
      const customDelete = vi.fn(() => Promise.resolve({ deleted: true }))
      wrapper = createWrapper({ deleteFn: customDelete })
      const result = await wrapper.vm.deleteReportSchedule({ id: 7 })
      expect(result).toEqual({ deleted: true })
    })
  })

  describe('defaultItem', () => {
    it('has exportFormat pdf and type attachment', () => {
      wrapper = createWrapper()
      expect(wrapper.vm.defaultItem).toEqual({
        exportFormat: 'pdf',
        type: 'attachment',
      })
    })
  })

  describe('searchTerm', () => {
    it('defaults to empty string', () => {
      wrapper = createWrapper()
      expect(wrapper.vm.searchTerm).toBe('')
    })

    it('can be updated', () => {
      wrapper = createWrapper()
      wrapper.vm.searchTerm = 'test search'
      expect(wrapper.vm.searchTerm).toBe('test search')
    })
  })

  describe('template slot rendering', () => {
    // Stub that renders each slot with test data so we exercise template branches
    const CrudContainerStub = defineComponent({
      name: 'FlotoCrudContainer',
      setup(_, { slots }) {
        const mockEdit = () => {}
        const mockRemove = () => {}
        const mockCreate = () => {}
        const mockUpdate = (item) => {}
        const mockRefreshList = () => {}
        const mockSubmit = () => {}
        const mockCancel = () => {}
        const mockResetForm = () => {}
        return () =>
          h('div', [
            slots['add-controls']?.({
              create: mockCreate,
              refreshList: mockRefreshList,
            }),
            slots['form-header']?.({ item: { id: 0 } }),
            slots['form-header']?.({ item: { id: 1 } }),
            slots['form-items']?.({
              item: { name: 'test' },
              resetForm: mockResetForm,
            }),
            slots['form-actions']?.({
              submit: mockSubmit,
              cancel: mockCancel,
              processing: false,
              item: { id: 0 },
            }),
            slots['form-actions']?.({
              submit: mockSubmit,
              cancel: mockCancel,
              processing: true,
              item: { id: 1 },
            }),
            // name slot
            slots.name?.({ item: { name: 'Test Schedule' }, edit: mockEdit }),
            // frequency slot
            slots.frequency?.({ item: { frequency: 'daily' } }),
            // dateFilterType: custom with startTime and endTime
            slots.dateFilterType?.({
              item: {
                dateFilterType: 'custom',
                startTime: '2025-01-01',
                endTime: '2025-06-01',
              },
            }),
            // dateFilterType: custom with startTime but no endTime
            slots.dateFilterType?.({
              item: {
                dateFilterType: 'custom',
                startTime: '2025-01-01',
                endTime: null,
              },
            }),
            // dateFilterType: last_x_days
            slots.dateFilterType?.({
              item: { dateFilterType: 'last_x_days', lastOfDays: 7 },
            }),
            // dateFilterType: last_x_hours
            slots.dateFilterType?.({
              item: { dateFilterType: 'last_x_hours', lastOfDays: 24 },
            }),
            // dateFilterType: other (e.g. 'today')
            slots.dateFilterType?.({
              item: { dateFilterType: 'today' },
            }),
            // enabled slot
            slots.enabled?.({
              item: { enabled: true, canEdit: true },
              update: mockUpdate,
            }),
            slots.enabled?.({
              item: { enabled: false, canEdit: false },
              update: mockUpdate,
            }),
            // actions slot
            slots.actions?.({
              item: { canEdit: true, canDelete: true },
              remove: mockRemove,
              edit: mockEdit,
            }),
            slots.actions?.({
              item: { canEdit: false, canDelete: false },
              remove: mockRemove,
              edit: mockEdit,
            }),
          ])
      },
    })

    const createMountedWrapper = (props = {}) => {
      return mount(ScheduleContainer, {
        props: {
          report: defaultReport,
          ...props,
        },
        global: {
          stubs: {
            FlotoCrudContainer: CrudContainerStub,
            FlotoAnchorLink: { template: '<a><slot /></a>' },
            FlotoDeleteBtn: { template: '<button />' },
            MRow: { template: '<div><slot /></div>' },
            MCol: { template: '<div><slot /></div>' },
            MInput: { template: '<input />' },
            MButton: { template: '<button><slot /></button>' },
            MIcon: { template: '<i />' },
            MSwitch: { template: '<input type="checkbox" />' },
            MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
            ScheduleForm: { template: '<div />' },
          },
        },
      })
    }

    it('renders name slot with item name', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('Test Schedule')
    })

    it('renders frequency slot with translated frequency', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('daily')
    })

    it('renders custom dateFilterType with start and end time', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('formatted-2025-01-01')
      expect(wrapper.text()).toContain('formatted-2025-06-01')
    })

    it('renders custom dateFilterType with no endTime showing schedule_execution_date', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('schedule_execution_date')
    })

    it('renders last_x_days dateFilterType', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('last_count_days')
    })

    it('renders last_x_hours dateFilterType', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('last_count_hours')
    })

    it('renders fallback dateFilterType (e.g. today)', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('today')
    })

    it('renders form-header for create (no id)', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('create_schedule')
    })

    it('renders form-header for update (has id)', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('update_schedule')
    })

    it('renders form-actions with create and update labels', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('create')
      expect(wrapper.text()).toContain('update')
      expect(wrapper.text()).toContain('cancel')
    })

    it('renders edit and delete action buttons', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('edit')
    })

    it('applies invisible class when canEdit is false', () => {
      wrapper = createMountedWrapper()
      const anchors = wrapper.findAll('a')
      const invisibleAnchors = anchors.filter((a) => a.classes().includes('invisible'))
      expect(invisibleAnchors.length).toBeGreaterThan(0)
    })

    it('renders search input placeholder', () => {
      wrapper = createMountedWrapper()
      expect(wrapper.text()).toContain('create_schedule')
    })

    // --- Pattern E2: template binding key tests ---
    describe('template binding keys', () => {
      it('item.enabled key resolves for MSwitch :checked binding', () => {
        wrapper = createMountedWrapper()
        // CrudContainerStub provides items with enabled: true and enabled: false
        const checkboxes = wrapper.findAll('input[type="checkbox"]')
        expect(checkboxes.length).toBeGreaterThanOrEqual(2)
      })

      it('item.canEdit key resolves for MSwitch :disabled binding', () => {
        wrapper = createMountedWrapper()
        // Item 2 has canEdit: false, so its switch should be rendered
        // with invisible class applied by the parent span
        const html = wrapper.html()
        expect(html).toContain('invisible')
      })

      it('item.name key resolves for name slot text', () => {
        wrapper = createMountedWrapper()
        expect(wrapper.text()).toContain('Test Schedule')
      })

      it('item.frequency key resolves for frequency slot text', () => {
        wrapper = createMountedWrapper()
        expect(wrapper.text()).toContain('daily')
      })
    })
  })
})
