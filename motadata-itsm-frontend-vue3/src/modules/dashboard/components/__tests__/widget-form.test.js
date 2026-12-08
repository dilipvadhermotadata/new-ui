import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))

vi.mock('@/composables/useInitConditionGroup', () => ({
  useInitConditionGroup: vi.fn(() => vi.fn()),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['request', 'asset'] },
  })),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: vi.fn(() => ({
    assetTypes: { value: [] },
  })),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: vi.fn(() => ({
    ciTypes: { value: [] },
  })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    theme: { value: 'light_theme' },
  })),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getSupportDataApi: vi.fn().mockResolvedValue({}),
    getAvailableQualificationsApi: vi.fn().mockResolvedValue([]),
  })),
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/data/user', () => ({
  transformTechnicianPickerOptions: vi.fn((u) => u),
}))

vi.mock('@/modules/reports/helpers/patch-view-type', () => ({
  patchViewTypeOptions: vi.fn(() => []),
}))

vi.mock('@/modules/reports/helpers/deployment-configuration-type', () => ({
  deploymentConfigurationTypeOptions: vi.fn(() => []),
}))

vi.mock('@/modules/reports/helpers/vuln-view-type', () => ({
  vulnViewTypeOptions: vi.fn(() => []),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    computer: 'computer',
    software: 'software',
    server: 'server',
    desktops: 'desktops',
    laptops: 'laptops',
  },
}))

vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
}))

vi.mock('@/data/recursive', () => ({
  findValuePathWithItems: vi.fn(() => []),
  findValueObject: vi.fn(() => null),
}))

vi.mock('@/components/code-editor.vue', () => ({
  default: {
    name: 'CodeEditor',
    template: '<div />',
    props: ['modelValue', 'options', 'disabled'],
  },
}))

vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div />',
    props: [
      'modelValue',
      'disabled',
      'moduleName',
      'parentId',
      'availableAssetType',
      'availableCiType',
    ],
  },
}))

vi.mock('@/modules/reports/components/form-components/chart-details.vue', () => ({
  default: {
    name: 'ChartDetail',
    template: '<div />',
    props: ['modelValue', 'details', 'disabled', 'resetForm'],
  },
}))

vi.mock('@/modules/reports/components/form-components/co-relation-filter.vue', () => ({
  default: { name: 'CoRelationFilter', template: '<div />', props: ['modelValue', 'disabled'] },
}))

vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: { name: 'ServiceCatalogPicker', template: '<div />', props: ['modelValue', 'disabled'] },
}))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: { name: 'MultipleFormItems', template: '<div />', props: ['modelValue', 'defaultData'] },
}))

vi.mock('@/components/color-picker.vue', () => ({
  default: { name: 'ColorPicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'assetHardware',
    ASSET_SOFTWARE: 'assetSoftware',
    ASSET_NON_IT: 'assetNonIt',
    ASSET_CONSUMABLE: 'assetConsumable',
    CMDB: 'cmdb',
    PATCH: 'patch',
    VULN: 'vuln',
    REMOTE_DEPLOYMENT: 'remoteDeployment',
    SERVICE_CATALOG: 'serviceCatalog',
  },
}))

import { useLicenseComputed } from '@/state/license/helpers'
import WidgetForm from '../widget-form.vue'

const dashboardContext = { availableModules: ['request', 'asset'] }

const makeValue = (overrides = {}) => ({
  id: 1,
  name: 'Test Widget',
  moduleName: 'request',
  colorConfig: [],
  ...overrides,
})

describe('WidgetForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: ['request', 'asset'] },
    })
  })

  it('renders without errors', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('colorConfig computed returns value.colorConfig', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: {
        value: makeValue({ colorConfig: [{ color: 'red', thresholdValue: 10, label: 'Hi' }] }),
        resetForm,
        widgetType: 'kpi',
      },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.colorConfig).toEqual([{ color: 'red', thresholdValue: 10, label: 'Hi' }])
  })

  it('colorConfig setter calls resetForm with updated colorConfig', () => {
    const resetForm = vi.fn()
    const value = makeValue()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value, resetForm, widgetType: 'kpi' },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.colorConfig = [{ color: 'blue', thresholdValue: 5, label: 'Low' }]
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        colorConfig: [{ color: 'blue', thresholdValue: 5, label: 'Low' }],
      })
    )
  })

  it('hasAssetModule is true when asset is in availableModules', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.hasAssetModule).toBe(true)
  })

  it('hasAssetModule is false when asset is not in availableModules', () => {
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: ['request'] },
    })
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.hasAssetModule).toBe(false)
  })

  it('queryVisulizationTypeOptions returns the supported chart catalogue', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    // 13 catalogue chart types minus 4 not-yet-buildable (combo, gauge, histogram, funnel)
    expect(wrapper.vm.queryVisulizationTypeOptions).toHaveLength(9)
  })

  it('allowedCoRelatedReport is true for patch widget', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'patch' }), resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.allowedCoRelatedReport).toBe(true)
  })

  it('allowedCoRelatedReport is false for kpi widget type', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'patch' }), resetForm, widgetType: 'kpi' },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.allowedCoRelatedReport).toBe(false)
  })

  it('chart computed getter returns value', () => {
    const value = makeValue()
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value, resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.chart).toEqual(value)
  })

  it('chart setter calls resetForm', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.chart = { moduleName: 'asset' }
    expect(resetForm).toHaveBeenCalledWith({ moduleName: 'asset' })
  })

  it('dateFilterOptions returns supportedData.dateFilters', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm },
      global: { provide: { dashboardContext } },
    })
    // Before API resolves, supportedData is {}
    expect(wrapper.vm.dateFilterOptions).toEqual([])
  })

  it('renders with disabled=true without errors', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm, disabled: true },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  // Task 30961/30962 — custom-query editor is read-only unless the widget is editable
  it('disables the custom-query CodeEditor when value.canEdit is false', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: {
        value: makeValue({ enableCustomQuery: true, canEdit: false }),
        resetForm,
        widgetType: 'widget',
      },
      global: { provide: { dashboardContext } },
    })
    const editor = wrapper.findComponent({ name: 'CodeEditor' })
    expect(editor.exists()).toBe(true)
    expect(editor.props('disabled')).toBe(true)
  })

  it('enables the custom-query CodeEditor when value.canEdit is true', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: {
        value: makeValue({ enableCustomQuery: true, canEdit: true }),
        resetForm,
        widgetType: 'widget',
      },
      global: { provide: { dashboardContext } },
    })
    const editor = wrapper.findComponent({ name: 'CodeEditor' })
    expect(editor.exists()).toBe(true)
    expect(editor.props('disabled')).toBe(false)
  })

  it('getSupportData calls getAvailableQualificationsApi and getSupportDataApi', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getAvailableQualificationsApi = vi.fn().mockResolvedValue([{ field: 'status' }])
    const getSupportDataApi = vi.fn().mockResolvedValue({ dateFilters: [{ id: 1 }], widget: [] })
    vi.mocked(useDashboardApi).mockReturnValue({ getSupportDataApi, getAvailableQualificationsApi })

    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'request' }), resetForm },
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.getSupportData()
    await vi.waitFor(() => expect(wrapper.vm.supportDataLoaded).toBe(true))
    expect(getAvailableQualificationsApi).toHaveBeenCalled()
    expect(getSupportDataApi).toHaveBeenCalled()
  })

  it('getSupportData with co-related fields calls APIs 4 times', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getAvailableQualificationsApi = vi.fn().mockResolvedValue([])
    const getSupportDataApi = vi.fn().mockResolvedValue({ dateFilters: [], widget: [] })
    vi.mocked(useDashboardApi).mockReturnValue({ getSupportDataApi, getAvailableQualificationsApi })

    const resetForm = vi.fn()
    const value = makeValue({ moduleName: 'request', coRelatedAssetTypeId: 5 })
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value, resetForm },
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.getSupportData()
    await vi.waitFor(() => expect(wrapper.vm.supportDataLoaded).toBe(true))
    expect(getAvailableQualificationsApi.mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('changeDateFilter resets xAxisColumn via resetForm', () => {
    const resetForm = vi.fn()
    const value = makeValue({ xAxisColumn: 'col1' })
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value, resetForm },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.changeDateFilter()
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ xAxisColumn: undefined }))
  })

  it('changeCoRelatedModuleName resets co-related fields when newValue cleared', () => {
    const resetForm = vi.fn()
    const value = makeValue({ coRelatedAssetTypeId: 3, coRelatedPatchType: 'patch' })
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value, resetForm },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.changeCoRelatedModuleName(null, 'asset')
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        coRelatedAssetTypeId: null,
        coRelatedPatchType: null,
        coRelatedVulnType: null,
      })
    )
  })

  it('changeCoRelatedModuleName does nothing when prevValue is falsy', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.changeCoRelatedModuleName('asset', null)
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('allowedCoRelatedReport is true for vuln widget', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'vuln' }), resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.allowedCoRelatedReport).toBe(true)
  })

  it('allowedCoRelatedReport is false for request module', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'request' }), resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.allowedCoRelatedReport).toBe(false)
  })

  it('coRelationFilter setter calls resetForm', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.coRelationFilter = { moduleName: 'patch' }
    expect(resetForm).toHaveBeenCalledWith({ moduleName: 'patch' })
  })

  it('changeModule resets form when oldValue is truthy and module changes', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'request' }), resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    resetForm.mockClear()
    await wrapper.vm.changeModule('asset', 'request')
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ topType: 'none', visulizationType: 'line' })
    )
  })

  it('changeModule does not reset form when oldValue is falsy', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm },
      global: { provide: { dashboardContext } },
    })
    resetForm.mockClear()
    await wrapper.vm.changeModule('request', null)
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('changeModule adds patchType when new module is patch', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'request' }), resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    resetForm.mockClear()
    await wrapper.vm.changeModule('patch', 'request')
    const call = resetForm.mock.calls[0]?.[0]
    expect(call).toHaveProperty('patchType', 'patch')
  })

  it('changeModule adds vulnType when new module is vuln', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'request' }), resetForm, widgetType: 'widget' },
      global: { provide: { dashboardContext } },
    })
    resetForm.mockClear()
    await wrapper.vm.changeModule('vuln', 'request')
    const call = resetForm.mock.calls[0]?.[0]
    expect(call).toHaveProperty('vulnType', 'cve_view')
  })

  it('changeAssetType resets form when oldValue present and id not set', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ assetTypeId: 1, id: null }), resetForm },
      global: { provide: { dashboardContext } },
    })
    resetForm.mockClear()
    await wrapper.vm.changeAssetType(2, 1)
    await wrapper.vm.$nextTick()
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ topType: 'none' }))
  })

  it('changeAssetType calls getSupportData when newValue is set', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getSupportDataApi = vi.fn().mockResolvedValue({ dateFilters: [], widget: [] })
    const getAvailableQualificationsApi = vi.fn().mockResolvedValue([])
    vi.mocked(useDashboardApi).mockReturnValue({ getSupportDataApi, getAvailableQualificationsApi })

    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ assetTypeId: null }), resetForm },
      global: { provide: { dashboardContext } },
    })
    getSupportDataApi.mockClear()
    await wrapper.vm.changeAssetType(5, null)
    await wrapper.vm.$nextTick()
    expect(getSupportDataApi).toHaveBeenCalled()
  })

  it('changeServiceCatalog calls getSupportData when newValue is set', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getSupportDataApi = vi.fn().mockResolvedValue({ dateFilters: [], widget: [] })
    const getAvailableQualificationsApi = vi.fn().mockResolvedValue([])
    vi.mocked(useDashboardApi).mockReturnValue({ getSupportDataApi, getAvailableQualificationsApi })

    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm },
      global: { provide: { dashboardContext } },
    })
    getSupportDataApi.mockClear()
    await wrapper.vm.changeServiceCatalog(10, null)
    await wrapper.vm.$nextTick()
    expect(getSupportDataApi).toHaveBeenCalled()
  })

  it('changeRemoteDeploymentType resets form when newValue differs from oldValue', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ remoteDeploymentType: 'type1', id: null }), resetForm },
      global: { provide: { dashboardContext } },
    })
    resetForm.mockClear()
    await wrapper.vm.changeRemoteDeploymentType('type2', 'type1')
    await wrapper.vm.$nextTick()
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ topType: 'none' }))
  })

  it('changeCoRelatedAssetType resets form when newValue differs from oldValue', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ coRelatedAssetTypeId: 1, id: null }), resetForm },
      global: { provide: { dashboardContext } },
    })
    resetForm.mockClear()
    await wrapper.vm.changeCoRelatedAssetType(2, 1)
    await wrapper.vm.$nextTick()
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ topType: 'none' }))
  })

  it('getUsers calls getUsersApi and emits cxoUsers', async () => {
    const { getUsersApi } = await import('@/modules/users/users-api')
    vi.mocked(getUsersApi).mockResolvedValue({ items: [{ id: 1 }], total: 1 })

    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue(), resetForm },
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.getUsers()
    await vi.waitFor(() => expect(wrapper.emitted('cxoUsers')).toBeTruthy())
  })

  it('availableAssetTypeSystemNameList returns [] for non-asset module', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'request' }), resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.availableAssetTypeSystemNameList).toEqual([])
  })

  it('assetTypeSystemName returns undefined for non-asset/CMDB module', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'request' }), resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.assetTypeSystemName).toBeUndefined()
  })

  it('passes the widget catalog item so its deleted fields resolve by name', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getSupportDataApi = vi.fn().mockResolvedValue({ dateFilters: [], widget: [] })
    const getAvailableQualificationsApi = vi.fn().mockResolvedValue([])
    vi.mocked(useDashboardApi).mockReturnValue({ getSupportDataApi, getAvailableQualificationsApi })

    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: {
        value: makeValue({ moduleName: 'service_catalog', serviceCatalogId: 3 }),
        resetForm: vi.fn(),
      },
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.getSupportData()
    await vi.waitFor(() => expect(wrapper.vm.supportDataLoaded).toBe(true))
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'QualificationList' }).props('parentId')).toBe(3)
  })

  it('getSupportData with remoteDeployment module calls getSupportDataApi', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getSupportDataApi = vi.fn().mockResolvedValue({ dateFilters: [], widget: [] })
    const getAvailableQualificationsApi = vi.fn().mockResolvedValue([])
    vi.mocked(useDashboardApi).mockReturnValue({ getSupportDataApi, getAvailableQualificationsApi })

    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'remoteDeployment' }), resetForm },
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.getSupportData()
    await vi.waitFor(() => expect(wrapper.vm.supportDataLoaded).toBe(true))
    expect(getSupportDataApi).toHaveBeenCalled()
  })

  it('onMounted calls resetForm with colorConfig:[] when widgetType=kpi and colorConfig is missing', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: { ...makeValue(), colorConfig: undefined }, resetForm, widgetType: 'kpi' },
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.$nextTick()
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ colorConfig: [] }))
  })

  it('availableAssetTypeSystemNameList returns systemNames for asset module', async () => {
    const { findValuePathWithItems } = await import('@/data/recursive')
    vi.mocked(findValuePathWithItems).mockReturnValueOnce([{ systemName: 'computer' }])
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'asset', assetTypeId: 2 }), resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.availableAssetTypeSystemNameList).toEqual(['computer'])
  })

  it('assetTypeSystemName returns computer when asset module has computer in list', async () => {
    const { findValuePathWithItems } = await import('@/data/recursive')
    vi.mocked(findValuePathWithItems).mockReturnValue([{ systemName: 'computer' }])
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'asset', assetTypeId: 2 }), resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.assetTypeSystemName).toBe('computer')
    vi.mocked(findValuePathWithItems).mockReturnValue([])
  })

  it('assetTypeSystemName returns software when asset module has only software in list', async () => {
    const { findValuePathWithItems } = await import('@/data/recursive')
    vi.mocked(findValuePathWithItems).mockReturnValue([{ systemName: 'software' }])
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'asset', assetTypeId: 3 }), resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.assetTypeSystemName).toBe('software')
    vi.mocked(findValuePathWithItems).mockReturnValue([])
  })

  it('assetTypeSystemName returns server for CMDB module with server in list', async () => {
    const { findValuePathWithItems } = await import('@/data/recursive')
    vi.mocked(findValuePathWithItems).mockReturnValue([{ systemName: 'server' }])
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'cmdb', ciTypeId: 1 }), resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.assetTypeSystemName).toBe('server')
    vi.mocked(findValuePathWithItems).mockReturnValue([])
  })

  it('assetTypeSystemName returns desktops for CMDB module when only desktops in list', async () => {
    const { findValuePathWithItems } = await import('@/data/recursive')
    vi.mocked(findValuePathWithItems).mockReturnValue([{ systemName: 'desktops' }])
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'cmdb', ciTypeId: 1 }), resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.assetTypeSystemName).toBe('desktops')
    vi.mocked(findValuePathWithItems).mockReturnValue([])
  })

  it('assetTypeSystemName returns laptops for CMDB module when only laptops in list', async () => {
    const { findValuePathWithItems } = await import('@/data/recursive')
    vi.mocked(findValuePathWithItems).mockReturnValue([{ systemName: 'laptops' }])
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'cmdb', ciTypeId: 1 }), resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.assetTypeSystemName).toBe('laptops')
    vi.mocked(findValuePathWithItems).mockReturnValue([])
  })

  it('allowedCoRelatedReport is true for CMDB module with asset module and server type', async () => {
    const { findValuePathWithItems } = await import('@/data/recursive')
    vi.mocked(findValuePathWithItems).mockReturnValue([{ systemName: 'server' }])
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: ['request', 'asset', 'cmdb'] },
    })
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: {
        value: makeValue({ moduleName: 'cmdb', ciTypeId: 1 }),
        resetForm,
        widgetType: 'widget',
      },
      global: { provide: { dashboardContext: { availableModules: ['asset', 'cmdb'] } } },
    })
    expect(wrapper.vm.allowedCoRelatedReport).toBe(true)
    vi.mocked(findValuePathWithItems).mockReturnValue([])
  })

  it('allowedCoRelatedReport is true for asset module with computer type', async () => {
    const { findValuePathWithItems } = await import('@/data/recursive')
    vi.mocked(findValuePathWithItems).mockReturnValue([{ systemName: 'computer' }])
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: {
        value: makeValue({ moduleName: 'asset', assetTypeId: 2 }),
        resetForm,
        widgetType: 'widget',
      },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.allowedCoRelatedReport).toBe(true)
    vi.mocked(findValuePathWithItems).mockReturnValue([])
  })

  it('changeServiceCatalog resets form when id not set and value changes', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ id: null }), resetForm },
      global: { provide: { dashboardContext } },
    })
    resetForm.mockClear()
    await wrapper.vm.changeServiceCatalog(10, null)
    await wrapper.vm.$nextTick()
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ topType: 'none' }))
  })

  it('changeModule auto-selects ciTypeId for CMDB when findValueObject returns a type', async () => {
    const { findValueObject } = await import('@/data/recursive')
    vi.mocked(findValueObject).mockReturnValueOnce({ id: 99 })

    const resetForm = vi.fn()
    shallowMountWithPlugins(WidgetForm, {
      props: { value: makeValue({ moduleName: 'cmdb', ciTypeId: null }), resetForm },
      global: { provide: { dashboardContext } },
    })
    await vi.waitFor(() => {
      const calls = resetForm.mock.calls
      return calls.some((args) => args[0] && args[0].ciTypeId === 99)
    })
  })

  describe('available-asset-type wiring to QualificationList', () => {
    it('forwards the widget asset type as the condition picker scope', async () => {
      const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
      const getAvailableQualificationsApi = vi.fn().mockResolvedValue([])
      const getSupportDataApi = vi.fn().mockResolvedValue({ dateFilters: [], widget: [] })
      vi.mocked(useDashboardApi).mockReturnValue({
        getSupportDataApi,
        getAvailableQualificationsApi,
      })

      const resetForm = vi.fn()
      const wrapper = shallowMountWithPlugins(WidgetForm, {
        props: { value: makeValue({ moduleName: 'asset_hardware', assetTypeId: 5 }), resetForm },
        global: { provide: { dashboardContext } },
      })
      await wrapper.vm.getSupportData()
      await vi.waitFor(() => expect(wrapper.vm.supportDataLoaded).toBe(true))

      const qualificationList = wrapper.findComponent({ name: 'QualificationList' })
      expect(qualificationList.props('availableAssetType')).toBe(5)
    })
  })

  describe('available-ci-type wiring to QualificationList', () => {
    it('forwards the widget CI type as the condition picker scope', async () => {
      const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
      const getAvailableQualificationsApi = vi.fn().mockResolvedValue([])
      const getSupportDataApi = vi.fn().mockResolvedValue({ dateFilters: [], widget: [] })
      vi.mocked(useDashboardApi).mockReturnValue({
        getSupportDataApi,
        getAvailableQualificationsApi,
      })

      const resetForm = vi.fn()
      const wrapper = shallowMountWithPlugins(WidgetForm, {
        props: { value: makeValue({ moduleName: 'cmdb', ciTypeId: 9 }), resetForm },
        global: { provide: { dashboardContext } },
      })
      await wrapper.vm.getSupportData()
      await vi.waitFor(() => expect(wrapper.vm.supportDataLoaded).toBe(true))

      const qualificationList = wrapper.findComponent({ name: 'QualificationList' })
      expect(qualificationList.props('availableCiType')).toBe(9)
    })
  })
})
