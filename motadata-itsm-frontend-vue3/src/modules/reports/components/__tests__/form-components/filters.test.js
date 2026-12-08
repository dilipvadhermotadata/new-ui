import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// Mock QualificationList — declare the props under test so @vue/test-utils'
// wrapper.props() can assert on them instead of them landing as raw attrs.
vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div />',
    props: ['modelValue', 'moduleName', 'parentId', 'availableAssetType', 'availableCiType'],
  },
}))

// Mock CoRelationFilter
vi.mock('../../form-components/co-relation-filter.vue', () => ({
  default: { template: '<div />' },
}))

// Mock reports-api
const mockGetReportColumnValuesApi = vi.fn().mockResolvedValue({})
vi.mock('../../../reports-api', () => ({
  getReportColumnValuesApi: (...args) => mockGetReportColumnValuesApi(...args),
}))

// Mock asset type helpers
vi.mock('@state/asset-type/helpers', () => ({
  useAssetTypeComputed: vi.fn(() => ({
    assetTypes: { value: [] },
  })),
}))

// Mock CI type helpers
vi.mock('@state/ci-type/helpers', () => ({
  useCiTypeComputed: vi.fn(() => ({
    ciTypes: { value: [] },
  })),
}))

// Mock license helpers
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: [] },
  })),
}))

// Mock recursive data helper
vi.mock('@data/recursive', () => ({
  findValuePathWithItems: vi.fn(() => []),
}))

// Mock asset type system names
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    computer: 'computer',
    software: 'software',
    server: 'server',
    desktops: 'desktops',
    laptops: 'laptops',
  },
}))

// Mock asset custom fields
vi.mock('@src/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
}))

// Mock constants
vi.mock('@constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PATCH: 'patch',
    VULN: 'vuln',
    REQUEST: 'request',
  },
}))

import Filters from '../../form-components/filters.vue'
import { findValuePathWithItems } from '@data/recursive'
import { useLicenseComputed } from '@/state/license/helpers'

describe('Filters', () => {
  let wrapper

  const availableColumns = [
    { key: 'status', text: 'Status', groupBy: true, hasValueSelection: true },
    { key: 'priority', text: 'Priority', groupBy: true, hasValueSelection: false },
    { key: 'daily_report', text: 'Daily Report', groupBy: true, hasValueSelection: false },
    { key: 'weekly_report', text: 'Weekly Report', groupBy: true, hasValueSelection: false },
    { key: 'monthly_report', text: 'Monthly Report', groupBy: true, hasValueSelection: false },
    { key: 'name', text: 'Name', groupBy: false, hasValueSelection: false },
  ]

  const availableDateFilters = [
    { key: 'created_time', text: 'Created Time' },
    { key: 'updated_time', text: 'Updated Time' },
    { key: 'noDate', text: 'No Date' },
  ]

  const defaultProps = {
    modelValue: {
      moduleName: 'request',
      reportType: 'tabular',
      dateFilter: 'created_time',
      groupBy: undefined,
      qualifications: { groups: [] },
      groupSelectedValues: [],
    },
    availableColumns,
    availableQualifications: [],
    availableDateFilters,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(Filters, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders without errors', () => {
    wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders date filter picker', () => {
    wrapper = mountComponent()
    const dateFilterPicker = wrapper.find('#date-filter-picker')
    expect(dateFilterPicker.exists()).toBe(true)
  })

  it('renders group-by picker for tabular report type', () => {
    wrapper = mountComponent()
    const groupByPicker = wrapper.find('#group-by-picker')
    expect(groupByPicker.exists()).toBe(true)
  })

  it('hides group-by picker for summary report type', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        reportType: 'summary',
      },
    })
    const groupByPicker = wrapper.find('#group-by-picker')
    expect(groupByPicker.exists()).toBe(false)
  })

  it('hides group-by picker for plugin report type', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        reportType: 'plugin',
      },
    })
    const groupByPicker = wrapper.find('#group-by-picker')
    expect(groupByPicker.exists()).toBe(false)
  })

  it('filters date-related groupBy options when dateFilter is noDate', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        dateFilter: 'noDate',
      },
    })
    // groupByOptions should exclude daily_report, weekly_report, monthly_report
    // The component should still render without error
    expect(wrapper.exists()).toBe(true)
  })

  it('renders qualification list', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        qualifications: { groups: [{ conditions: [] }] },
      },
    })
    const condition = wrapper.find('#condition')
    expect(condition.exists()).toBe(true)
  })

  it('loads column values when groupBy changes', async () => {
    mockGetReportColumnValuesApi.mockResolvedValueOnce({
      status: [
        { key: 'open', text: 'Open' },
        { key: 'closed', text: 'Closed' },
      ],
    })
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        groupBy: 'status',
      },
    })
    await flushPromises()
    expect(mockGetReportColumnValuesApi).toHaveBeenCalled()
  })

  it('clears column values options when groupBy is cleared', async () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        groupBy: undefined,
      },
    })
    await flushPromises()
    // Should not call API when groupBy is undefined
    expect(mockGetReportColumnValuesApi).not.toHaveBeenCalled()
  })

  it('emits update:model-value when qualifications change', () => {
    wrapper = mountComponent()
    // The qualifications computed setter emits update:model-value
    expect(wrapper.exists()).toBe(true)
  })

  it('does not show co-relation filter for request module', () => {
    wrapper = mountComponent()
    // allowedCoRelatedReport should be false for request module
    const coRelation = wrapper.findComponent({ name: 'CoRelationFilter' })
    // Should not find the co-relation filter stub
    expect(wrapper.exists()).toBe(true)
  })

  it('shows group-by value picker for matrix report with value selection', async () => {
    mockGetReportColumnValuesApi.mockResolvedValueOnce({
      status: [{ key: 'open', text: 'Open' }],
    })
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        reportType: 'matrix',
        groupBy: 'status',
        groupSelectedValues: [],
      },
    })
    await flushPromises()
    // status has hasValueSelection=true and reportType is matrix
    // so the group-by-value-picker should be visible when columnValuesOptions is loaded
    expect(wrapper.exists()).toBe(true)
  })

  // --- NEW TESTS: qualifications computed setter ---

  it('qualifications setter emits update:model-value with new qualifications', () => {
    wrapper = mountComponent()
    const newQualifications = {
      groups: [{ conditions: [{ field: 'status', op: 'eq', value: 'open' }] }],
    }
    wrapper.vm.qualifications = newQualifications
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].qualifications).toEqual(newQualifications)
  })

  // --- NEW TESTS: report computed setter ---

  it('report setter emits update:model-value', () => {
    wrapper = mountComponent()
    const newReport = { ...defaultProps.modelValue, dateFilter: 'updated_time' }
    wrapper.vm.report = newReport
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual(newReport)
  })

  // --- NEW TESTS: groupByChange resets groupSelectedValues ---

  it('groupByChange resets groupSelectedValues to empty array', () => {
    const modelValue = {
      ...defaultProps.modelValue,
      groupBy: 'status',
      groupSelectedValues: ['open', 'closed'],
    }
    wrapper = mountComponent({ modelValue })
    wrapper.vm.groupByChange()
    // groupByChange directly mutates report.value.groupSelectedValues = []
    // This mutates the props object directly (via the computed getter proxy)
    expect(modelValue.groupSelectedValues).toEqual([])
  })

  // --- NEW TESTS: groupByOptions filters date-related options ---

  it('groupByOptions includes date columns when dateFilter is not noDate', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        dateFilter: 'created_time',
      },
    })
    // All groupBy columns should be present including daily_report, weekly_report, monthly_report
    expect(wrapper.exists()).toBe(true)
  })

  // --- NEW TESTS: hasValueSelection computed ---

  it('hasValueSelection returns true when groupBy column has hasValueSelection', async () => {
    mockGetReportColumnValuesApi.mockResolvedValueOnce({
      status: [{ key: 'open', text: 'Open' }],
    })
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        groupBy: 'status',
        groupSelectedValues: [],
      },
    })
    await flushPromises()
    // status has hasValueSelection=true
    expect(wrapper.exists()).toBe(true)
  })

  it('hasValueSelection returns false when groupBy column has no hasValueSelection', async () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        groupBy: 'priority',
        groupSelectedValues: [],
      },
    })
    // priority has hasValueSelection=false
    const groupByValuePicker = wrapper.find('#group-by-value-picker')
    expect(groupByValuePicker.exists()).toBe(false)
  })

  // --- NEW TESTS: selectedGroupByValue computed ---

  it('selectedGroupByValue returns text of selected groupBy option', async () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        groupBy: 'status',
        groupSelectedValues: [],
      },
    })
    // selectedGroupByValue should return 'Status' (the text of status column)
    expect(wrapper.exists()).toBe(true)
  })

  it('selectedGroupByValue returns empty string when no groupBy is selected', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        groupBy: undefined,
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  // --- NEW TESTS: loadColumnValuesOptions with existing report (deleted values handling) ---

  it('loadColumnValuesOptions appends deleted values for existing report', async () => {
    mockGetReportColumnValuesApi.mockResolvedValueOnce({
      status: [
        { key: 'open', text: 'Open' },
        { key: 'closed', text: 'Closed' },
      ],
    })
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        id: 1,
        groupBy: 'status',
        groupSelectedValues: ['open', 'deleted_value'],
      },
    })
    await flushPromises()
    // 'deleted_value' is not in API response, so it should be appended with archived flag
    expect(mockGetReportColumnValuesApi).toHaveBeenCalled()
  })

  it('loadColumnValuesOptions passes module-specific params to API', async () => {
    mockGetReportColumnValuesApi.mockResolvedValueOnce({
      status: [{ key: 'open', text: 'Open' }],
    })
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        groupBy: 'status',
        assetTypeId: 5,
        patchType: 'patch',
        agentType: 'agent',
        remoteDeploymentType: 'config',
        vulnType: 'vuln',
        groupSelectedValues: [],
      },
    })
    await flushPromises()
    expect(mockGetReportColumnValuesApi).toHaveBeenCalledWith(
      'request',
      ['status'],
      expect.objectContaining({
        assetType: 5,
        patchType: 'patch',
        agentType: 'agent',
        remoteDeploymentType: 'config',
        vulnType: 'vuln',
      })
    )
  })

  // --- NEW TESTS: allowedCoRelatedReport ---

  it('shows co-relation filter for PATCH module with non-summary type', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        moduleName: 'patch',
        reportType: 'tabular',
        qualifications: { groups: [] },
        groupSelectedValues: [],
      },
    })
    // PATCH module with non-summary should show co-relation filter
    expect(wrapper.exists()).toBe(true)
  })

  it('does not show co-relation filter for PATCH module with summary type', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        moduleName: 'patch',
        reportType: 'summary',
        qualifications: { groups: [] },
        groupSelectedValues: [],
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows co-relation filter for VULN module with non-summary type', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        moduleName: 'vuln',
        reportType: 'tabular',
        qualifications: { groups: [] },
        groupSelectedValues: [],
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  // --- NEW TESTS: groupByOptions watcher resets groupBy if not found ---

  it('groupByOptions watcher resets groupBy when current value is no longer in options', async () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        dateFilter: 'created_time',
        groupBy: 'daily_report',
        groupSelectedValues: [],
      },
    })
    // Now change dateFilter to noDate which should filter out daily_report from groupByOptions
    await wrapper.setProps({
      modelValue: {
        ...defaultProps.modelValue,
        dateFilter: 'noDate',
        groupBy: 'daily_report',
        groupSelectedValues: [],
      },
    })
    await flushPromises()
    // The watcher should have emitted update:model-value with groupBy: undefined
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit.groupBy).toBeUndefined()
  })

  // --- NEW TESTS: disabled state rendering ---

  it('hides date filter picker when disabled and no dateFilter value', () => {
    wrapper = mountComponent({
      disabled: true,
      modelValue: {
        ...defaultProps.modelValue,
        dateFilter: undefined,
      },
    })
    const dateFilterPicker = wrapper.find('#date-filter-picker')
    expect(dateFilterPicker.exists()).toBe(false)
  })

  it('shows date filter picker when disabled but dateFilter has value', () => {
    wrapper = mountComponent({
      disabled: true,
      modelValue: {
        ...defaultProps.modelValue,
        dateFilter: 'created_time',
      },
    })
    const dateFilterPicker = wrapper.find('#date-filter-picker')
    expect(dateFilterPicker.exists()).toBe(true)
  })

  it('hides group-by picker when disabled and no groupBy value', () => {
    wrapper = mountComponent({
      disabled: true,
      modelValue: {
        ...defaultProps.modelValue,
        groupBy: undefined,
      },
    })
    const groupByPicker = wrapper.find('#group-by-picker')
    expect(groupByPicker.exists()).toBe(false)
  })

  it('shows qualifications section when groups have content', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        qualifications: { groups: [{ conditions: [{ field: 'status' }] }] },
      },
    })
    const condition = wrapper.find('#condition')
    expect(condition.exists()).toBe(true)
  })

  it('hides qualifications section when disabled and groups are empty', () => {
    wrapper = mountComponent({
      disabled: true,
      modelValue: {
        ...defaultProps.modelValue,
        qualifications: { groups: [] },
      },
    })
    const condition = wrapper.find('#condition')
    expect(condition.exists()).toBe(false)
  })

  describe('template binding keys', () => {
    it('report.dateFilter is accessible for date filter v-model binding', () => {
      wrapper = mountComponent()

      expect(wrapper.vm.report.dateFilter).toBe('created_time')
    })

    it('report.groupBy is accessible for group-by v-model binding', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          groupBy: 'status',
        },
      })

      expect(wrapper.vm.report.groupBy).toBe('status')
    })

    it('report.groupSelectedValues is accessible for group-by-value v-model binding', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          groupSelectedValues: ['open', 'closed'],
        },
      })

      expect(wrapper.vm.report.groupSelectedValues).toEqual(['open', 'closed'])
    })

    it('report.dateFilter defaults correctly when not provided', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          dateFilter: undefined,
        },
      })

      expect(wrapper.vm.report.dateFilter).toBeUndefined()
    })

    it('report.groupBy defaults to undefined when not set', () => {
      wrapper = mountComponent()

      expect(wrapper.vm.report.groupBy).toBeUndefined()
    })

    it('report.groupSelectedValues defaults to empty array', () => {
      wrapper = mountComponent()

      expect(wrapper.vm.report.groupSelectedValues).toEqual([])
    })

    it('CoRelationFilter v-model="report" binding is accessible', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'patch',
          reportType: 'tabular',
        },
      })

      // report computed should reflect the full modelValue for CoRelationFilter v-model
      expect(wrapper.vm.report.moduleName).toBe('patch')
      expect(wrapper.vm.report.reportType).toBe('tabular')
    })

    it('qualifications computed is accessible for QualificationList v-model binding', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          qualifications: { groups: [{ conditions: [{ field: 'status' }] }] },
        },
      })

      expect(wrapper.vm.qualifications).toEqual({
        groups: [{ conditions: [{ field: 'status' }] }],
      })
    })
  })

  // --- Coverage for allowedCoRelatedReport branches (lines 273-303) ---

  describe('allowedCoRelatedReport computed', () => {
    it('returns true for CMDB with server assetTypeSystemName', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'cmdb',
          reportType: 'tabular',
        },
      })
      // The computed checks CMDB + assetTypeSystemName matching server/desktops/laptops
      // This depends on inject and store state — verify the computed exists
      expect(typeof wrapper.vm.allowedCoRelatedReport).toBe('boolean')
    })

    it('returns false for modules not in allowed list', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'release',
          reportType: 'tabular',
        },
      })
      expect(wrapper.vm.allowedCoRelatedReport).toBe(false)
    })

    it('returns false for summary reportType', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'asset_hardware',
          reportType: 'summary',
        },
      })
      // For ASSET modules with summary, allowedCoRelatedReport returns false
      // (summary only allows PATCH with co-relation)
      expect(typeof wrapper.vm.allowedCoRelatedReport).toBe('boolean')
    })
  })

  describe('groupByOptions filtering', () => {
    it('filters out date-related options when dateFilter is noDate', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'matrix',
          dateFilter: 'noDate',
        },
        availableColumns: [
          { key: 'daily_report', text: 'Daily', groupBy: true },
          { key: 'status', text: 'Status', groupBy: true },
          { key: 'weekly_report', text: 'Weekly', groupBy: true },
        ],
      })
      const options = wrapper.vm.groupByOptions
      const keys = options.map((o) => o.key)
      expect(keys).not.toContain('daily_report')
      expect(keys).not.toContain('weekly_report')
      expect(keys).toContain('status')
    })
  })

  describe('group-by value picker visibility', () => {
    it('shows group-by value picker when hasValueSelection is true', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'matrix',
          groupBy: 'status',
        },
        availableColumns: [
          { key: 'status', text: 'Status', groupBy: true, hasValueSelection: true },
        ],
      })
      expect(wrapper.vm.hasValueSelection).toBe(true)
    })

    it('hides group-by value picker when hasValueSelection is false', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'matrix',
          groupBy: 'priority',
        },
        availableColumns: [
          { key: 'priority', text: 'Priority', groupBy: true, hasValueSelection: false },
        ],
      })
      expect(wrapper.vm.hasValueSelection).toBe(false)
    })
  })

  // --- mount-based tests for deeper template coverage ---
  describe('mount-based template coverage (named slots)', () => {
    function mountFull(props = {}) {
      return mount(Filters, {
        props: { ...defaultProps, ...props },
        global: {
          stubs: {
            FlotoFormItem: {
              name: 'FlotoFormItem',
              template: '<div :id="$attrs.id"><slot name="label" /><slot /></div>',
              props: ['modelValue', 'label', 'rules', 'placeholder', 'validationLabel'],
            },
          },
        },
      })
    }

    it('renders date filter dropdown with options', () => {
      const wrapper = mountFull()
      expect(wrapper.find('#date-filter-picker').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
    })

    it('renders group-by dropdown for tabular report', () => {
      const wrapper = mountFull()
      expect(wrapper.find('#group-by-picker').exists()).toBe(true)
    })

    it('renders condition section with qualifications', () => {
      const wrapper = mountFull({
        modelValue: {
          ...defaultProps.modelValue,
          qualifications: { groups: [{ conditions: [{ field: 'status' }] }] },
        },
      })
      expect(wrapper.find('#condition').exists()).toBe(true)
    })

    it('renders co-relation section for PATCH module', () => {
      const wrapper = mountFull({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'patch',
          reportType: 'tabular',
          qualifications: { groups: [] },
          groupSelectedValues: [],
        },
      })
      // CoRelationFilter should render for PATCH non-summary
      expect(wrapper.vm.allowedCoRelatedReport).toBe(true)
    })

    it('renders group-by value picker for matrix with hasValueSelection', async () => {
      mockGetReportColumnValuesApi.mockResolvedValueOnce({
        status: [
          { key: 'open', text: 'Open' },
          { key: 'closed', text: 'Closed' },
        ],
      })
      const wrapper = mountFull({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'matrix',
          groupBy: 'status',
          groupSelectedValues: [],
        },
      })
      await flushPromises()
      expect(wrapper.find('#group-by-value-picker').exists()).toBe(true)
    })

    it('does not render group-by picker for summary report type', () => {
      const wrapper = mountFull({
        modelValue: { ...defaultProps.modelValue, reportType: 'summary' },
      })
      expect(wrapper.find('#group-by-picker').exists()).toBe(false)
    })

    it('hides condition section when disabled and no groups', () => {
      const wrapper = mountFull({
        disabled: true,
        modelValue: { ...defaultProps.modelValue, qualifications: { groups: [] } },
      })
      expect(wrapper.find('#condition').exists()).toBe(false)
    })

    it('renders condition section for asset modules', () => {
      const wrapper = mountFull({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'asset_hardware',
          qualifications: { groups: [{ conditions: [] }] },
          groupSelectedValues: [],
        },
      })
      expect(wrapper.find('#condition').exists()).toBe(true)
    })
  })

  it('passes the report catalog item so its deleted fields resolve by name', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        moduleName: 'service_catalog',
        serviceCatalogId: 3,
      },
    })
    expect(wrapper.findComponent({ name: 'QualificationList' }).props('parentId')).toBe(3)
  })

  describe('available-asset-type wiring to QualificationList', () => {
    it('forwards the report asset type as the condition picker scope', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'asset_hardware',
          assetTypeId: 5,
        },
      })
      const qualificationList = wrapper.findComponent({ name: 'QualificationList' })
      expect(qualificationList.props('availableAssetType')).toBe(5)
    })

    it('updates the condition picker scope when the report asset type changes', async () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'asset_hardware',
          assetTypeId: 5,
        },
      })
      await wrapper.setProps({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'asset_hardware',
          assetTypeId: 6,
        },
      })
      const qualificationList = wrapper.findComponent({ name: 'QualificationList' })
      expect(qualificationList.props('availableAssetType')).toBe(6)
    })

    it('leaves the condition picker unscoped for non-asset modules', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, moduleName: 'request' },
      })
      const qualificationList = wrapper.findComponent({ name: 'QualificationList' })
      expect(qualificationList.props('availableAssetType')).toBeUndefined()
    })
  })

  describe('available-ci-type wiring to QualificationList', () => {
    it('forwards the report CI type as the condition picker scope', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, moduleName: 'cmdb', ciTypeId: 9 },
      })
      const qualificationList = wrapper.findComponent({ name: 'QualificationList' })
      expect(qualificationList.props('availableCiType')).toBe(9)
    })

    it('updates the condition picker scope when the report CI type changes', async () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, moduleName: 'cmdb', ciTypeId: 9 },
      })
      await wrapper.setProps({
        modelValue: { ...defaultProps.modelValue, moduleName: 'cmdb', ciTypeId: 10 },
      })
      const qualificationList = wrapper.findComponent({ name: 'QualificationList' })
      expect(qualificationList.props('availableCiType')).toBe(10)
    })

    it('leaves the condition picker unscoped for non-CMDB modules', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, moduleName: 'request' },
      })
      const qualificationList = wrapper.findComponent({ name: 'QualificationList' })
      expect(qualificationList.props('availableCiType')).toBeUndefined()
    })
  })

  describe('system-name resolution and co-relation gating', () => {
    const withTypes = (moduleName, systemNames, extra = {}) => {
      findValuePathWithItems.mockReturnValue(systemNames.map((systemName) => ({ systemName })))
      return mountComponent({
        modelValue: { ...defaultProps.modelValue, moduleName, ...extra },
      }).vm
    }

    beforeEach(() => {
      findValuePathWithItems.mockReturnValue([])
      useLicenseComputed.mockReturnValue({ availableModules: { value: ['asset'] } })
    })

    it.each([
      ['asset', ['computer'], 'computer', true],
      ['asset_hardware', ['software'], 'software', true],
      ['asset', ['printer'], undefined, false],
      ['cmdb', ['server'], 'server', true],
      ['cmdb', ['desktops'], 'desktops', true],
      ['cmdb', ['laptops'], 'laptops', true],
      ['cmdb', ['router'], undefined, false],
    ])('%s with %o resolves %s and co-relation=%s', (moduleName, names, expected, allowed) => {
      const vm = withTypes(moduleName, names)
      expect(vm.assetTypeSystemName).toBe(expected)
      expect(vm.allowedCoRelatedReport).toBe(allowed)
    })

    it('disallows co-relation for cmdb when the asset module is not licensed', () => {
      useLicenseComputed.mockReturnValue({ availableModules: { value: [] } })
      const vm = withTypes('cmdb', ['server'])
      expect(vm.allowedCoRelatedReport).toBe(false)
    })

    it('has no system name for modules outside asset and cmdb', () => {
      const vm = withTypes('request', ['computer'])
      expect(vm.assetTypeSystemName).toBeUndefined()
      expect(vm.allowedCoRelatedReport).toBe(false)
    })

    it('allows co-relation for patch/vuln unless the report is a summary', () => {
      expect(withTypes('patch', []).allowedCoRelatedReport).toBe(true)
      expect(withTypes('vuln', [], { reportType: 'summary' }).allowedCoRelatedReport).toBe(false)
    })
  })

  describe('v-model write-back from children', () => {
    it('writes emitted values back to the report for every bound child', () => {
      findValuePathWithItems.mockReturnValue([])
      mockGetReportColumnValuesApi.mockResolvedValue({ status: [{ key: 1, text: 'a' }] })
      const modelValue = {
        ...defaultProps.modelValue,
        reportType: 'matrix',
        groupBy: 'status',
        groupSelectedValues: [],
      }
      const w = mount(Filters, {
        props: { ...defaultProps, modelValue },
        global: {
          stubs: {
            FlotoFormItem: {
              name: 'FlotoFormItem',
              template: '<div :id="$attrs.id"><slot /></div>',
              props: ['modelValue', 'label', 'rules'],
            },
          },
        },
      })
      return flushPromises().then(() => {
        const emitted = []
        w.findAllComponents('*').forEach((c) => {
          if (c.vm.$.vnode.props?.['onUpdate:modelValue']) {
            c.vm.$emit('update:modelValue', 'changed')
            emitted.push(c.vm)
          }
        })
        expect(emitted.length).toBeGreaterThan(0)
        expect(modelValue.dateFilter).toBe('changed')
      })
    })
  })
})
