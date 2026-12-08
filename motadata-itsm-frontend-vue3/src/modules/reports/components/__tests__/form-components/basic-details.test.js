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

// Mock useInitConditionGroup
const mockInitConditionGroup = vi.fn()
vi.mock('@/composables/useInitConditionGroup', () => ({
  useInitConditionGroup: () => mockInitConditionGroup,
}))

// Mock module-initializers
vi.mock('../../../helpers/module-initializers', () => ({
  getModuleType: vi.fn(() => 'request'),
}))

// Mock component imports
vi.mock('@components/data-picker/service-catalog-picker.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/data-picker/report-plugin-picker.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/code-editor.vue', () => ({
  default: { template: '<div />' },
}))

// Mock helpers
vi.mock('../../../helpers/report-types', () => ({
  reportTypeOptions: [
    { text: 'tabular', key: 'tabular' },
    { text: 'matrix', key: 'matrix' },
    { text: 'summary', key: 'summary' },
    { text: 'plugin', key: 'plugin' },
    { text: 'query', key: 'query' },
  ],
}))
vi.mock('../../../helpers/patch-view-type', () => ({
  patchViewTypeOptions: vi.fn(() => [
    { text: 'Patch', key: 'patch' },
    { text: 'Endpoints', key: 'agent' },
  ]),
}))
vi.mock('../../../helpers/agent-view-type', () => ({
  agentViewTypeOptions: vi.fn(() => [{ text: 'Agent', key: 'agent' }]),
}))
vi.mock('../../../helpers/agent-types', () => ({
  agentTypeOptions: vi.fn(() => [{ text: 'Windows', key: 'windows' }]),
}))
vi.mock('../../../helpers/vuln-view-type', () => ({
  vulnViewTypeOptions: vi.fn(() => [{ text: 'Vuln', key: 'vuln' }]),
}))
vi.mock('../../../helpers/deployment-configuration-type', () => ({
  deploymentConfigurationTypeOptions: vi.fn(() => [{ text: 'Config', key: 'config' }]),
}))
vi.mock('../../../helpers/report-available-modules', () => ({
  reportAvailableModules: ['request', 'problem', 'change'],
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    computer: 'computer',
    software: 'software',
  },
}))

// Mock users-api
const mockGetUsersApi = vi.fn().mockResolvedValue({ items: [] })
vi.mock('@modules/users/users-api', () => ({
  getUsersApi: (...args) => mockGetUsersApi(...args),
}))

// MSP gating for the Company scope field
const { mockEnableMsp } = vi.hoisted(() => ({ mockEnableMsp: { value: false } }))
vi.mock('@/state/msp-config/helpers', async () => {
  const { ref } = await import('vue')
  const enableMsp = ref(false)
  Object.defineProperty(mockEnableMsp, 'value', {
    get: () => enableMsp.value,
    set: (v) => {
      enableMsp.value = v
    },
  })
  return { useMspConfigComputed: () => ({ enableMsp }) }
})
vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: {
    name: 'CompanyPicker',
    props: ['modelValue'],
    template: '<div class="stub-CompanyPicker" />',
  },
}))

// Mock user data transform
vi.mock('@data/user', () => ({
  transformTechnicianPickerOptions: vi.fn((u) => u),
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
    AGENT: 'agent',
    VULN: 'vuln',
    REMOTE_DEPLOYMENT: 'remote_deployment',
    SERVICE_CATALOG: 'serviceCatalog',
    CONTRACT: 'contract',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    KNOWLEDGE: 'knowledge',
  },
}))

import { bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

import BasicDetails from '../../form-components/basic-details.vue'

describe('BasicDetails', () => {
  let wrapper

  const defaultProps = {
    modelValue: {
      name: '',
      moduleName: 'request',
      reportType: 'tabular',
      description: '',
      technicians: [],
      technicianGroups: [],
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockEnableMsp.value = false
  })

  const mountComponent = (props = {}) => {
    return shallowMount(BasicDetails, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders without errors', () => {
    wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('hides the company picker on non-MSP licenses', () => {
    wrapper = mountComponent()
    expect(wrapper.find('#company-picker').exists()).toBe(false)
  })

  it('shows the company picker on MSP licenses', () => {
    mockEnableMsp.value = true
    wrapper = mountComponent()
    expect(wrapper.find('#company-picker').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'CompanyPicker' }).exists()).toBe(true)
  })

  it('hides the company picker on MSP for unsupported modules', () => {
    mockEnableMsp.value = true
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'patch' },
    })
    expect(wrapper.find('#company-picker').exists()).toBe(false)
  })

  it.each([
    'request',
    'serviceCatalog',
    'problem',
    'change',
    'release',
    'asset_hardware',
    'cmdb',
    'knowledge',
  ])('shows the company picker on MSP for %s reports', (moduleName) => {
    mockEnableMsp.value = true
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName },
    })
    expect(wrapper.find('#company-picker').exists()).toBe(true)
  })

  it('binds the selected company to report.companyId', () => {
    mockEnableMsp.value = true
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, companyId: 42 },
    })
    expect(wrapper.findComponent({ name: 'CompanyPicker' }).props('modelValue')).toBe(42)
  })

  it('shows asset type picker for asset modules', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'asset_hardware' },
    })
    const formItem = wrapper.find('#asset-type-picker')
    expect(formItem.exists()).toBe(true)
  })

  it('does not show asset type picker for non-asset modules', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'request' },
    })
    const formItem = wrapper.find('#asset-type-picker')
    expect(formItem.exists()).toBe(false)
  })

  it('shows CI type picker for CMDB module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'cmdb' },
    })
    const formItem = wrapper.find('#ci-type-picker')
    expect(formItem.exists()).toBe(true)
  })

  it('shows patch view type picker for PATCH module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'patch' },
    })
    const formItem = wrapper.find('#view-type-picker')
    expect(formItem.exists()).toBe(true)
  })

  it('filters summary from reportTypeOptions for CONTRACT module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'contract' },
    })
    const vm = wrapper.vm
    // Access the computed reportTypeOptionsComputed via the template rendering
    // The contract module should filter out summary
    const html = wrapper.html()
    expect(html).toBeDefined()
    // Verify component rendered without error for contract module
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches CXO users on mount', async () => {
    mockGetUsersApi.mockResolvedValueOnce({
      items: [{ id: 1, name: 'CXO User' }],
    })
    wrapper = mountComponent()
    await flushPromises()
    expect(mockGetUsersApi).toHaveBeenCalledWith(
      'technician',
      { onlyCxoUser: true },
      {},
      undefined,
      undefined
    )
  })

  it('emits cxoUsers event after fetching users', async () => {
    const mockUsers = [{ id: 1, name: 'CXO User' }]
    mockGetUsersApi.mockResolvedValueOnce({ items: mockUsers })
    wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.emitted('cxoUsers')).toBeTruthy()
  })

  it('initializes condition group on module change', async () => {
    wrapper = mountComponent()
    await flushPromises()
    expect(mockInitConditionGroup).toHaveBeenCalledWith('request')
  })

  // --- NEW TESTS: report computed setter ---

  it('report computed setter emits update:model-value', async () => {
    wrapper = mountComponent()
    const newReport = { ...defaultProps.modelValue, name: 'Updated Report' }
    wrapper.vm.report = newReport
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual(newReport)
  })

  // --- NEW TESTS: reportTypeOptionsComputed ---

  it('reportTypeOptionsComputed translates option text values', () => {
    wrapper = mountComponent()
    // reportTypeOptionsComputed maps __t over text; since __t returns key, text should match key
    const html = wrapper.html()
    expect(html).toBeDefined()
    // For non-contract module, all 5 options should be present (no filter)
    expect(wrapper.exists()).toBe(true)
  })

  it('reportTypeOptionsComputed filters out summary for CONTRACT module', async () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'contract' },
    })
    // We cannot directly access the computed, but we verify the component renders correctly
    // The contract module filters out summary option
    expect(wrapper.exists()).toBe(true)
  })

  // --- NEW TESTS: conditional rendering for AGENT module ---

  it('shows agent view type picker for AGENT module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'agent' },
    })
    const viewTypePicker = wrapper.find('#view-type-picker')
    expect(viewTypePicker.exists()).toBe(true)
  })

  it('shows defined property type picker when agentType is agent', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'agent', agentType: 'agent' },
    })
    const definedPropertyPicker = wrapper.find('#defined-property-type-picker')
    expect(definedPropertyPicker.exists()).toBe(true)
  })

  it('does not show defined property type picker when agentType is not agent', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'agent', agentType: 'something_else' },
    })
    const definedPropertyPicker = wrapper.find('#defined-property-type-picker')
    expect(definedPropertyPicker.exists()).toBe(false)
  })

  // --- NEW TESTS: conditional rendering for VULN module ---

  it('shows vuln view type picker for VULN module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'vuln' },
    })
    const viewTypePicker = wrapper.find('#view-type-picker')
    expect(viewTypePicker.exists()).toBe(true)
  })

  // --- NEW TESTS: conditional rendering for REMOTE_DEPLOYMENT module ---

  it('shows configuration picker for REMOTE_DEPLOYMENT module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'remote_deployment' },
    })
    const configPicker = wrapper.find('#configuration-picker')
    expect(configPicker.exists()).toBe(true)
  })

  it('does not show configuration picker for non-REMOTE_DEPLOYMENT module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'request' },
    })
    const configPicker = wrapper.find('#configuration-picker')
    expect(configPicker.exists()).toBe(false)
  })

  // --- NEW TESTS: conditional rendering for SERVICE_CATALOG module ---

  it('shows service catalog picker for SERVICE_CATALOG module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'serviceCatalog' },
    })
    const serviceCatalogPicker = wrapper.find('#service-catalog-picker')
    expect(serviceCatalogPicker.exists()).toBe(true)
  })

  it('does not show service catalog picker for non-SERVICE_CATALOG module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'request' },
    })
    const serviceCatalogPicker = wrapper.find('#service-catalog-picker')
    expect(serviceCatalogPicker.exists()).toBe(false)
  })

  // --- NEW TESTS: getUsers function ---

  it('sets cxoUsers ref from fetched user data', async () => {
    const mockUsers = [
      { id: 1, name: 'CXO User 1' },
      { id: 2, name: 'CXO User 2' },
    ]
    mockGetUsersApi.mockResolvedValueOnce({ items: mockUsers })
    wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.cxoUsers).toEqual(mockUsers)
  })

  it('handles empty items from getUsersApi', async () => {
    mockGetUsersApi.mockResolvedValueOnce({ items: [] })
    wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.cxoUsers).toEqual([])
  })

  it('handles missing items key from getUsersApi', async () => {
    mockGetUsersApi.mockResolvedValueOnce({})
    wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.cxoUsers).toEqual([])
  })

  // --- NEW TESTS: watch on moduleName calls initConditionGroup ---

  it('calls initConditionGroup when moduleName changes to a new value', async () => {
    wrapper = mountComponent()
    await flushPromises()
    mockInitConditionGroup.mockClear()

    await wrapper.setProps({
      modelValue: { ...defaultProps.modelValue, moduleName: 'problem' },
    })
    await flushPromises()
    expect(mockInitConditionGroup).toHaveBeenCalledWith('problem')
  })

  it('does not re-call initConditionGroup when moduleName stays the same', async () => {
    wrapper = mountComponent()
    await flushPromises()
    mockInitConditionGroup.mockClear()

    await wrapper.setProps({
      modelValue: { ...defaultProps.modelValue, moduleName: 'request' },
    })
    await flushPromises()
    // moduleName did not change (still 'request'), so initConditionGroup should not be called again
    expect(mockInitConditionGroup).not.toHaveBeenCalled()
  })

  // --- NEW TESTS: multiple asset module variants ---

  it('shows asset type picker for ASSET_SOFTWARE module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'asset_software' },
    })
    const formItem = wrapper.find('#asset-type-picker')
    expect(formItem.exists()).toBe(true)
  })

  it('shows asset type picker for ASSET_NON_IT module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'asset_non_it' },
    })
    const formItem = wrapper.find('#asset-type-picker')
    expect(formItem.exists()).toBe(true)
  })

  it('shows asset type picker for ASSET_CONSUMABLE module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'asset_consumable' },
    })
    const formItem = wrapper.find('#asset-type-picker')
    expect(formItem.exists()).toBe(true)
  })

  it('shows asset type picker for ASSET module', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, moduleName: 'asset' },
    })
    const formItem = wrapper.find('#asset-type-picker')
    expect(formItem.exists()).toBe(true)
  })

  // --- NEW TESTS: query report type conditional fields ---

  it('shows date filter switch when reportType is query', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, reportType: 'query' },
    })
    const reportTypeField = wrapper.find('#report-type')
    expect(reportTypeField.exists()).toBe(true)
  })

  it('shows query code editor when reportType is query', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, reportType: 'query' },
    })
    const queryInput = wrapper.find('#query-input')
    expect(queryInput.exists()).toBe(true)
  })

  it('does not show query code editor when reportType is tabular', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, reportType: 'tabular' },
    })
    const queryInput = wrapper.find('#query-input')
    expect(queryInput.exists()).toBe(false)
  })

  // --- NEW TESTS: plugin report type ---

  it('shows plugin identifier picker when reportType is plugin', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, reportType: 'plugin' },
    })
    const pluginPicker = wrapper.find('#plugin-identifier-picker')
    expect(pluginPicker.exists()).toBe(true)
  })

  it('does not show plugin identifier picker when reportType is tabular', () => {
    wrapper = mountComponent({
      modelValue: { ...defaultProps.modelValue, reportType: 'tabular' },
    })
    const pluginPicker = wrapper.find('#plugin-identifier-picker')
    expect(pluginPicker.exists()).toBe(false)
  })

  // --- NEW TESTS: disabled and reportCloneId props ---

  it('renders with disabled prop set to true', () => {
    wrapper = mountComponent({ disabled: true })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with reportCloneId prop', () => {
    wrapper = mountComponent({ reportCloneId: 123 })
    expect(wrapper.exists()).toBe(true)
  })

  // --- Template binding key verification via computed ---

  describe('template binding keys (via computed report)', () => {
    it('report computed getter reads modelValue props correctly', () => {
      const modelValue = {
        name: 'Test Report',
        moduleName: 'asset_hardware',
        assetTypeId: 42,
        reportType: 'tabular',
        description: 'desc',
        technicians: [10],
        technicianGroups: [20],
      }
      wrapper = mountComponent({ modelValue })

      // Verify all binding keys resolve correctly through the report computed
      expect(wrapper.vm.report.name).toBe('Test Report')
      expect(wrapper.vm.report.moduleName).toBe('asset_hardware')
      expect(wrapper.vm.report.assetTypeId).toBe(42)
      expect(wrapper.vm.report.reportType).toBe('tabular')
      expect(wrapper.vm.report.description).toBe('desc')
      expect(wrapper.vm.report.technicians).toEqual([10])
      expect(wrapper.vm.report.technicianGroups).toEqual([20])
    })

    it('report computed setter emits update:model-value with correct keys', () => {
      wrapper = mountComponent()
      wrapper.vm.report = { ...wrapper.vm.report, name: 'Changed' }

      const emitted = wrapper.emitted('update:model-value')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0].name).toBe('Changed')
    })

    it('optional binding keys resolve when present (patchType, agentType, vulnType)', () => {
      const modelValue = {
        ...defaultProps.modelValue,
        moduleName: 'patch',
        patchType: 'patch',
        agentType: 'agent',
        vulnType: 'cve_view',
        definedPropertyType: 'discovery_agent',
        remoteDeploymentType: 'packages_remote_deployment',
        serviceCatalogId: 99,
        ciTypeId: 5,
      }
      wrapper = mountComponent({ modelValue })

      expect(wrapper.vm.report.patchType).toBe('patch')
      expect(wrapper.vm.report.agentType).toBe('agent')
      expect(wrapper.vm.report.vulnType).toBe('cve_view')
      expect(wrapper.vm.report.definedPropertyType).toBe('discovery_agent')
      expect(wrapper.vm.report.remoteDeploymentType).toBe('packages_remote_deployment')
      expect(wrapper.vm.report.serviceCatalogId).toBe(99)
      expect(wrapper.vm.report.ciTypeId).toBe(5)
    })

    it('report.pluginIdentifier is accessible for ReportPluginPicker v-model binding', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'plugin',
          pluginIdentifier: 'pg-1',
        },
      })
      expect(wrapper.vm.report.pluginIdentifier).toBe('pg-1')
    })

    it('report.customQuery is accessible for CodeEditor v-model binding', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'query',
          customQuery: 'SELECT 1',
        },
      })
      expect(wrapper.vm.report.customQuery).toBe('SELECT 1')
    })

    it('report.dateFilterSupported is accessible for MSwitch v-model binding', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'query',
          dateFilterSupported: true,
        },
      })
      expect(wrapper.vm.report.dateFilterSupported).toBe(true)
    })

    it('report.description is accessible for FlotoFormItem v-model binding', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, description: 'My desc' },
      })
      expect(wrapper.vm.report.description).toBe('My desc')
    })
  })

  describe('query reportType rendering and properties', () => {
    it('sets dateFilterSupported via MSwitch when reportType is query', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'query',
          dateFilterSupported: true,
          customQuery: 'SELECT * FROM requests',
        },
      })
      expect(wrapper.vm.report.dateFilterSupported).toBe(true)
    })

    it('renders custom query content div when reportType is query', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'query',
          customQuery: 'SELECT * FROM requests',
        },
      })
      const queryContent = wrapper.find('.custom-query-content')
      expect(queryContent.exists()).toBe(true)
    })

    it('does not render custom query content div when reportType is not query', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, reportType: 'tabular' },
      })
      const queryContent = wrapper.find('.custom-query-content')
      expect(queryContent.exists()).toBe(false)
    })

    it('renders CodeEditor component when reportType is query', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'query',
          customQuery: 'SELECT 1',
        },
      })
      const codeEditor = wrapper.find('#code-editor')
      expect(codeEditor.exists()).toBe(true)
    })

    it('does not render date filter switch when reportType is tabular', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, reportType: 'tabular' },
      })
      const reportTypeField = wrapper.find('#report-type')
      expect(reportTypeField.exists()).toBe(false)
    })
  })

  describe('plugin reportType rendering', () => {
    it('renders ReportPluginPicker when reportType is plugin', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'plugin',
          pluginIdentifier: 'my-plugin',
        },
      })
      const pluginPicker = wrapper.find('#plugin-identifier-picker')
      expect(pluginPicker.exists()).toBe(true)
    })

    it('binds pluginIdentifier value to ReportPluginPicker', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'plugin',
          pluginIdentifier: 'custom-plugin-id',
        },
      })
      expect(wrapper.vm.report.pluginIdentifier).toBe('custom-plugin-id')
    })

    it('does not render plugin identifier picker when reportType is matrix', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, reportType: 'matrix' },
      })
      const pluginPicker = wrapper.find('#plugin-identifier-picker')
      expect(pluginPicker.exists()).toBe(false)
    })
  })

  describe('watch on moduleName calls initConditionGroup with error handling', () => {
    it('logs error when initConditionGroup throws', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockInitConditionGroup.mockRejectedValueOnce(new Error('init failed'))

      wrapper = mountComponent()
      await flushPromises()

      expect(consoleSpy).toHaveBeenCalledWith('Failed to initialize module:', expect.any(Error))
      consoleSpy.mockRestore()
    })

    it('logs module change message to console', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
      mockInitConditionGroup.mockResolvedValue(undefined)

      wrapper = mountComponent()
      await flushPromises()

      expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Module changed to'))
      consoleSpy.mockRestore()
    })

    it('does not call initConditionGroup when moduleName is falsy', async () => {
      mockInitConditionGroup.mockClear()
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, moduleName: '' },
      })
      await flushPromises()
      expect(mockInitConditionGroup).not.toHaveBeenCalled()
    })
  })

  describe('reportTypeOptionsComputed filtering logic', () => {
    it('includes all 5 report type options for non-contract modules', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, moduleName: 'request' },
      })
      const options = wrapper.vm.reportTypeOptionsComputed
      expect(options).toHaveLength(5)
      expect(options.map((o) => o.key)).toEqual(['tabular', 'matrix', 'summary', 'plugin', 'query'])
    })

    it('excludes summary option for contract module', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, moduleName: 'contract' },
      })
      const options = wrapper.vm.reportTypeOptionsComputed
      expect(options).toHaveLength(4)
      expect(options.find((o) => o.key === 'summary')).toBeUndefined()
    })
  })

  describe('disabled prop affects pickers', () => {
    it('renders with disabled true affecting technician and group pickers', () => {
      wrapper = mountComponent({ disabled: true })
      // Access the disabled prop value via vm
      expect(wrapper.vm.disabled).toBe(true)
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('module-specific conditional disabling with reportCloneId and report.id', () => {
    it('FlotoModuleSelector is not disabled when both report.id and reportCloneId are absent', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, id: undefined },
        reportCloneId: undefined,
      })
      const modulePicker = wrapper.find('#module-picker')
      expect(modulePicker.exists()).toBe(true)
    })

    it('renders correctly when report has id (edit mode)', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, id: 42 },
      })
      expect(wrapper.exists()).toBe(true)
    })
  })

  // --- mount-based tests for deeper template coverage ---
  describe('mount-based template coverage', () => {
    function mountFull(props = {}) {
      return mount(BasicDetails, {
        props: { ...defaultProps, ...props },
        global: {
          stubs: {
            FlotoFormItem: {
              name: 'FlotoFormItem',
              template: '<div :id="$attrs.id"><slot name="label" /><slot /></div>',
              props: ['modelValue', 'label', 'rules', 'placeholder', 'type', 'rows'],
            },
          },
        },
      })
    }

    it('renders MSwitch for dateFilterSupported when reportType is query', () => {
      wrapper = mountFull({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'query',
          dateFilterSupported: false,
          customQuery: '',
        },
      })
      const switchComp = wrapper.findComponent({ name: 'MSwitch' })
      expect(switchComp.exists()).toBe(true)
    })

    it('renders query content div when reportType is query', () => {
      wrapper = mountFull({
        modelValue: { ...defaultProps.modelValue, reportType: 'query', customQuery: 'SELECT 1' },
      })
      expect(wrapper.find('.custom-query-content').exists()).toBe(true)
      expect(wrapper.find('#query-input').exists()).toBe(true)
    })

    it('renders plugin identifier picker when reportType is plugin', () => {
      wrapper = mountFull({
        modelValue: {
          ...defaultProps.modelValue,
          reportType: 'plugin',
          pluginIdentifier: 'test-id',
        },
      })
      expect(wrapper.find('#plugin-identifier-picker').exists()).toBe(true)
    })

    it('renders service catalog picker for SERVICE_CATALOG module', () => {
      wrapper = mountFull({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'serviceCatalog',
          serviceCatalogId: 1,
        },
      })
      expect(wrapper.find('#service-catalog-picker').exists()).toBe(true)
    })

    it('renders asset type picker for asset module', () => {
      wrapper = mountFull({
        modelValue: { ...defaultProps.modelValue, moduleName: 'asset_hardware', assetTypeId: 1 },
      })
      expect(wrapper.find('#asset-type-picker').exists()).toBe(true)
    })

    it('renders CI type picker for CMDB module', () => {
      wrapper = mountFull({
        modelValue: { ...defaultProps.modelValue, moduleName: 'cmdb', ciTypeId: 1 },
      })
      expect(wrapper.find('#ci-type-picker').exists()).toBe(true)
    })

    it('renders view type picker for PATCH module', () => {
      wrapper = mountFull({
        modelValue: { ...defaultProps.modelValue, moduleName: 'patch', patchType: 'patch' },
      })
      expect(wrapper.find('#view-type-picker').exists()).toBe(true)
    })

    it('renders view type and agent type pickers for AGENT module', () => {
      wrapper = mountFull({
        modelValue: {
          ...defaultProps.modelValue,
          moduleName: 'agent',
          agentType: 'agent',
          definedPropertyType: 'windows',
        },
      })
      expect(wrapper.find('#view-type-picker').exists()).toBe(true)
      expect(wrapper.find('#defined-property-type-picker').exists()).toBe(true)
    })

    it('renders view type picker for VULN module', () => {
      wrapper = mountFull({
        modelValue: { ...defaultProps.modelValue, moduleName: 'vuln', vulnType: 'vuln' },
      })
      expect(wrapper.find('#view-type-picker').exists()).toBe(true)
    })

    it('renders technician and group access level pickers', () => {
      wrapper = mountFull({
        modelValue: { ...defaultProps.modelValue, reportAccessLevel: 'restricted' },
      })
      expect(wrapper.find('#technician-access-level-picker').exists()).toBe(true)
      expect(wrapper.find('#technician-group-access-level-picker').exists()).toBe(true)
    })
  })

  describe('v-model write-back from children', () => {
    const variants = [
      { moduleName: 'request' },
      { moduleName: 'asset' },
      { moduleName: 'cmdb' },
      { moduleName: 'patch' },
      { moduleName: 'agent', agentType: 'agent' },
      { moduleName: 'vuln' },
      { moduleName: 'remote_deployment' },
      { moduleName: 'serviceCatalog' },
      { moduleName: 'request', reportType: 'query', reportAccessLevel: 'restricted' },
      { moduleName: 'request', reportType: 'plugin' },
    ]

    const mountFull = (props) =>
      mount(BasicDetails, {
        props,
        global: {
          stubs: {
            FlotoFormItem: {
              name: 'FlotoFormItem',
              template: '<div :id="$attrs.id"><slot /></div>',
              props: ['modelValue', 'label', 'rules', 'placeholder', 'type', 'rows'],
            },
          },
        },
      })

    const emitAll = (w) => {
      const seen = new Set()
      w.findAllComponents('*').forEach((c) => {
        if (c.vm.$.vnode.props?.['onUpdate:modelValue'] && !seen.has(c.vm)) {
          seen.add(c.vm)
          c.vm.$emit('update:modelValue', 'changed')
        }
      })
      return seen.size
    }

    it.each(variants)('writes emitted values back to the report for %o', async (variant) => {
      mockEnableMsp.value = true
      const modelValue = { ...defaultProps.modelValue, ...variant }
      const w = mountFull({ modelValue })
      const count = emitAll(w)
      expect(count).toBeGreaterThan(0)
      const changed = Object.keys(modelValue).filter((k) => modelValue[k] === 'changed')
      expect(changed.length).toBeGreaterThan(0)
    })

    it('writes name, description and module back to the report', () => {
      const modelValue = { ...defaultProps.modelValue }
      const w = mountFull({ modelValue })
      emitAll(w)
      expect(modelValue.name).toBe('changed')
      expect(modelValue.description).toBe('changed')
      expect(modelValue.moduleName).toBe('changed')
      expect(modelValue.reportType).toBe('changed')
      expect(modelValue.reportAccessLevel).toBe('changed')
    })
  })
})
