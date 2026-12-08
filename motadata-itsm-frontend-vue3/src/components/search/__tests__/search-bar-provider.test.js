import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { inject, defineComponent } from 'vue'

// --- API mocks ---
vi.mock('@modules/users/users-api', () => ({
  getUsersApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/asset-management/api/product-catalog-api', () => ({
  getProductCatalogsApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@/state/vendor/helpers', () => ({
  useVendorMethods: () => ({ resolveVendors: mockResolveVendors }),
}))
vi.mock('@/state/manufacturer/helpers', () => ({
  useManufacturerMethods: () => ({
    resolveManufacturers: mockResolveManufacturers,
    searchManufacturers: mockSearchManufacturers,
  }),
}))
vi.mock('@/state/product/helpers', () => ({
  useProductMethods: () => ({ resolveProducts: mockResolveProducts }),
}))
const mockResolveComputerGroups = vi.fn(() => Promise.resolve([{ id: 2, name: 'Finance' }]))
vi.mock('@/state/computer-group/helpers', () => ({
  useComputerGroupMethods: () => ({ resolveComputerGroups: mockResolveComputerGroups }),
}))
vi.mock('@/state/remote-office/helpers', () => ({
  useRemoteOfficeMethods: () => ({ resolveRemoteOffices: mockResolveRemoteOffices }),
}))
vi.mock('@/state/asset-group/helpers', () => ({
  useAssetGroupMethods: () => ({
    resolveAssetGroups: mockResolveAssetGroups,
    searchAssetGroups: mockSearchAssetGroups,
  }),
}))

const mockResolveVendors = vi.fn().mockResolvedValue([])
const mockResolveAccessScopes = vi.fn().mockResolvedValue([])
const mockResolveManufacturers = vi.fn().mockResolvedValue([])
const mockResolveProducts = vi.fn().mockResolvedValue([])
const mockResolveRemoteOffices = vi.fn().mockResolvedValue([])
const mockResolveAssetGroups = vi.fn().mockResolvedValue([])
const mockSearchManufacturers = vi.fn().mockResolvedValue({ items: [] })
const mockSearchAssetGroups = vi.fn().mockResolvedValue({ items: [] })
vi.mock('@modules/roles/roles-api', () => ({
  getRolesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/patch-management/api/remote-office-api', () => ({
  getRemoteOfficesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/template/templates-api', () => ({
  getTemplatesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/patch-management/api/deployment-policy-api', () => ({
  getDeploymentPoliciesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/purchase-management/api/gl-code-api', () => ({
  getGlCodesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/purchase-management/api/cost-center-api', () => ({
  getCostCentersApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/asset-management/api/asset-group-api', () => ({
  getAssetGroupsApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogsApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/os-deployment/os-deployment-api', () => ({
  searchImagesApi: vi
    .fn()
    .mockResolvedValue({ items: [{ id: 7, name: 'win10', displayName: 'Windows 10' }] }),
}))
vi.mock('@modules/asset-management/api/manufacturer-catalog-api', () => ({
  getManufacturerCatalogsApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/user-survey/user-survey-api', () => ({
  getScheduleSurveysApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getCredentialProfileApi: vi.fn().mockResolvedValue({ items: [] }),
  getDiscoverPollerConfigApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/asset-management/api/software-license-type-api', () => ({
  getSoftwareLicenseTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/organization/company-api', () => ({
  getCompaniesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/it-infrastructure/api/sso-config-api', () => ({
  searchSsoConfigApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/workflow/workflow-api', () => ({
  getSupportDataApi: vi.fn().mockResolvedValue({ qualifications: [] }),
  getListingSupportDataApi: vi.fn().mockResolvedValue({ qualifications: [] }),
}))
vi.mock('@/state/access-scope/helpers', () => ({
  useAccessScopeMethods: () => ({ resolveAccessScopesNow: mockResolveAccessScopes }),
}))
vi.mock('@modules/patch-management/patch-management-api', () => ({
  getFileServerListApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/category/category-api', () => ({
  searchCategoriesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@state/department/api', () => ({
  getDepartmentsApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@state/location/api', () => ({
  searchLocationsApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/asset-management/api/asset-type-api', () => ({
  searchAssetTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/user-groups/user-groups-api', () => ({
  getGroupsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

// --- Data mocks ---
vi.mock('@data/operator', () => ({ fieldValueOperators: ['equal', 'not_equal'] }))
vi.mock('@data/recursive', () => ({ flattenRecursive: vi.fn((arr) => arr || []) }))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({ type: 'qual' })),
}))

// --- Helper mocks ---
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    asset_hardware: 'Computer',
    asset_software: 'Software',
    computer: 'Computer',
    snmp_devices: ['Network Devices'],
  },
}))

// --- i18n mocks ---

// --- Constants mock ---
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    KNOWLEDGE: 'knowledge',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    CONTRACT: 'contract',
    PROJECT: 'project',
    USER_SURVEY: 'user_survey',
    TECHNICIAN: 'technician',
    REQUESTER: 'requester',
    USER: 'user',
    SOFTWARE_LICENSE: 'software_license',
    PURCHASE: 'purchase',
    TASK: 'task',
    INTEGRATION_CONNECTOR: 'integration_connector',
    FILE_SERVER: 'file_server',
    AGENT: 'agent',
    PRINT_TEMPLATE: 'print_template',
    ASSET_MOVEMENT: 'asset_movement',
    SNMP_PROPERTY_DEVICE: 'snmp_property_device',
    BASELINE: 'baseline',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

// --- Store helpers mocks ---
let typesLoaded = true
const makeMockComputed = (extraProps = {}) => ({
  priorityOptions: { value: [] },
  technicianOptions: { value: [] },
  technicianGroupsOptions: { value: [] },
  requesterGroupsOptions: { value: [] },
  userGroupsOptions: { value: [] },
  departmentOptions: { value: [] },
  locationOptions: { value: [] },
  taskTypeOptions: { value: [] },
  sourceOptions: { value: [] },
  assetTypeOptions: { value: [] },
  ciTypeOptions: { value: [] },
  businessServiceOptions: { value: [] },
  riskTypeOptions: { value: [] },
  releaseReleaseRiskTypeOptions: { value: [] },
  changeTypeOptions: { value: [] },
  releaseTypeOptions: { value: [] },
  reasonTypeOptions: { value: [] },
  releaseReasonTypeOptions: { value: [] },
  softwareTypeOptions: { value: [] },
  contractTypeOptions: { value: [] },
  projectTypeOptions: { value: [] },
  projectRiskTypeOptions: { value: [] },
  requestStatus: { value: [] },
  isBusinessServiceLoaded: { value: typesLoaded },
  isRiskTypeLoaded: { value: typesLoaded },
  isChangeTypeLoaded: { value: typesLoaded },
  isReasonTypeLoaded: { value: typesLoaded },
  isReleaseRiskTypeLoadedOption: { value: typesLoaded },
  isReleaseTypeLoaded: { value: typesLoaded },
  isReleaseReasonTypeLoaded: { value: typesLoaded },
  isContractTypesLoaded: { value: typesLoaded },
  isProjectTypeLoaded: { value: typesLoaded },
  isProjectRiskTypeLoaded: { value: typesLoaded },
  getCategoriesByModule: { value: () => [] },
  ...extraProps,
})

const mockMethods = {
  fetchBusinessServices: vi.fn(),
  fetchRiskTypes: vi.fn(),
  fetchChangeTypes: vi.fn(),
  fetchReasonTypes: vi.fn(),
  fetchReleaseRiskTypes: vi.fn(),
  fetchReleaseTypes: vi.fn(),
  fetchReleaseReasonTypes: vi.fn(),
  fetchContractTypes: vi.fn(),
  fetchProjectTypes: vi.fn(),
  fetchProjectRiskTypes: vi.fn(),
  fetchServiceCategories: vi.fn(),
}

vi.mock('@state/category/helpers', () => ({
  useCategoryComputed: () => makeMockComputed(),
  useCategoryMethods: () => mockMethods,
}))
vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () =>
    makeMockComputed({ requestStatus: { value: [] }, taskStatus: { value: [] } }),
  useStatusMethods: () => mockMethods,
}))
vi.mock('@state/priority/helpers', () => ({ usePriorityComputed: () => makeMockComputed() }))
vi.mock('@state/impact/helpers', () => ({ useImpactComputed: () => makeMockComputed() }))
vi.mock('@state/urgency/helpers', () => ({ useUrgencyComputed: () => makeMockComputed() }))
vi.mock('@state/technician/helpers', () => ({ useTechnicianComputed: () => makeMockComputed() }))
vi.mock('@state/user-group/helpers', () => ({ useUserGroupComputed: () => makeMockComputed() }))
vi.mock('@state/department/helpers', () => ({ useDepartmentComputed: () => makeMockComputed() }))
vi.mock('@state/location/helpers', () => ({ useLocationComputed: () => makeMockComputed() }))
vi.mock('@state/task/helpers', () => ({ useTaskComputed: () => makeMockComputed() }))
vi.mock('@state/source/helpers', () => ({ useSourceComputed: () => makeMockComputed() }))
vi.mock('@state/software-type/helpers', () => ({
  useSoftwareTypeComputed: () => makeMockComputed(),
}))
vi.mock('@state/asset-type/helpers', () => ({ useAssetTypeComputed: () => makeMockComputed() }))
vi.mock('@state/ci-type/helpers', () => ({ useCiTypeComputed: () => makeMockComputed() }))
vi.mock('@state/business-service/helpers', () => ({
  useBusinessServiceComputed: () => makeMockComputed(),
  useBusinessServiceMethods: () => mockMethods,
}))
vi.mock('@state/risk-type/helpers', () => ({
  useRiskTypeComputed: () => makeMockComputed(),
  useRiskTypeMethods: () => mockMethods,
}))
vi.mock('@state/release-risk-type/helpers', () => ({
  useReleaseRiskTypeComputed: () => makeMockComputed(),
  useReleaseRiskTypeMethods: () => mockMethods,
}))
vi.mock('@state/project-risk-type/helpers', () => ({
  useProjectRiskTypeComputed: () => makeMockComputed(),
  useProjectRiskTypeMethods: () => mockMethods,
}))
vi.mock('@state/change-type/helpers', () => ({
  useChangeTypeComputed: () => makeMockComputed(),
  useChangeTypeMethods: () => mockMethods,
}))
vi.mock('@state/reason-type/helpers', () => ({
  useReasonTypeComputed: () => makeMockComputed(),
  useReasonTypeMethods: () => mockMethods,
}))
vi.mock('@state/release-reason-type/helpers', () => ({
  useReleaseReasonTypeComputed: () => makeMockComputed(),
  useReleaseReasonTypeMethods: () => mockMethods,
}))
vi.mock('@state/release-type/helpers', () => ({
  useReleaseTypeComputed: () => makeMockComputed(),
  useReleaseTypeMethods: () => mockMethods,
}))
vi.mock('@state/project-type/helpers', () => ({
  useProjectTypeComputed: () => makeMockComputed(),
  useProjectTypeMethods: () => mockMethods,
}))
vi.mock('@state/contract-type/helpers', () => ({
  useContractTypeComputed: () => makeMockComputed(),
  useContractTypeMethods: () => mockMethods,
}))
vi.mock('@state/license/helpers', () => ({ useLicenseComputed: () => makeMockComputed() }))
vi.mock('@state/source/sourceStore', () => ({ useSourceStore: () => ({ init: vi.fn() }) }))
vi.mock('@state/license/licenseStore', () => ({ useLicenseStore: () => ({ init: vi.fn() }) }))

import SearchBarProvider from '../search-bar-provider.vue'
import { getUsersApi } from '@modules/users/users-api'
import { getRolesApi } from '@modules/roles/roles-api'
import { getTemplatesApi } from '@modules/template/templates-api'
import { getDeploymentPoliciesApi } from '@modules/patch-management/api/deployment-policy-api'
import { getGlCodesApi } from '@modules/purchase-management/api/gl-code-api'
import { getCostCentersApi } from '@modules/purchase-management/api/cost-center-api'
import { searchImagesApi } from '@modules/os-deployment/os-deployment-api'
import { getScheduleSurveysApi } from '@modules/user-survey/user-survey-api'
import {
  getCredentialProfileApi,
  getDiscoverPollerConfigApi,
} from '@modules/asset-management/api/discovery-agents-api'
import { getSoftwareLicenseTypesApi } from '@modules/asset-management/api/software-license-type-api'
import { getCompaniesApi } from '@modules/organization/company-api'
import { searchSsoConfigApi } from '@modules/it-infrastructure/api/sso-config-api'
import { getFileServerListApi } from '@modules/patch-management/patch-management-api'
import { searchCategoriesApi } from '@modules/category/category-api'
import { getDepartmentsApi } from '@state/department/api'
import { searchLocationsApi } from '@state/location/api'
import { searchAssetTypesApi } from '@modules/asset-management/api/asset-type-api'
import { getGroupsApi } from '@modules/user-groups/user-groups-api'
import { flushPromises } from '@vue/test-utils'
import { getAssetGroupsApi } from '@modules/asset-management/api/asset-group-api'
import { getManufacturerCatalogsApi } from '@modules/asset-management/api/manufacturer-catalog-api'
import { getServiceCatalogsApi } from '@modules/service-catalog/service-catalog-api'

const mountProvider = (props = {}, slots = {}) =>
  mount(SearchBarProvider, {
    props: { moduleName: 'request', ...props },
    slots,
  })

describe('SearchBarProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountProvider()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mountProvider({}, { default: '<div class="child">child</div>' })
    expect(wrapper.find('.child').exists()).toBe(true)
  })

  it('parentModuleName maps asset_hardware to asset', () => {
    const wrapper = mountProvider({ moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('asset')
  })

  it('parentModuleName maps asset_software to asset', () => {
    const wrapper = mountProvider({ moduleName: 'asset_software' })
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('asset')
  })

  it('parentModuleName returns moduleName for non-asset modules', () => {
    const wrapper = mountProvider({ moduleName: 'request' })
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('request')
  })

  it('credentialProfileTypeForAPi returns agent by default', () => {
    const wrapper = mountProvider({ credentialProfileType: 'agent' })
    const state = wrapper.vm.$.setupState
    expect(state.credentialProfileTypeForAPi).toBe('agent')
  })

  it('credentialProfileTypeForAPi returns integration_connector', () => {
    const wrapper = mountProvider({ credentialProfileType: 'integration_connector' })
    const state = wrapper.vm.$.setupState
    expect(state.credentialProfileTypeForAPi).toBe('integration_connector')
  })

  it('credentialProfileTypeForAPi returns file_server', () => {
    const wrapper = mountProvider({ credentialProfileType: 'file_server' })
    const state = wrapper.vm.$.setupState
    expect(state.credentialProfileTypeForAPi).toBe('file_server')
  })

  it('provides searchBarContext to child components', () => {
    let injected
    const Child = defineComponent({
      setup() {
        injected = inject('searchBarContext')
      },
      template: '<div />',
    })
    mount(SearchBarProvider, {
      props: { moduleName: 'request' },
      slots: { default: Child },
    })
    expect(injected).toBeDefined()
    expect(injected.name).toBe('searchBarData')
  })

  it('searchBarContext has fetch functions', () => {
    let injected
    const Child = defineComponent({
      setup() {
        injected = inject('searchBarContext')
      },
      template: '<div />',
    })
    mount(SearchBarProvider, {
      props: { moduleName: 'request' },
      slots: { default: Child },
    })
    expect(typeof injected.getRequesters).toBe('function')
    expect(typeof injected.getProducts).toBe('function')
    expect(typeof injected.getArchivedOptions).toBe('function')
    expect(typeof injected.getOsImages).toBe('function')
  })

  it('getOsImages populates osImageOptions with {key, text} resolved to image name', async () => {
    let injected
    const Child = defineComponent({
      setup() {
        injected = inject('searchBarContext')
      },
      template: '<div />',
    })
    mount(SearchBarProvider, {
      props: { moduleName: 'os_deployment' },
      slots: { default: Child },
    })
    await injected.getOsImages([7])
    expect(injected.osImageOptions).toEqual([
      expect.objectContaining({ key: 7, text: 'Windows 10' }),
    ])
  })

  it('does not call APIs when preventApi is true', () => {
    mountProvider({ moduleName: 'asset_hardware', preventApi: true })
    expect(getManufacturerCatalogsApi).not.toHaveBeenCalled()
  })

  it('loads the full asset group list on mount, since the dropdown filters client-side', () => {
    mountProvider({ moduleName: 'asset_hardware', preventApi: false })
    expect(mockSearchAssetGroups).toHaveBeenCalledWith({}, 1000, expect.anything())
    expect(mockResolveAssetGroups).not.toHaveBeenCalled()
  })

  it('loads the full manufacturer list on mount, since the dropdown filters client-side', () => {
    mountProvider({ moduleName: 'asset_hardware', preventApi: false })
    expect(mockSearchManufacturers).toHaveBeenCalledWith({}, 1000)
  })

  it('calls getServiceCatalogsApi for request module on mount', () => {
    mountProvider({ moduleName: 'request', preventApi: false })
    expect(getServiceCatalogsApi).toHaveBeenCalled()
  })

  it('does not call getListingSupportDataApi when preventSupportedApi is true', async () => {
    const { getListingSupportDataApi } = await import('@modules/workflow/workflow-api')
    vi.clearAllMocks()
    mountProvider({ moduleName: 'request', preventSupportedApi: true })
    expect(getListingSupportDataApi).not.toHaveBeenCalled()
  })

  it('fetchArchivedOptions with empty ids resolves immediately', async () => {
    const wrapper = mountProvider()
    const state = wrapper.vm.$.setupState
    const result = await state.fetchArchivedOptions([], 'technicianOptions')
    expect(result).toBeUndefined()
  })

  // ---- Additional coverage ----

  it('parentModuleName maps asset_non_it to asset', () => {
    const wrapper = mountProvider({ moduleName: 'asset_non_it' })
    expect(wrapper.vm.$.setupState.parentModuleName).toBe('asset')
  })

  it('parentModuleName maps asset_consumable to asset', () => {
    const wrapper = mountProvider({ moduleName: 'asset_consumable' })
    expect(wrapper.vm.$.setupState.parentModuleName).toBe('asset')
  })

  it('calls getSupportData and skips for KNOWLEDGE', async () => {
    const { getListingSupportDataApi } = await import('@modules/workflow/workflow-api')
    vi.clearAllMocks()
    const wrapper = mountProvider({ moduleName: 'knowledge' })
    wrapper.vm.$.setupState.searchBarContext.getSupportData()
    expect(getListingSupportDataApi).not.toHaveBeenCalled()
  })

  it('getSupportData calls getListingSupportDataApi when preventSupportedApi is false', async () => {
    const { getListingSupportDataApi } = await import('@modules/workflow/workflow-api')
    vi.clearAllMocks()
    const wrapper = mountProvider({ moduleName: 'request', preventSupportedApi: false })
    wrapper.vm.$.setupState.searchBarContext.getSupportData()
    expect(getListingSupportDataApi).toHaveBeenCalled()
  })

  it('getSupportData returns true when preventSupportedApi is true', async () => {
    const wrapper = mountProvider({ preventSupportedApi: true })
    const result = wrapper.vm.$.setupState.searchBarContext.getSupportData()
    expect(result).toBe(true)
  })

  it('fetchRequesters skips current_user', async () => {
    const usersApi = await import('@modules/users/users-api')
    vi.clearAllMocks()
    const wrapper = mountProvider()
    const result = wrapper.vm.$.setupState.searchBarContext.getRequesters('current_user')
    expect(result).toBeUndefined()
  })

  it('fetchRequesters calls api with ids array', async () => {
    const usersApi = await import('@modules/users/users-api')
    vi.clearAllMocks()
    const wrapper = mountProvider()
    await wrapper.vm.$.setupState.searchBarContext.getRequesters([1, 2])
    expect(usersApi.getUsersApi).toHaveBeenCalled()
  })

  // Bug 43281: multiple user-reference filters (Created By, Requester, ...) share
  // requesterOptions. Selecting a value in one must not drop the label of another.
  it('fetchRequesters accumulates across fields instead of overwriting', async () => {
    const usersApi = await import('@modules/users/users-api')
    vi.clearAllMocks()
    // Simulate two different user-reference fields resolving distinct users.
    usersApi.getUsersApi
      .mockResolvedValueOnce({ items: [{ id: 11, text: 'User A' }] })
      .mockResolvedValueOnce({ items: [{ id: 22, text: 'User B' }] })
    const wrapper = mountProvider()
    const ctx = wrapper.vm.$.setupState.searchBarContext

    await ctx.getRequesters([11]) // e.g. Created By = User A
    await ctx.getRequesters([22]) // e.g. Requester = User B (different user)

    const ids = ctx.requesterOptions.map((o) => o.id)
    // Both selected users remain resolvable — User A must not disappear.
    expect(ids).toContain(11)
    expect(ids).toContain(22)
    expect(ctx.requesterOptions.find((o) => o.id === 11).text).toBe('User A')
    expect(ctx.requesterOptions.find((o) => o.id === 22).text).toBe('User B')
  })

  it('fetchRequesters dedupes by id with fetched entry winning', async () => {
    const usersApi = await import('@modules/users/users-api')
    vi.clearAllMocks()
    usersApi.getUsersApi
      .mockResolvedValueOnce({ items: [{ id: 11, text: 'Old Name' }] })
      .mockResolvedValueOnce({ items: [{ id: 11, text: 'New Name' }] })
    const wrapper = mountProvider()
    const ctx = wrapper.vm.$.setupState.searchBarContext

    await ctx.getRequesters([11])
    await ctx.getRequesters([11])

    const matches = ctx.requesterOptions.filter((o) => o.id === 11)
    expect(matches).toHaveLength(1)
    expect(matches[0].text).toBe('New Name')
  })

  it('fetchProducts resolves through the product store', async () => {
    vi.clearAllMocks()
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getProducts([1])
    expect(mockResolveProducts).toHaveBeenCalledWith([1])
  })

  it('fetchVendors resolves through the vendor store', async () => {
    vi.clearAllMocks()
    mockResolveVendors.mockResolvedValue([])
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getVendors([1])
    expect(mockResolveVendors).toHaveBeenCalledWith([1])
  })

  it('fetchRoles calls getRolesApi', async () => {
    const api = await import('@modules/roles/roles-api')
    vi.clearAllMocks()
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getRoles()
    expect(api.getRolesApi).toHaveBeenCalled()
  })

  it('fetchRoles with isRequester passes userType', async () => {
    const api = await import('@modules/roles/roles-api')
    vi.clearAllMocks()
    const wrapper = mountProvider({ isRequester: true })
    wrapper.vm.$.setupState.searchBarContext.getRoles()
    expect(api.getRolesApi).toHaveBeenCalled()
  })

  it('fetchRemoteOffices resolves through the remote office store', async () => {
    vi.clearAllMocks()
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getRemoteOffices([1])
    expect(mockResolveRemoteOffices).toHaveBeenCalledWith([1])
  })

  it('fetchTemplates calls getTemplatesApi', async () => {
    const api = await import('@modules/template/templates-api')
    vi.clearAllMocks()
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getTemplates('request')
    expect(api.getTemplatesApi).toHaveBeenCalled()
  })

  it('fetchDeploymentPolicy calls api', async () => {
    const api = await import('@modules/patch-management/api/deployment-policy-api')
    vi.clearAllMocks()
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getDeploymentPolicy([1])
    expect(api.getDeploymentPoliciesApi).toHaveBeenCalled()
  })

  it('getManufacturers resolves through the manufacturer store', async () => {
    vi.clearAllMocks()
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getManufacturers([1])
    expect(mockResolveManufacturers).toHaveBeenCalledWith([1])
  })

  it('getCompanies calls api', async () => {
    const api = await import('@modules/organization/company-api')
    vi.clearAllMocks()
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getCompanies([1])
    expect(api.getCompaniesApi).toHaveBeenCalled()
  })

  it('getSsoConfigs calls api', async () => {
    const api = await import('@modules/it-infrastructure/api/sso-config-api')
    vi.clearAllMocks()
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getSsoConfigs([1])
    expect(api.searchSsoConfigApi).toHaveBeenCalled()
  })

  it('getPollers calls api', async () => {
    const api = await import('@modules/asset-management/api/discovery-agents-api')
    vi.clearAllMocks()
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getPollers([1])
    expect(api.getDiscoverPollerConfigApi).toHaveBeenCalled()
  })

  it('getComputerGroups resolves ids to computerGroupOptions for the chip label', async () => {
    vi.clearAllMocks()
    const ctx = mountProvider().vm.$.setupState.searchBarContext
    await ctx.getComputerGroups(2)
    expect(mockResolveComputerGroups).toHaveBeenCalledWith([2])
    expect(ctx.computerGroupOptions).toEqual([expect.objectContaining({ key: 2, text: 'Finance' })])
  })

  it('getCredentialProfiles calls api', async () => {
    const api = await import('@modules/asset-management/api/discovery-agents-api')
    vi.clearAllMocks()
    const wrapper = mountProvider({ credentialProfileType: 'agent' })
    wrapper.vm.$.setupState.searchBarContext.getCredentialProfiles([1])
    expect(api.getCredentialProfileApi).toHaveBeenCalled()
  })

  // Store-resolved, and enabled scopes only: the store holds disabled ones for the Assign tab.
  it('getCustomScopes names the enabled scopes it is given from the store', async () => {
    mockResolveAccessScopes.mockResolvedValueOnce([
      { id: 1, name: 'Ops', enabled: true },
      { id: 2, name: 'Old', enabled: false },
    ])
    const wrapper = mountProvider()
    const ctx = wrapper.vm.$.setupState.searchBarContext

    await ctx.getCustomScopes([1, 2])

    expect(mockResolveAccessScopes).toHaveBeenCalledWith([1, 2])
    expect(ctx.customScopeOptions.map((o) => [o.key, o.text])).toEqual([[1, 'Ops']])
  })

  it('getFileServers calls api', async () => {
    const api = await import('@modules/patch-management/patch-management-api')
    vi.clearAllMocks()
    const wrapper = mountProvider()
    wrapper.vm.$.setupState.searchBarContext.getFileServers([1])
    expect(api.getFileServerListApi).toHaveBeenCalled()
  })

  it('mounts PURCHASE module triggers glCode and costCenter', async () => {
    const glApi = await import('@modules/purchase-management/api/gl-code-api')
    const ccApi = await import('@modules/purchase-management/api/cost-center-api')
    vi.clearAllMocks()
    mountProvider({ moduleName: 'purchase' })
    expect(glApi.getGlCodesApi).toHaveBeenCalled()
    expect(ccApi.getCostCentersApi).toHaveBeenCalled()
  })

  it('mounts USER_SURVEY triggers schedule survey and service catalog', async () => {
    const ssApi = await import('@modules/user-survey/user-survey-api')
    vi.clearAllMocks()
    mountProvider({ moduleName: 'user_survey' })
    expect(ssApi.getScheduleSurveysApi).toHaveBeenCalled()
  })

  it('mounts SOFTWARE_LICENSE triggers software license type', async () => {
    const slApi = await import('@modules/asset-management/api/software-license-type-api')
    vi.clearAllMocks()
    mountProvider({ moduleName: 'software_license' })
    expect(slApi.getSoftwareLicenseTypesApi).toHaveBeenCalled()
  })

  it('exposes various option arrays via context', () => {
    const wrapper = mountProvider()
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(Array.isArray(ctx.priorityOptions)).toBe(true)
    expect(Array.isArray(ctx.impactOptions)).toBe(true)
    expect(Array.isArray(ctx.urgencyOptions)).toBe(true)
    expect(Array.isArray(ctx.technicianOptions)).toBe(true)
    expect(Array.isArray(ctx.technicianGroupsOptions)).toBe(true)
    expect(Array.isArray(ctx.requesterGroupsOptions)).toBe(true)
    expect(Array.isArray(ctx.userGroupsOptions)).toBe(true)
    expect(Array.isArray(ctx.departmentOptions)).toBe(true)
    expect(Array.isArray(ctx.locationOptions)).toBe(true)
    expect(Array.isArray(ctx.taskTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.sourceOptions)).toBe(true)
    expect(Array.isArray(ctx.assetTypes)).toBe(true)
    expect(Array.isArray(ctx.ciTypes)).toBe(true)
    expect(Array.isArray(ctx.businessServiceOptions)).toBe(true)
    expect(Array.isArray(ctx.riskTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.changeTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.releaseTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.reasonTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.releaseReasonTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.contractTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.projectTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.projectRiskTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.softwareTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.releaseReleaseRiskTypeOptions)).toBe(true)
  })

  it('availableAssetType for snmp_property_device returns snmp_devices types', () => {
    const wrapper = mountProvider({ moduleName: 'snmp_property_device' })
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(ctx.availableAssetType).toEqual(['Network Devices'])
  })

  it('availableAssetType for baseline returns computer', () => {
    const wrapper = mountProvider({ moduleName: 'baseline' })
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(ctx.availableAssetType).toBe('Computer')
  })

  it('availableCiType for snmp_property_device returns network/printers', () => {
    const wrapper = mountProvider({ moduleName: 'snmp_property_device' })
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(ctx.availableCiType).toEqual(['Network Devices', 'Printers'])
  })

  it('availableCiType returns Base CI for CMDB', () => {
    const wrapper = mountProvider({ moduleName: 'cmdb' })
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(ctx.availableCiType).toEqual(['Base CI'])
  })

  it('availableFlatAssetType for print_template + asset_movement returns array', () => {
    const wrapper = mountProvider({ moduleName: 'print_template', subModuleName: 'asset_movement' })
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(Array.isArray(ctx.availableFlatAssetType)).toBe(true)
  })

  it('availableFlatAssetType returns undefined when not matching', () => {
    const wrapper = mountProvider({ moduleName: 'request' })
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(ctx.availableFlatAssetType).toBeUndefined()
  })

  it('moduleNameStatus accessor returns array', () => {
    const wrapper = mountProvider({ moduleName: 'request' })
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(Array.isArray(ctx['{moduleName}Status'])).toBe(true)
  })

  it('moduleNameCategories accessor returns array', () => {
    const wrapper = mountProvider({ moduleName: 'request' })
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(Array.isArray(ctx['{moduleName}Categories'])).toBe(true)
  })

  it('assetCategories returns array', () => {
    const wrapper = mountProvider({ moduleName: 'request' })
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(Array.isArray(ctx.assetCategories)).toBe(true)
  })

  it('serviceCategories returns array', () => {
    const wrapper = mountProvider({ moduleName: 'request' })
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(Array.isArray(ctx.serviceCategories)).toBe(true)
  })

  it('exposes option arrays through ref-backed properties', () => {
    const wrapper = mountProvider()
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(Array.isArray(ctx.requesterOptions)).toBe(true)
    expect(Array.isArray(ctx.serviceCatalogOptions)).toBe(true)
    expect(Array.isArray(ctx.manufacturerOptions)).toBe(true)
    expect(Array.isArray(ctx.scheduleSurveyOptions)).toBe(true)
    expect(Array.isArray(ctx.productOptions)).toBe(true)
    expect(Array.isArray(ctx.vendorOptions)).toBe(true)
    expect(Array.isArray(ctx.roleOptions)).toBe(true)
    expect(Array.isArray(ctx.remoteOfficeOptions)).toBe(true)
    expect(Array.isArray(ctx.templateOptions)).toBe(true)
    expect(Array.isArray(ctx.deploymentPolicyOptions)).toBe(true)
    expect(Array.isArray(ctx.glCodeOptions)).toBe(true)
    expect(Array.isArray(ctx.costCenterOptions)).toBe(true)
    expect(Array.isArray(ctx.assetGroupOptions)).toBe(true)
    expect(Array.isArray(ctx.softwareLicenseTypeOptions)).toBe(true)
    expect(Array.isArray(ctx.companyOptions)).toBe(true)
    expect(Array.isArray(ctx.fileServerOptions)).toBe(true)
    expect(Array.isArray(ctx.ssoConfigOptions)).toBe(true)
    expect(Array.isArray(ctx.pollerOptions)).toBe(true)
    expect(Array.isArray(ctx.credentialProfileOptions)).toBe(true)
    expect(Array.isArray(ctx.customScopeOptions)).toBe(true)
  })

  it('fetchArchivedOptions returns Promise when given non-array ids', async () => {
    const wrapper = mountProvider()
    const state = wrapper.vm.$.setupState
    const result = state.fetchArchivedOptions('id1', 'technicianOptions')
    expect(result).toBeInstanceOf(Promise)
    await result
  })

  it('fetchArchivedOptions handles unknown key', async () => {
    const wrapper = mountProvider()
    const state = wrapper.vm.$.setupState
    const result = await state.fetchArchivedOptions(['id1'], 'unknownOptionsKey')
    expect(result).toBeUndefined()
  })

  it('supportData accessor returns array', () => {
    const wrapper = mountProvider()
    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(ctx.supportData === undefined || Array.isArray(ctx.supportData)).toBe(true)
  })

  // --- Tests for the async getSupportData fix ---

  it('getSupportData returns a Promise for normal modules', () => {
    const wrapper = mountProvider({ moduleName: 'request', preventSupportedApi: false })
    const result = wrapper.vm.$.setupState.searchBarContext.getSupportData()
    expect(result).toBeInstanceOf(Promise)
    return result // await completion to avoid unhandled rejection
  })

  it('getSupportData does not return a Promise when preventSupportedApi is true', () => {
    const wrapper = mountProvider({ preventSupportedApi: true })
    const result = wrapper.vm.$.setupState.searchBarContext.getSupportData()
    expect(result).not.toBeInstanceOf(Promise)
  })

  it('getSupportData does not return a Promise for KNOWLEDGE module', () => {
    const wrapper = mountProvider({ moduleName: 'knowledge' })
    const result = wrapper.vm.$.setupState.searchBarContext.getSupportData()
    expect(result).toBeUndefined()
  })

  it('getSupportData populates supportData after resolution', async () => {
    const { getListingSupportDataApi } = await import('@modules/workflow/workflow-api')
    const quals = [{ operators: [{ key: 'equal' }] }]
    getListingSupportDataApi.mockResolvedValueOnce({ qualifications: quals })

    const wrapper = mountProvider({ moduleName: 'request', preventSupportedApi: false })
    await wrapper.vm.$.setupState.searchBarContext.getSupportData()

    const ctx = wrapper.vm.$.setupState.searchBarContext
    expect(Array.isArray(ctx.supportData)).toBe(true)
    expect(ctx.supportData).toHaveLength(1)
  })

  it('getSupportData uses user module for technician', async () => {
    const { getListingSupportDataApi } = await import('@modules/workflow/workflow-api')
    vi.clearAllMocks()
    const wrapper = mountProvider({ moduleName: 'technician', preventSupportedApi: false })
    wrapper.vm.$.setupState.searchBarContext.getSupportData()
    expect(getListingSupportDataApi).toHaveBeenCalledWith('user')
  })

  it('getSupportData uses user module for requester', async () => {
    const { getListingSupportDataApi } = await import('@modules/workflow/workflow-api')
    vi.clearAllMocks()
    const wrapper = mountProvider({ moduleName: 'requester', preventSupportedApi: false })
    wrapper.vm.$.setupState.searchBarContext.getSupportData()
    expect(getListingSupportDataApi).toHaveBeenCalledWith('user')
  })

  describe('option loaders', () => {
    const contextOf = (props = {}) =>
      mountProvider({ preventApi: true, ...props }).vm.$.setupState.searchBarContext

    const rows = [
      {
        loader: 'getVendors',
        resolver: () => mockResolveVendors,
        arg: [1],
        resolved: [{ id: 1, text: 'Acme' }],
        optionsKey: 'vendorOptions',
        expected: [{ id: 1, key: 1, text: 'Acme' }],
      },
      {
        loader: 'getProducts',
        resolver: () => mockResolveProducts,
        arg: [2],
        resolved: [{ id: 2, text: 'Laptop' }],
        optionsKey: 'productOptions',
        expected: [{ id: 2, key: 2, text: 'Laptop' }],
      },
      {
        loader: 'getRemoteOffices',
        resolver: () => mockResolveRemoteOffices,
        arg: [3],
        resolved: [{ id: 3, name: 'Pune' }],
        optionsKey: 'remoteOfficeOptions',
        expected: [{ id: 3, key: 3, text: 'Pune', name: 'Pune' }],
      },
    ]

    it.each(rows)('$loader resolves through the store and maps key/text', async (row) => {
      const resolver = row.resolver()
      resolver.mockResolvedValueOnce(row.resolved)
      const ctx = contextOf()
      ctx[row.loader](row.arg)
      await flushPromises()
      expect(resolver).toHaveBeenCalledWith(row.arg)
      expect(ctx[row.optionsKey]).toEqual(row.expected)
    })

    const apiRows = [
      ['getRoles', () => getRolesApi, 'roleOptions', undefined, { id: 1, text: 'Admin' }, 'Admin'],
      ['getCompanies', () => getCompaniesApi, 'companyOptions', [1], { id: 1, name: 'Co' }, 'Co'],
      [
        'getSsoConfigs',
        () => searchSsoConfigApi,
        'ssoConfigOptions',
        [1],
        { id: 1, name: 'S' },
        'S',
      ],
      [
        'getFileServers',
        () => getFileServerListApi,
        'fileServerOptions',
        [1],
        { id: 1, name: 'F' },
        'F',
      ],
      [
        'getDeploymentPolicy',
        () => getDeploymentPoliciesApi,
        'deploymentPolicyOptions',
        [1],
        { id: 1, name: 'D' },
        'D',
      ],
      [
        'getServiceCatalogs',
        () => getServiceCatalogsApi,
        'serviceCatalogOptions',
        [1],
        { id: 1, name: 'SC' },
        'SC',
      ],
      [
        'getSerciceCatalogs',
        () => getServiceCatalogsApi,
        'serviceCatalogOptions',
        [1],
        { id: 1, name: 'SC' },
        'SC',
      ],
      [
        'getPollers',
        () => getDiscoverPollerConfigApi,
        'pollerOptions',
        [1],
        { id: 1, name: 'P' },
        'P',
      ],
    ]

    it.each(apiRows)('%s fetches and maps %s', async (loader, api, optionsKey, ids, item, text) => {
      api().mockResolvedValueOnce({ items: [item] })
      const ctx = contextOf()
      await ctx[loader](ids)
      await flushPromises()
      expect(api()).toHaveBeenCalledTimes(1)
      expect(ctx[optionsKey]).toEqual([expect.objectContaining({ key: 1, text })])
    })

    it.each([
      ['getCompanies', () => getCompaniesApi],
      ['getSsoConfigs', () => searchSsoConfigApi],
      ['getFileServers', () => getFileServerListApi],
      ['getDeploymentPolicy', () => getDeploymentPoliciesApi],
      ['getServiceCatalogs', () => getServiceCatalogsApi],
      ['getPollers', () => getDiscoverPollerConfigApi],
    ])('%s passes the selected ids to the API', async (loader, api) => {
      const ctx = contextOf()
      await ctx[loader]([5, 6])
      await flushPromises()
      expect(api().mock.calls[0][0]).toEqual({ ids: [5, 6] })
    })

    it('getRoles requests requester roles only for requester screens', async () => {
      await contextOf({ isRequester: true }).getRoles()
      expect(getRolesApi).toHaveBeenLastCalledWith(null, 1000, 0, {
        fullobject: false,
        userType: 'requester',
      })
      await contextOf({ isRequester: false }).getRoles()
      expect(getRolesApi).toHaveBeenLastCalledWith(null, 1000, 0, { fullobject: false })
    })

    it('getTemplates filters by module', async () => {
      getTemplatesApi.mockResolvedValueOnce({ items: [{ id: 4, name: 'T' }] })
      const ctx = contextOf()
      ctx.getTemplates('request')
      await flushPromises()
      expect(getTemplatesApi).toHaveBeenCalledWith({ moduleName: 'request' })
      expect(ctx.templateOptions).toEqual([expect.objectContaining({ key: 4, text: 'T' })])
    })

    it.each([
      ['agent', 'agent'],
      ['integration_connector', 'integration_connector'],
      ['file_server', 'file_server'],
      ['anything', 'agent'],
    ])('credential profiles for %s use the %s type', async (type, expected) => {
      getCredentialProfileApi.mockResolvedValueOnce({ items: [{ id: 1, name: 'CP' }] })
      const ctx = contextOf({ credentialProfileType: type })
      await ctx.getCredentialProfiles([1])
      expect(getCredentialProfileApi).toHaveBeenCalledWith({ ids: [1] }, expected)
      expect(ctx.credentialProfileOptions).toEqual([
        expect.objectContaining({ key: 1, text: 'CP' }),
      ])
    })

    it('getOsImages prefers displayName, then name', async () => {
      searchImagesApi.mockResolvedValueOnce({
        items: [
          { id: 1, name: 'n1' },
          { id: 2, name: 'n2', displayName: 'D2' },
        ],
      })
      const ctx = contextOf()
      ctx.getOsImages()
      await flushPromises()
      expect(ctx.osImageOptions.map((o) => o.text)).toEqual(['n1', 'D2'])
    })

    it.each([
      ['no ids', undefined, 'search'],
      ['empty ids', [], 'search'],
      ['ids', [1], 'resolve'],
    ])('manufacturers with %s use the %s path', async (_, ids, path) => {
      mockResolveManufacturers.mockResolvedValueOnce([{ id: 1, name: 'M' }])
      mockSearchManufacturers.mockResolvedValueOnce({ items: [{ id: 2, name: 'S' }] })
      const ctx = contextOf()
      ctx.getManufacturers(ids)
      await flushPromises()
      expect(mockResolveManufacturers).toHaveBeenCalledTimes(path === 'resolve' ? 1 : 0)
      expect(mockSearchManufacturers).toHaveBeenCalledTimes(path === 'search' ? 1 : 0)
      expect(ctx.manufacturerOptions[0].text).toBe(path === 'resolve' ? 'M' : 'S')
    })

    it('getRequesters skips the current_user placeholder', () => {
      contextOf().getRequesters('current_user')
      expect(getUsersApi).not.toHaveBeenCalled()
    })

    it('getRequesters keeps the unassigned option and merges instead of replacing', async () => {
      getUsersApi
        .mockResolvedValueOnce({ items: [{ id: 1, text: 'Ann' }] })
        .mockResolvedValueOnce({ items: [{ id: 2, text: 'Bob' }] })
      const ctx = contextOf()
      await ctx.getRequesters([1])
      await ctx.getRequesters([2])
      expect(getUsersApi).toHaveBeenLastCalledWith(
        'requester',
        { ids: [2], cxoUser: true },
        undefined,
        undefined,
        undefined,
        { archived: true }
      )
      expect(ctx.requesterOptions.map((o) => o.id)).toEqual([0, 1, 2])
    })
  })

  describe('mount-time loaders per module', () => {
    afterEach(() => {
      typesLoaded = true
    })

    it.each([
      ['software_license', () => getSoftwareLicenseTypesApi],
      ['purchase', () => getGlCodesApi],
      ['purchase', () => getCostCentersApi],
      ['user_survey', () => getScheduleSurveysApi],
      ['user_survey', () => getServiceCatalogsApi],
      ['request', () => getServiceCatalogsApi],
    ])('%s module loads its lookup on mount', (moduleName, api) => {
      mountProvider({ moduleName })
      expect(api()).toHaveBeenCalled()
    })

    it.each([
      ['software_license', () => getGlCodesApi],
      ['change', () => getScheduleSurveysApi],
    ])('%s module does not load unrelated lookups', (moduleName, api) => {
      mountProvider({ moduleName })
      expect(api()).not.toHaveBeenCalled()
    })

    it.each([
      ['problem', ['fetchBusinessServices']],
      ['cmdb', ['fetchBusinessServices']],
      ['asset_hardware', ['fetchBusinessServices']],
      ['change', ['fetchRiskTypes', 'fetchChangeTypes', 'fetchReasonTypes']],
      ['release', ['fetchReleaseRiskTypes', 'fetchReleaseTypes', 'fetchReleaseReasonTypes']],
      ['contract', ['fetchContractTypes']],
      ['project', ['fetchProjectTypes', 'fetchProjectRiskTypes']],
    ])('%s fetches missing type stores %j', (moduleName, fetchers) => {
      typesLoaded = false
      Object.values(mockMethods).forEach((fn) => fn.mockClear())
      mountProvider({ moduleName })
      fetchers.forEach((name) => expect(mockMethods[name]).toHaveBeenCalled())
    })

    it('does not refetch type stores that are already loaded', () => {
      typesLoaded = true
      mountProvider({ moduleName: 'change' })
      expect(mockMethods.fetchRiskTypes).not.toHaveBeenCalled()
      expect(mockMethods.fetchChangeTypes).not.toHaveBeenCalled()
    })

    it('always asks for service categories, and survives that call throwing', () => {
      mockMethods.fetchServiceCategories.mockImplementationOnce(() => {
        throw new Error('boom')
      })
      expect(() => mountProvider({ moduleName: 'request' })).not.toThrow()
      expect(mockMethods.fetchServiceCategories).toHaveBeenCalled()
    })
  })

  describe('archived option lookup', () => {
    const contextOf = (props = {}) =>
      mountProvider({ preventApi: true, ...props }).vm.$.setupState.searchBarContext
    const archived = [{ id: 9, name: 'Old', archived: true, color: 'red' }]
    const qual = { type: 'qual' }

    it.each([
      [
        'departmentOptions',
        () => getDepartmentsApi,
        [{ quals: [qual] }, undefined, undefined, { archived: true }],
      ],
      [
        'technicianOptions',
        () => getUsersApi,
        ['technician', { ids: [9] }, undefined, undefined, undefined, { archived: true }],
      ],
      [
        'technicianGroupsOptions',
        () => getGroupsApi,
        ['technician', { quals: [qual] }, undefined, undefined, { archived: true }],
      ],
      [
        '{moduleName}Categories',
        () => searchCategoriesApi,
        ['request', { quals: [qual] }, undefined, undefined, { archived: true }],
      ],
      [
        'assetCategories',
        () => searchCategoriesApi,
        ['asset', { quals: [qual] }, undefined, undefined, { archived: true }],
      ],
      [
        'assetTypes',
        () => searchAssetTypesApi,
        ['asset', 'assettype', { quals: [qual] }, undefined, undefined, { archived: true }],
      ],
      [
        'ciTypes',
        () => searchAssetTypesApi,
        ['cmdb', 'citype', { quals: [qual] }, undefined, undefined, { archived: true }],
      ],
      [
        'locationOptions',
        () => searchLocationsApi,
        [{ quals: [qual] }, undefined, undefined, { archived: true }],
      ],
    ])('%s looks the missing id up with the archived flag', async (key, api, args) => {
      api().mockResolvedValueOnce({ items: archived })
      const ctx = contextOf()
      await ctx.getArchivedOptions(9, key)
      expect(api()).toHaveBeenCalledWith(...args)
      expect(ctx.archivedOptionsMap[key]).toEqual([
        { color: 'red', key: 9, text: 'Old', disabled: true, archived: true },
      ])
    })

    it('ignores keys without an archived lookup', async () => {
      const ctx = contextOf()
      await ctx.getArchivedOptions([1], 'priorityOptions')
      expect(ctx.archivedOptionsMap).toEqual({})
    })

    it('does not look up my_group and current_user placeholders', async () => {
      getUsersApi.mockResolvedValueOnce({})
      const ctx = contextOf()
      await ctx.getArchivedOptions(['my_group', 'current_user', 5], 'technicianOptions')
      expect(getUsersApi.mock.calls.at(-1)[1]).toEqual({ ids: [5] })
      expect(ctx.archivedOptionsMap.technicianOptions).toEqual([])
    })

    it('keeps earlier archived keys when a new one arrives', async () => {
      getDepartmentsApi.mockResolvedValueOnce({ items: archived })
      searchLocationsApi.mockResolvedValueOnce({ items: [{ id: 1, name: 'L', disabled: true }] })
      const ctx = contextOf()
      await ctx.getArchivedOptions([9], 'departmentOptions')
      await ctx.getArchivedOptions([1], 'locationOptions')
      expect(Object.keys(ctx.archivedOptionsMap).sort()).toEqual([
        'departmentOptions',
        'locationOptions',
      ])
    })
  })

  describe('computed context lists', () => {
    const contextOf = (props = {}) =>
      mountProvider({ preventApi: true, ...props }).vm.$.setupState.searchBarContext

    it.each([
      ['snmp_property_device', ['Network Devices']],
      ['baseline', 'Computer'],
      ['asset_hardware', 'Computer'],
      ['request', undefined],
    ])('%s exposes availableAssetType %j', (moduleName, expected) => {
      expect(contextOf({ moduleName }).availableAssetType).toEqual(expected)
    })

    it.each([
      ['snmp_property_device', ['Network Devices', 'Printers']],
      ['cmdb', ['Base CI']],
      ['request', undefined],
    ])('%s exposes availableCiType %j', (moduleName, expected) => {
      expect(contextOf({ moduleName }).availableCiType).toEqual(expected)
    })

    it('limits asset types for asset movement print templates', () => {
      expect(
        contextOf({ moduleName: 'print_template', subModuleName: 'asset_movement' })
          .availableFlatAssetType
      ).toEqual(['Computer', undefined])
    })

    it.each([
      ['asset_hardware', 'assetStatus'],
      ['cmdb', 'cmdbStatus'],
    ])('%s exposes a static %s list', (moduleName, key) => {
      expect(contextOf({ moduleName })[key]).toEqual([])
    })

    it.each(['assetCategories', 'serviceCategories', '{moduleName}Categories'])(
      '%s falls back to an empty list',
      (key) => {
        expect(contextOf()[key]).toEqual([])
      }
    )
  })
})
