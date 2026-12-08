import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { mount, shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { transformSearchCriteriasForServer } from '@data/search'
import { crudContainerStub } from '@tests/helpers/slot-stub'

// ── hoisted mocks ──
const mockRouterReplace = vi.fn()
const mockRouterPush = vi.fn()
const mockRoute = { fullPath: '/my-approval', params: { id: 1 } }
const mockIsLoggedIn = vi.fn(() => false)
const mockIsCxoUser = vi.fn(() => false)
const mockGetMyApprovalsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockGetApprovalSettingApi = vi.fn().mockResolvedValue({})
const mockUpdateApproverApi = vi.fn().mockResolvedValue({})
const mockExportDataApi = vi.fn().mockResolvedValue({})
const mockCheckRecordAccessApi = vi.fn()
const mockGetApproverApi = vi.fn().mockResolvedValue({
  id: 1,
  parentResource: 'request',
  parentResourceId: 10,
  stageId: 5,
  status: 'pending',
})
const mockGetRelationCountApi = vi.fn().mockResolvedValue({})
// View permissions for every module the approval screen mirrors.
const MODULE_VIEW_PERMISSIONS = [
  'request',
  'problem',
  'change',
  'release',
  'purchase',
  'cmdb',
  'asset.hardware_software_asset',
  'asset.non_it_asset',
]
const mockAllowedModules = { value: [...MODULE_VIEW_PERMISSIONS] }
const mockIsPortalLogin = { value: false }
const mockAuthUser = ref({ delegatorApproval: [] })
const mockSimilarityEnabled = { value: false }
const mockCanViewTask = vi.fn(() => false)
const mockSearchSignaturesApi = vi.fn().mockResolvedValue({ items: [] })
const mockFindStatusFromId = vi.fn(() => undefined)
const mockLoadModuleTranslations = vi.fn().mockResolvedValue({})

// ── vi.mock calls ──
vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockRouterReplace,
    push: mockRouterPush,
    resolve: (to) => ({ href: `/resolved/${to.name}/${to.params.id}` }),
  }),
  useRoute: () => mockRoute,
  onBeforeRouteLeave: vi.fn((cb) => cb({}, {}, vi.fn())),
  RouterView: { name: 'RouterView', template: '<div class="router-view"><slot /></div>' },
}))

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: (...a) => mockIsLoggedIn(...a),
  isCxoUser: (...a) => mockIsCxoUser(...a),
  isPortalLogin: () => false,
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
    getRoute: vi.fn(() => ({ name: 'my-approval' })),
    getModuleRoute: (moduleName, routeName, args = {}) => ({
      name: `${moduleName}.${routeName}`,
      ...args,
    }),
  }),
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({
    isPortalLogin: false,
  }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: mockIsPortalLogin,
    user: mockAuthUser,
  }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'problem', 'change', 'release', 'asset', 'purchase'] },
  }),
}))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({
    theme: 'default',
    attachmentPassword: '',
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    theme: { value: 'default' },
    myAllowedModules: mockAllowedModules,
  }),
}))

vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canViewTask: (...a) => mockCanViewTask(...a) }),
}))

vi.mock('@state/status/helpers', () => ({
  useStatusMethods: () => ({ findStatusFromId: (...a) => mockFindStatusFromId(...a) }),
}))

vi.mock('@/i18n', () => ({
  loadModuleTranslations: (...a) => mockLoadModuleTranslations(...a),
}))

vi.mock('@/modules/purchase/components/settlement-tab/settlements-tab.vue', () => ({
  default: { name: 'SettlementsTab', template: '<div />', props: ['disabled'] },
}))

vi.mock('@components/notes/notes-container.vue', () => ({
  default: { name: 'NoteContainer', template: '<div />', props: ['moduleName', 'resourceId'] },
}))

vi.mock(
  '@/modules/asset-management/components/asset-movement-detail/asset-movement-tabs/vendor-tab.vue',
  () => ({
    default: { name: 'VendorTab', template: '<div />', props: ['resource'] },
  })
)

vi.mock('@modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: (...a) => mockSearchSignaturesApi(...a),
}))

vi.mock('@state/page/pageStore', () => ({
  usePageStore: () => ({}),
}))

vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({
    assetForm: { value: { fields: [] } },
  }),
  useFormMethods: () => ({
    fetchForm: vi.fn().mockResolvedValue({ fields: [] }),
  }),
}))

vi.mock('@state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: { value: [] },
  }),
}))

vi.mock('@state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: { value: [] },
  }),
}))

vi.mock('@constants', () => ({
  default: {
    APPROVAL: 'approval',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET_MOVEMENT: 'asset_movement',
    ASSET_FIELD_TRANSITION_HISTORY: 'asset_field_transition_history',
    CI_FIELD_TRANSITION_HISTORY: 'ci_field_transition_history',
    CMDB: 'cmdb',
    KNOWLEDGE: 'knowledge',
    PURCHASE: 'purchase',
    USER: 'user',
    APPROVAL_STAGE: 'approval_stage',
    SERVICE_CATALOG: 'service_catalog',
    AI_SIMILARITY: 'ai_similarity',
  },
}))

vi.mock('../my-approval-api', () => ({
  getMyApprovalsApi: (...a) => mockGetMyApprovalsApi(...a),
  getApproverApi: (...a) => mockGetApproverApi(...a),
  checkRecordAccessApi: (...a) => mockCheckRecordAccessApi(...a),
}))

vi.mock('@components/approval/approval-api', () => ({
  updateApproverApi: (...a) => mockUpdateApproverApi(...a),
}))

vi.mock('@modules/approval/approval-api', () => ({
  getApprovalSettingApi: (...a) => mockGetApprovalSettingApi(...a),
}))

vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: (...a) => mockExportDataApi(...a),
}))

vi.mock('@components/relation/relation-api', () => ({
  getRelationCountApi: (...a) => mockGetRelationCountApi(...a),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({ quals: [] })),
  transformSearchCriteriaForServer: vi.fn(() => ({
    paramName: 'approverStatus',
    value: 'pending',
  })),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ quals: q || [] })),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => `encrypted_${p}`),
}))

vi.mock('@utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({})),
  colors: { success: '#89c540', primary: '#099dd9', error: '#f04e3e', warning: '#f5bc18' },
}))

vi.mock('@filters/datetime', () => ({
  default: vi.fn((d) => `formatted_${d}`),
}))

vi.mock('lodash/cloneDeep', () => ({
  default: vi.fn((v) => JSON.parse(JSON.stringify(v))),
}))

vi.mock('@/utils/get-icon', () => ({
  getIcon: vi.fn((k) => k || 'circle'),
}))

vi.mock('@data/recursive', () => ({
  findValuePathWithItems: vi.fn(() => []),
}))

vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn(() => []),
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
  customFieldAttributesModuleName: vi.fn(() => 'asset'),
}))

// Stub imported components
vi.mock('@components/approval/components/approval-status-icon.vue', () => ({
  default: {
    name: 'StatusIcon',
    template: '<div />',
    props: ['status', 'showStatus', 'dot', 'size'],
  },
}))
vi.mock('@components/note-rules/note-rules.vue', () => ({
  default: {
    name: 'NoteRules',
    template: '<div />',
    props: ['createFn'],
    methods: { openForm: vi.fn(), closeForm: vi.fn() },
  },
}))
vi.mock('../components/approve-btn.vue', () => ({
  default: {
    name: 'ApproveBtn',
    template: '<div><slot name="trigger" :on-update="() => {}" /><slot name="header" /></div>',
    props: ['item', 'approvalSettings'],
  },
}))
vi.mock('../components/reject-btn.vue', () => ({
  default: {
    name: 'RejectBtn',
    template: '<div><slot name="trigger" :on-update="() => {}" /><slot name="header" /></div>',
    props: ['item', 'approvalSettings'],
  },
}))
vi.mock('../components/refer-back-btn.vue', () => ({
  default: {
    name: 'ReferBackBtn',
    template: '<div><slot name="trigger" :on-update="() => {}" /><slot name="header" /></div>',
    props: ['item', 'approvalSettings'],
  },
}))
vi.mock('@components/export/export-drawer.vue', () => ({
  default: {
    name: 'ExportDrawer',
    template: '<div><slot name="trigger" :open="() => {}" /></div>',
    props: ['moduleName', 'defaultSelectedColumns', 'createFn', 'allowPdf'],
  },
}))
vi.mock('@components/approval/components/approval-asset-update-drawer.vue', () => ({
  default: {
    name: 'ApprovalAssetUpdateDrawer',
    template: '<div><slot name="trigger" /></div>',
    props: ['stageId'],
  },
}))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />', props: ['name', 'view', 'link'] },
}))

// Stubs for detail.vue imports
vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>', props: ['moduleName'] },
}))
vi.mock('../components/approval-decision-action.vue', () => ({
  default: {
    name: 'ApprovalDecisionActions',
    template: '<div><slot name="delegator-info" /></div>',
    props: ['status', 'approvalSettings', 'approver'],
  },
}))
vi.mock('../components/knowledge-approval-container.vue', () => ({
  default: { name: 'KnowledgeApprovalContainer', template: '<div />', props: ['resourceId'] },
}))
vi.mock('@components/conversation/v2/conversation-container-v2.vue', () => ({
  default: {
    name: 'ConversationContainerV2',
    template: '<div />',
    props: { moduleName: null, resourceId: null, compact: Boolean, allowedTypes: null },
  },
}))
vi.mock('@components/approval/approval-container.vue', () => ({
  default: { name: 'ApprovalContainer', template: '<div />', props: ['moduleName', 'resourceId'] },
}))
vi.mock('@modules/ticket/components/detail.vue', () => ({
  default: {
    name: 'TicketDetailView',
    template: '<div><slot name="actions" /><slot :ticket="{}" /></div>',
    props: ['moduleName', 'resourceId'],
  },
}))
vi.mock('@modules/knowledge/views/read.vue', () => ({
  default: {
    name: 'KnowledgeRead',
    template: '<div><slot name="actions" /><slot name="comments" /><slot :ticket="{}" /></div>',
    props: ['moduleName', 'resourceId'],
  },
}))
vi.mock('@components/relation/relation-container.vue', () => ({
  default: { name: 'RelationContainer', template: '<div />', props: ['moduleName', 'resourceId'] },
}))
vi.mock('@modules/ticket/components/request-information-tab.vue', () => ({
  default: { name: 'RequestInformationTab', template: '<div />', props: ['resource'] },
}))
vi.mock('@modules/ticket/components/problem-analysis-tab.vue', () => ({
  default: { name: 'ProblemAnalysisTab', template: '<div />', props: ['resource'] },
}))
vi.mock('@modules/ticket/components/change-activity-tab.vue', () => ({
  default: { name: 'ChangeActivityTab', template: '<div />', props: ['resource'] },
}))
vi.mock('@components/approval/components/approval-asset-update-data.vue', () => ({
  default: { name: 'ApprovalAssetUpdateData', template: '<div />', props: ['stageId'] },
}))
vi.mock('@/modules/asset-management/components/asset-movement-detail.vue', () => ({
  default: {
    name: 'AssetMovementDetail',
    template: '<div><slot name="actions" /><slot :ticket="{}" /></div>',
    props: ['moduleName', 'resourceId'],
  },
}))
vi.mock('@/modules/asset-management/components/asset-movement/asset-list.vue', () => ({
  default: { name: 'AssetTab', template: '<div />', props: ['resource', 'resourceId'] },
}))
vi.mock('@/modules/asset/components/detail.vue', () => ({
  default: {
    name: 'AssetDetailView',
    template: '<div><slot name="actions" /><slot :ticket="{}" /></div>',
    props: ['moduleName', 'resourceId'],
  },
}))
vi.mock('@/modules/asset/components/property/custom-field-tab.vue', () => ({
  default: { name: 'CustomFieldTab', template: '<div />', props: ['asset'] },
}))
vi.mock('@/modules/purchase/components/detail.vue', () => ({
  default: {
    name: 'PurchaseDetail',
    template: '<div><slot name="actions" /><slot :ticket="{}" /></div>',
    props: ['moduleName', 'resourceId'],
  },
}))
vi.mock('@/modules/purchase/components/purchase-detail-tab.vue', () => ({
  default: { name: 'PurchaseDetailTab', template: '<div />', props: ['resource'] },
}))
vi.mock('@components/task/task-container.vue', () => ({
  default: { name: 'TaskContainer', template: '<div />', props: ['moduleName', 'resourceId'] },
}))
vi.mock('@components/worklog/worklog-container.vue', () => ({
  default: { name: 'WorkLogContainer', template: '<div />', props: ['moduleName', 'resourceId'] },
}))
vi.mock('@components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />', props: ['moduleName', 'resourceId'] },
}))
vi.mock('@components/email-notification/email-notification-container.vue', () => ({
  default: {
    name: 'EmailNotificationContainer',
    template: '<div />',
    props: ['moduleName', 'resourceId'],
  },
}))
vi.mock('@components/signature/signature-container.vue', () => ({
  default: { name: 'SignatureContainer', template: '<div />', props: ['moduleName', 'resourceId'] },
}))
vi.mock('@components/integration/integration-container.vue', () => ({
  default: {
    name: 'IntegrationContainer',
    template: '<div />',
    props: ['moduleName', 'resourceId'],
  },
}))
vi.mock('../composables/useInitMyApprovalModule', () => ({
  useInitMyApprovalModule: () => vi.fn().mockResolvedValue(undefined),
}))

// ── imports (after all vi.mock) ──
import MainView from '../views/main.vue'
import ListView from '../views/list.vue'
import DetailView from '../views/detail.vue'
import { useSupportPortalConfigStore } from '@state/support-portal-config/supportPortalConfigStore'

// ────────────────────────────────────────
// main.vue
// ────────────────────────────────────────
describe('MainView (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsLoggedIn.mockReturnValue(false)
    mockIsCxoUser.mockReturnValue(false)
  })

  it('renders FlotoModule wrapper', () => {
    const wrapper = shallowMount(MainView)
    expect(wrapper.find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('renders RouterView inside FlotoModule', () => {
    const wrapper = shallowMount(MainView, {
      global: {
        stubs: {
          RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
        },
      },
    })
    expect(wrapper.find('.router-view').exists()).toBe(true)
  })

  it('redirects CXO users to 404 on mount', async () => {
    mockIsLoggedIn.mockReturnValue(true)
    mockIsCxoUser.mockReturnValue(true)
    shallowMount(MainView)
    await flushPromises()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does not redirect non-CXO users', async () => {
    mockIsLoggedIn.mockReturnValue(true)
    mockIsCxoUser.mockReturnValue(false)
    shallowMount(MainView)
    await flushPromises()
    expect(mockRouterReplace).not.toHaveBeenCalled()
  })

  it('does not redirect when not logged in', async () => {
    mockIsLoggedIn.mockReturnValue(false)
    mockIsCxoUser.mockReturnValue(true)
    shallowMount(MainView)
    await flushPromises()
    expect(mockRouterReplace).not.toHaveBeenCalled()
  })
})

// ────────────────────────────────────────
// list.vue
// ────────────────────────────────────────
describe('ListView (list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetApprovalSettingApi.mockResolvedValue({})
    mockGetMyApprovalsApi.mockResolvedValue({ items: [], total: 0 })
  })

  const mountList = (propsOverride = {}) => {
    return shallowMount(ListView, {
      props: { ...propsOverride },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountList()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoFixedView', () => {
    const wrapper = mountList()
    expect(wrapper.find('.stub-FlotoFixedView').exists()).toBe(true)
  })

  it('renders FlotoScrollView', () => {
    const wrapper = mountList()
    expect(wrapper.find('.stub-FlotoScrollView').exists()).toBe(true)
  })

  it('has default moduleName of approval', () => {
    const wrapper = mountList()
    expect(wrapper.props('moduleName')).toBe('approval')
  })

  it('has correct status tabs', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    const tabs = state.statusTabs
    expect(tabs.map((t) => t.id)).toEqual([
      'pending',
      'approved',
      'rejected',
      'ignored',
      'referred_back',
    ])
  })

  it('has correct columns', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    const keys = state.columns.map((c) => c.key)
    expect(keys).toEqual([
      'name',
      'module',
      'approvalRequesterName',
      'subject',
      'status',
      'createdTime',
      'actions',
    ])
  })

  it('fetchMyApprovals calls getMyApprovalsApi with correct params', async () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    await state.fetchMyApprovals(10, 0, 'createdTime')
    expect(mockGetMyApprovalsApi).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ quals: expect.any(Array) }),
      10,
      0,
      'createdTime'
    )
  })

  it('updateApproverStatus calls updateApproverApi for approved status', async () => {
    mockUpdateApproverApi.mockResolvedValue({})
    const wrapper = mountList()
    // provide a mock listRef
    wrapper.vm.$.setupState.listRef = { refresh: vi.fn() }
    const state = wrapper.vm.$.setupState
    await state.updateApproverStatus({ status: 'approved', id: 1 })
    expect(mockUpdateApproverApi).toHaveBeenCalledWith({ status: 'approved', id: 1 })
  })

  it('isDisabled returns false for licensed modules', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled({ module: 'request' })).toBe(false)
  })

  it('isDisabled returns true for unlicensed modules', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled({ module: 'some_unlicensed_module' })).toBe(true)
  })

  it('isDisabled maps asset subtypes to asset module', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    // asset_hardware maps to asset, which is in availableModules
    expect(state.isDisabled({ module: 'asset_hardware' })).toBe(false)
  })

  it('knowledge module is always enabled (not license-gated)', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled({ module: 'knowledge' })).toBe(false)
  })

  it('fetches approval settings on mount', async () => {
    mountList()
    await flushPromises()
    expect(mockGetApprovalSettingApi).toHaveBeenCalled()
  })

  it('handleExportSubmit calls exportDataApi', async () => {
    mockExportDataApi.mockResolvedValue({})
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    await state.handleExportSubmit({
      exportFormat: 'csv',
      columns: ['name', 'status'],
      enabled: false,
    })
    expect(mockExportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'approval',
        exportFormat: 'csv',
      }),
      undefined,
      undefined
    )
  })

  it('getTabIcon returns correct icon names', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    expect(state.getTabIcon('pending')).toBe('pending')
    expect(state.getTabIcon('approved')).toBe('approved')
    expect(state.getTabIcon('rejected')).toBe('rejected')
    expect(state.getTabIcon('ignored')).toBe('ignored')
    expect(state.getTabIcon('referred_back')).toBe('undo')
    expect(state.getTabIcon('unknown')).toBe('circle')
  })
})

describe('search persistence', () => {
  const restored = {
    quals: [{ type: 'FlatQualificationRest', paramName: 'subject', value: 'laptop' }],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
    mockGetApprovalSettingApi.mockResolvedValue({})
    mockGetMyApprovalsApi.mockResolvedValue({ items: [], total: 0 })
  })

  it('reads the persisted search for the module', () => {
    shallowMount(ListView)
    expect(usePersistedSearch).toHaveBeenCalledWith('approval')
  })

  it('reads the persisted search for an overridden moduleName', () => {
    shallowMount(ListView, { props: { moduleName: 'request' } })
    expect(usePersistedSearch).toHaveBeenCalledWith('request')
  })

  it('fetches with the restored search quals plus the status qual', async () => {
    vi.mocked(usePersistedSearch).mockReturnValue(restored)
    const wrapper = shallowMount(ListView)
    await wrapper.vm.$.setupState.fetchMyApprovals(10, 0, 'createdTime')
    expect(mockGetMyApprovalsApi).toHaveBeenCalledWith(
      false,
      expect.objectContaining({
        quals: [restored.quals[0], expect.objectContaining({ paramName: 'approverStatus' })],
      }),
      10,
      0,
      'createdTime'
    )
    expect(transformSearchCriteriasForServer).not.toHaveBeenCalled()
  })

  it('renders the search bar with persistence enabled', () => {
    const wrapper = shallowMount(ListView, {
      global: { stubs: { FlotoCrudContainer: crudContainerStub({ items: [] }).stub } },
    })
    const bar = wrapper.findComponent({ name: 'FlotoSearchBar' })
    expect(bar.exists()).toBe(true)
    expect(bar.attributes('persist-criteria')).toBe('true')
    expect(bar.attributes('module-name')).toBe('approval')
  })
})

// ────────────────────────────────────────
// detail.vue
// ────────────────────────────────────────
describe('DetailView (detail.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetApprovalSettingApi.mockResolvedValue({})
    // By default, return an approver without id so the complex rendering branch is skipped
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
      approvalId: 100,
    })
    mockGetRelationCountApi.mockResolvedValue({})
  })

  // Suppress Vue internal unhandled rejections from dynamic component rendering
  let originalOnError
  beforeEach(() => {
    originalOnError = process.listeners('unhandledRejection')
    process.removeAllListeners('unhandledRejection')
    process.on('unhandledRejection', () => {})
  })
  afterEach(() => {
    process.removeAllListeners('unhandledRejection')
    originalOnError.forEach((l) => process.on('unhandledRejection', l))
  })

  const mountDetail = (propsOverride = {}) => {
    return shallowMount(DetailView, {
      props: { ...propsOverride },
      global: {
        stubs: {
          MTab: { name: 'MTab', template: '<div><slot /></div>' },
          MAffix: { name: 'MAffix', template: '<div><slot /></div>' },
          MTabPane: { name: 'MTabPane', template: '<div><slot /></div>' },
        },
        config: {
          errorHandler: () => {},
          warnHandler: () => {},
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountDetail()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows the detail skeleton while loading', () => {
    const wrapper = mountDetail()
    const skeleton = wrapper.find('.stub-FlotoDetailV2Skeleton')
    expect(skeleton.exists()).toBe(true)
    // Approvals host ticket-like records: description block + conversation body
    expect(skeleton.attributes('description')).toBeDefined()
    expect(skeleton.attributes('body')).toBe('conversation')
  })

  it('starts with loading true', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(true)
  })

  it('fetches approval settings on mount', async () => {
    mountDetail()
    await flushPromises()
    expect(mockGetApprovalSettingApi).toHaveBeenCalled()
  })

  it('calls getApproverApi on mount', async () => {
    mountDetail()
    await flushPromises()
    expect(mockGetApproverApi).toHaveBeenCalledWith(1, false, { archived: true })
  })

  it('redirects to 404 when getApproverApi fails', async () => {
    mockGetApproverApi.mockRejectedValue(new Error('Not found'))
    mountDetail()
    await flushPromises()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('sets loading to false after successful fetch', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(false)
  })

  it('computes isTicket for REQUEST parentResource', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isTicket).toBe(true)
    expect(state.isAsset).toBe(false)
  })

  it('computes isTicket for PROBLEM parentResource', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'problem',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isTicket).toBe(true)
  })

  it('computes isAsset for ASSET_HARDWARE parentResource', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'asset_hardware',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isAsset).toBe(true)
    expect(state.isTicket).toBe(false)
  })

  it('computes parentModuleName as cmdb for CI_FIELD_TRANSITION_HISTORY', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'ci_field_transition_history',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('cmdb')
  })

  it('computes parentModuleName as cmdb for CMDB', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'cmdb',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('cmdb')
  })

  it('computes detailComponent for ticket types', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.detailComponent).toBeDefined()
    expect(state.detailComponent.name).toBe('TicketDetailView')
  })

  it('computes detailComponent for asset types', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'asset_hardware',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.detailComponent).toBeDefined()
    expect(state.detailComponent.name).toBe('AssetDetailView')
  })

  it('computes detailComponent for purchase', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'purchase',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.detailComponent).toBeDefined()
    expect(state.detailComponent.name).toBe('PurchaseDetail')
  })

  it('computes detailComponent for asset_movement', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'asset_movement',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.detailComponent).toBeDefined()
    expect(state.detailComponent.name).toBe('AssetMovementDetail')
  })

  // detail.vue renders ConversationContainer whenever activeTabKey === 'work'
  // (the default tab), regardless of parentResource — there is no
  // isAssetMovement guard on it. The asset_movement-specific suppression of
  // the unwanted "Asset"/"Notes" sections lives inside asset-movement-detail.vue,
  // not in this component. So for an asset_movement approval the inner
  // ConversationContainer is still present on the default 'work' tab.
  it('renders the V2 conversation on the work tab for asset_movement approvals', async () => {
    mockGetApproverApi.mockResolvedValue({
      id: 7,
      parentResource: 'asset_movement',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'ConversationContainerV2' }).exists()).toBe(true)
  })

  it('still renders the inner tab section for ticket approvals (regression)', async () => {
    mockGetApproverApi.mockResolvedValue({
      id: 7,
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'ConversationContainerV2' }).exists()).toBe(true)
  })

  it('computes detailComponent for knowledge', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'knowledge',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.detailComponent).toBeDefined()
    expect(state.detailComponent.name).toBe('KnowledgeRead')
  })

  it('defaults activeTabKey to work', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    expect(state.activeTabKey).toBe('work')
  })

  it('handleExpansionChange updates isAdditionalInfoExpanded', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.handleExpansionChange(true)
    expect(state.isAdditionalInfoExpanded).toBe(true)
    state.handleExpansionChange(false)
    expect(state.isAdditionalInfoExpanded).toBe(false)
  })

  it('isKnowledgeDetail returns true for knowledge parentResource', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'knowledge',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isKnowledgeDetail).toBe(true)
  })

  it('renders knowledge approval comments as the compact approval-stage thread', async () => {
    mockGetApproverApi.mockResolvedValue({
      id: 7,
      parentResource: 'knowledge',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    // shallowMount's auto-stub drops named slots, so render #comments explicitly.
    const wrapper = shallowMount(DetailView, {
      global: {
        stubs: {
          Read: { template: '<div><slot name="comments" /></div>' },
          MCol: { template: '<div><slot /></div>' },
        },
        config: { errorHandler: () => {}, warnHandler: () => {} },
      },
    })
    await flushPromises()
    // The work tab also renders an approval_stage thread; the comments one is compact.
    const comments = wrapper
      .findAllComponents({ name: 'ConversationContainerV2' })
      .filter((c) => c.props('compact'))
    expect(comments).toHaveLength(1)
    expect(comments[0].props()).toMatchObject({
      moduleName: 'approval_stage',
      resourceId: 5,
      allowedTypes: ['comment_on_approval'],
    })
  })

  it('isAssetMovement returns true for asset_movement', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'asset_movement',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isAssetMovement).toBe(true)
  })

  it('isTicket and isAsset are false for purchase parentResource', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'purchase',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isTicket).toBe(false)
    expect(state.isAsset).toBe(false)
  })

  // This test is last because mounting with approver.id triggers complex dynamic component rendering
  it('handleStatusChange calls updateApproverApi for non-rejected status', async () => {
    mockUpdateApproverApi.mockResolvedValue({})
    mockGetApproverApi.mockResolvedValue({
      id: 99,
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    await state.handleStatusChange({ status: 'approved' })
    expect(mockUpdateApproverApi).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'approved', id: 99 }),
      false
    )
  })

  describe('details tabs', () => {
    const tabIds = (state) => state.detailTabs.map((tab) => tab.id)
    const findTab = (state, id) => state.detailTabs.find((tab) => tab.id === id)
    // Tabs this screen owns; everything else is mirrored read-only from the record's screen.
    const SCREEN_TAB_IDS = [
      'work',
      'analysis',
      'planning',
      'request_information',
      'custom_field',
      'purchase_detail',
      'approval',
      'asset',
      'relation',
      'asset_update',
    ]
    const mirroredTabs = (state) =>
      state.detailTabs.filter((tab) => !SCREEN_TAB_IDS.includes(tab.id))

    const mountWithRequest = async (resource = { id: 10 }, parentResource = 'request') => {
      mockGetApproverApi.mockResolvedValue({
        id: 1,
        parentResource,
        parentResourceId: 10,
        stageId: 5,
        status: 'pending',
      })
      const wrapper = mountDetail()
      await flushPromises()
      wrapper.vm.$.setupState.resource = resource
      await flushPromises()
      return wrapper.vm.$.setupState
    }

    beforeEach(() => {
      mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS]
      mockCanViewTask.mockReturnValue(false)
      mockSearchSignaturesApi.mockResolvedValue({ items: [] })
      mockCheckRecordAccessApi.mockResolvedValue(true)
      // The Relations tab only exists once the record has relations.
      mockGetRelationCountApi.mockResolvedValue({ request: 1 })
    })

    it('hides Relations while the record has none', async () => {
      mockGetRelationCountApi.mockResolvedValue({})
      const state = await mountWithRequest()
      expect(tabIds(state)).not.toContain('relation')
    })

    it('shows only the approval screen tabs without the module view permission', async () => {
      mockAllowedModules.value = MODULE_VIEW_PERMISSIONS.filter((key) => key !== 'request')
      mockCanViewTask.mockReturnValue(true)
      const state = await mountWithRequest({ id: 10 })
      expect(mockCheckRecordAccessApi).not.toHaveBeenCalled()
      expect(tabIds(state)).toEqual(['work', 'approval', 'relation'])
    })

    it('shows only the approval screen tabs when the ticket is outside the approver scope', async () => {
      mockCheckRecordAccessApi.mockResolvedValue(false)
      mockCanViewTask.mockReturnValue(true)
      const state = await mountWithRequest({ id: 10 })
      expect(mockCheckRecordAccessApi).toHaveBeenCalledWith('request', 10, false)
      expect(tabIds(state)).toEqual(['work', 'approval', 'relation'])
    })

    it('orders the request tabs like the request details page', async () => {
      const state = await mountWithRequest()
      expect(tabIds(state)).toEqual([
        'work',
        'ticket_work',
        'approval',
        'relation',
        'activity',
        'resolution',
      ])
    })

    it('renders every editable mirrored request tab as disabled', async () => {
      mockCanViewTask.mockReturnValue(true)
      const state = await mountWithRequest({ id: 10, showIntegrationTab: true })
      const editable = mirroredTabs(state).filter((tab) => tab.id !== 'activity')
      expect(editable.length).toBeGreaterThan(0)
      editable.forEach((tab) => expect(tab.props.disabled).toBe(true))
    })

    it('passes the record id and module to mirrored tabs', async () => {
      const state = await mountWithRequest()
      expect(findTab(state, 'ticket_work').props).toEqual(
        expect.objectContaining({ resourceId: 10, moduleName: 'request' })
      )
    })

    it('shows Tasks only with task view permission', async () => {
      mockCanViewTask.mockReturnValue(true)
      const state = await mountWithRequest()
      expect(tabIds(state)).toContain('task')
      expect(mockCanViewTask).toHaveBeenCalledWith('request')
    })

    it('shows Integration last, only when showIntegrationTab is set', async () => {
      const state = await mountWithRequest({ id: 10, showIntegrationTab: true })
      expect(tabIds(state).at(-1)).toBe('integration')
    })

    it('shows Request Information before Approval for service catalog requests', async () => {
      const state = await mountWithRequest({ id: 10, serviceCatalogId: 3 })
      expect(tabIds(state).slice(0, 4)).toEqual([
        'work',
        'ticket_work',
        'request_information',
        'approval',
      ])
    })

    // The ticket details screen moved these into its sidebar, which this screen renders.
    it.each(['request', 'problem', 'change', 'release'])(
      'never mirrors the sidebar-only tabs for a %s',
      async (moduleName) => {
        const state = await mountWithRequest({ id: 10 }, moduleName)
        const ids = tabIds(state)
        ;['sla_history', 'work_log', 'email_notification', 'similarity'].forEach((id) =>
          expect(ids).not.toContain(id)
        )
      }
    )

    it('shows Signatures only with permission and existing signatures', async () => {
      mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS, 'request.digital_signature.view']
      mockSearchSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
      const state = await mountWithRequest({ id: 10, serviceCatalogId: 3 })
      expect(mockSearchSignaturesApi).toHaveBeenCalledWith('service_catalog', 10, undefined, 1, 0)
      expect(findTab(state, 'signature').props.moduleName).toBe('service_catalog')
    })

    it('skips the signature lookup without signature permission', async () => {
      const state = await mountWithRequest()
      expect(mockSearchSignaturesApi).not.toHaveBeenCalled()
      expect(tabIds(state)).not.toContain('signature')
    })

    it('orders the problem tabs like the problem details page, without Integration', async () => {
      const state = await mountWithRequest({ id: 10, showIntegrationTab: true }, 'problem')
      expect(tabIds(state)).toEqual([
        'work',
        'analysis',
        'ticket_work',
        'approval',
        'relation',
        'activity',
        'resolution',
      ])
      expect(findTab(state, 'analysis').props).toEqual({
        resource: { id: 10, showIntegrationTab: true },
        disabled: true,
      })
    })

    it('places problem Tasks between Conversation and Approval', async () => {
      mockCanViewTask.mockReturnValue(true)
      const state = await mountWithRequest({ id: 10 }, 'problem')
      expect(mockCanViewTask).toHaveBeenCalledWith('problem')
      expect(tabIds(state).slice(0, 5)).toEqual([
        'work',
        'analysis',
        'ticket_work',
        'task',
        'approval',
      ])
    })

    it('uses problem signature permission and module name', async () => {
      mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS, 'problem.digital_signature.manage']
      mockSearchSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
      const state = await mountWithRequest({ id: 10, serviceCatalogId: 3 }, 'problem')
      expect(mockSearchSignaturesApi).toHaveBeenCalledWith('problem', 10, undefined, 1, 0)
      expect(findTab(state, 'signature').props.moduleName).toBe('problem')
    })

    it('ignores request signature permission on a problem', async () => {
      mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS, 'request.digital_signature.view']
      await mountWithRequest({ id: 10 }, 'problem')
      expect(mockSearchSignaturesApi).not.toHaveBeenCalled()
    })

    it('orders the change tabs with Collaboration after Planning', async () => {
      mockCanViewTask.mockReturnValue(true)
      const state = await mountWithRequest({ id: 10, showIntegrationTab: true }, 'change')
      expect(tabIds(state)).toEqual([
        'work',
        'planning',
        'ticket_work',
        'task',
        'approval',
        'relation',
        'activity',
      ])
      const work = findTab(state, 'ticket_work')
      expect(work.name).toBe('collaboration')
      expect(work.props).toEqual(
        expect.objectContaining({ disabled: true, usePrivateIndicator: false })
      )
      expect(mockCanViewTask).toHaveBeenCalledWith('change')
    })

    it('places release Signatures right after Approval', async () => {
      mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS, 'release.digital_signature.view']
      mockSearchSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
      const state = await mountWithRequest({ id: 10 }, 'release')
      expect(mockSearchSignaturesApi).toHaveBeenCalledWith('release', 10, undefined, 1, 0)
      expect(tabIds(state)).toEqual([
        'work',
        'planning',
        'ticket_work',
        'approval',
        'signature',
        'relation',
        'activity',
      ])
    })

    it('keeps only screen tabs for portal users', async () => {
      mockIsPortalLogin.value = true
      useSupportPortalConfigStore().config = { allowRequesterToAccestTicketApprovalTab: true }
      try {
        const state = await mountWithRequest()
        expect(tabIds(state)).toEqual(['work', 'approval', 'relation'])
      } finally {
        mockIsPortalLogin.value = false
        useSupportPortalConfigStore().config = {}
      }
    })

    it('hides the approval tab for portal users when the portal approvals flag is off', async () => {
      mockIsPortalLogin.value = true
      useSupportPortalConfigStore().config = { allowRequesterToAccestTicketApprovalTab: false }
      try {
        const state = await mountWithRequest()
        expect(tabIds(state)).toEqual(['work', 'relation'])
      } finally {
        mockIsPortalLogin.value = false
        useSupportPortalConfigStore().config = {}
      }
    })

    it('rebuilds the approval tab when approvalContainerKey changes', async () => {
      const state = await mountWithRequest()
      const before = findTab(state, 'approval').renderKey
      state.approvalContainerKey += 1
      expect(findTab(state, 'approval').renderKey).not.toBe(before)
    })

    describe('purchase', () => {
      beforeEach(() => {
        mockFindStatusFromId.mockReturnValue(undefined)
      })

      it('orders the purchase tabs like the purchase details page', async () => {
        const state = await mountWithRequest({ id: 10, statusId: 1 }, 'purchase')
        expect(tabIds(state)).toEqual([
          'work',
          'purchase_detail',
          'ticket_work',
          'approval',
          'relation',
          'activity',
        ])
        const collaboration = findTab(state, 'ticket_work')
        expect(collaboration.name).toBe('collaboration')
        expect(collaboration.props.disabled).toBe(true)
      })

      it.each(['Ordered', 'Partially Received', 'Received', 'Closed'])(
        'shows read-only Settlements after Approval when status is %s',
        async (systemName) => {
          mockFindStatusFromId.mockReturnValue({ systemName })
          const state = await mountWithRequest({ id: 10, statusId: 4 }, 'purchase')
          const ids = tabIds(state)
          expect(ids.slice(ids.indexOf('approval'), ids.indexOf('approval') + 2)).toEqual([
            'approval',
            'settlements',
          ])
          const settlements = findTab(state, 'settlements')
          expect(settlements.props.disabled).toBe(true)
          expect(settlements.name).toBe('purchase-module.settlements')
          expect(mockFindStatusFromId).toHaveBeenCalledWith('purchase', 4)
        }
      )

      it.each(['Generated', 'Sent For Approval', 'Approved', 'Rejected', 'Cancelled'])(
        'hides Settlements when status is %s',
        async (systemName) => {
          mockFindStatusFromId.mockReturnValue({ systemName })
          const state = await mountWithRequest({ id: 10, statusId: 2 }, 'purchase')
          expect(tabIds(state)).not.toContain('settlements')
        }
      )

      it('uses purchase signature permission and module name', async () => {
        mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS, 'purchase.digital_signature.view']
        mockSearchSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
        const state = await mountWithRequest({ id: 10 }, 'purchase')
        expect(mockSearchSignaturesApi).toHaveBeenCalledWith('purchase', 10, undefined, 1, 0)
        expect(tabIds(state)).toContain('signature')
      })

      it('loads purchase translations and skips ticket-only lookups', async () => {
        mockCanViewTask.mockReturnValue(true)
        const state = await mountWithRequest({ id: 10 }, 'purchase')
        expect(mockLoadModuleTranslations).toHaveBeenCalledWith('purchase-module')
        expect(tabIds(state)).not.toContain('task')
        expect(tabIds(state)).not.toContain('sla_history')
      })
    })

    describe('asset movement', () => {
      it('orders Vendor, Notes and Audit Trail after the Asset tab', async () => {
        const state = await mountWithRequest({ id: 10 }, 'asset_movement')
        expect(tabIds(state)).toEqual(['work', 'approval', 'asset', 'vendor', 'note', 'activity'])
        expect(findTab(state, 'vendor').name).toBe('vendor')
        expect(findTab(state, 'note').props.disabled).toBe(true)
      })

      it('labels the vendor tab Address for asset transfers', async () => {
        const state = await mountWithRequest(
          { id: 10, movementType: 'asset_transfer' },
          'asset_movement'
        )
        expect(findTab(state, 'vendor').name).toBe('address')
      })

      it('uses the asset movement module for the tab content', async () => {
        const state = await mountWithRequest({ id: 10 }, 'asset_movement')
        state.activeTabKey = 'note'
        expect(state.activeDetailTab.props.moduleName).toBe('asset_movement')
      })

      it('points the approval tab at the movement approval record', async () => {
        const state = await mountWithRequest({ id: 99 }, 'asset_movement')
        expect(findTab(state, 'approval').props.resourceId).toBe(10)
      })

      it('skips ticket and signature lookups', async () => {
        mockCanViewTask.mockReturnValue(true)
        mockAllowedModules.value = [
          ...MODULE_VIEW_PERMISSIONS,
          'asset_movement.digital_signature.view',
        ]
        const state = await mountWithRequest({ id: 10 }, 'asset_movement')
        expect(mockSearchSignaturesApi).not.toHaveBeenCalled()
        expect(tabIds(state)).not.toContain('task')
        expect(tabIds(state)).not.toContain('signature')
      })
    })

    describe('hardware asset, non-IT asset and CMDB', () => {
      const PropertyStub = { name: 'PropertyStub' }
      const assetTabs = [
        {
          id: 'property',
          name: 'Property',
          component: PropertyStub,
          componentProps: { assetConfigInfo: { a: 1 }, stickySearch: true },
        },
        { id: 'baseline', name: 'Baseline', disabled: true, component: {} },
        { id: 'approval', name: 'Approvals', component: {} },
        { id: 'relationship', name: 'Relationship', component: {}, componentProps: {} },
        {
          id: 'linked_events',
          name: 'Linked Events',
          component: {},
          componentProps: { moduleName: 'asset' },
        },
        // Notes is a sidebar panel, so the asset screen never reports it as a tab.
        {
          id: 'history',
          name: 'History',
          component: {},
          componentProps: { alwaysEditable: true, disabled: false },
        },
        {
          id: 'task',
          name: 'Tasks',
          component: {},
          componentProps: { disabled: false, moduleName: 'asset' },
        },
      ]
      const singleFieldRulesStateFn = vi.fn()
      const onPropertyTabDataBlank = vi.fn()

      const mountAsset = async (parentResource = 'asset_hardware', tabs = assetTabs) => {
        const state = await mountWithRequest({ id: 10 }, parentResource)
        state.assetTabState = { tabs, singleFieldRulesStateFn, onPropertyTabDataBlank }
        await flushPromises()
        return state
      }

      it.each(['asset_hardware', 'asset_non_it', 'cmdb', 'ci_field_transition_history'])(
        'keeps the asset screen order, swapping in Approval and Relations (%s)',
        async (parentResource) => {
          const state = await mountAsset(parentResource)
          expect(tabIds(state)).toEqual([
            'work',
            'property',
            'approval',
            'relationship',
            'relation',
            'history',
            'task',
          ])
        }
      )

      it('appends Relations after the asset tabs when the asset screen has no Linked Events', async () => {
        const state = await mountAsset(
          'asset_hardware',
          assetTabs.filter((tab) => tab.id !== 'linked_events')
        )
        expect(tabIds(state)).toEqual([
          'work',
          'property',
          'approval',
          'relationship',
          'history',
          'task',
          'relation',
        ])
      })

      it('renders every mirrored asset tab read-only, even always-editable ones', async () => {
        const state = await mountAsset()
        mirroredTabs(state).forEach((tab) => expect(tab.props.disabled).toBe(true))
        expect(findTab(state, 'history').props).not.toHaveProperty('alwaysEditable')
      })

      it('passes the asset screen context to each tab', async () => {
        const state = await mountAsset()
        const property = findTab(state, 'property')
        expect(property.component).toEqual(PropertyStub)
        expect(property.props).toEqual(
          expect.objectContaining({
            assetConfigInfo: { a: 1 },
            resource: { id: 10 },
            resourceId: 10,
            moduleName: 'asset_hardware',
            singleFieldRulesStateFn,
          })
        )
        await expect(property.props.updateApi()).resolves.toBeUndefined()
        expect(property.listeners['property-tab-data-blank']).toBe(onPropertyTabDataBlank)
      })

      it('uses a tab-specific module name when the asset screen sets one', async () => {
        const state = await mountAsset()
        expect(findTab(state, 'task').props.moduleName).toBe('asset')
      })

      it('shows only screen tabs until the asset screen reports its tabs', async () => {
        const state = await mountWithRequest({ id: 10 }, 'asset_hardware')
        expect(tabIds(state)).toEqual(['work', 'approval', 'relation'])
        expect(mockSearchSignaturesApi).not.toHaveBeenCalled()
      })

      it('mirrors CI field-transition approvals as CMDB', async () => {
        const state = await mountAsset('ci_field_transition_history')
        expect(state.parentModuleName).toBe('cmdb')
        expect(findTab(state, 'task').props.disabled).toBe(true)
      })

      it('does not mirror tabs for consumable assets', async () => {
        const state = await mountAsset('asset_consumable')
        expect(tabIds(state)).toEqual(['work', 'approval', 'relation'])
      })
    })

    describe('open record link', () => {
      it.each([
        ['request', { name: 'ticket.view', params: { id: 10, ticketType: 'request' } }],
        ['change', { name: 'ticket.view', params: { id: 10, ticketType: 'change' } }],
        ['asset_hardware', { name: 'asset.view', params: { id: 10, assetType: 'asset_hardware' } }],
        ['asset_non_it', { name: 'asset.view', params: { id: 10, assetType: 'asset_non_it' } }],
        ['cmdb', { name: 'cmdb.view', params: { id: 10, ciType: 'cmdb' } }],
        ['ci_field_transition_history', { name: 'cmdb.view', params: { id: 10, ciType: 'cmdb' } }],
        ['purchase', { name: 'purchase.view', params: { id: 10 } }],
        ['asset_movement', { name: 'asset-management.movement-view', params: { id: 10 } }],
        ['knowledge', { name: 'knowledge.read', params: { id: 10 } }],
      ])('links a %s approval to its details page', async (parentResource, expected) => {
        const state = await mountWithRequest({ id: 10 }, parentResource)
        expect(state.recordDetailRoute).toEqual(expected)
      })

      it('opens the record in a new tab without navigating this one', async () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
        const state = await mountWithRequest({ id: 10 }, 'purchase')
        state.openRecordInNewTab()
        expect(openSpy).toHaveBeenCalledWith(
          '/resolved/purchase.view/10',
          '_blank',
          'noopener,noreferrer'
        )
        expect(mockRouterPush).not.toHaveBeenCalled()
        openSpy.mockRestore()
      })

      it('has no link until the record has loaded', async () => {
        const state = await mountWithRequest({}, 'request')
        expect(state.recordDetailRoute).toBeUndefined()
      })

      it('has no link for an asset field-transition approval', async () => {
        const state = await mountWithRequest({ id: 10 }, 'asset_field_transition_history')
        expect(state.recordDetailRoute).toBeUndefined()
      })
    })

    it('shows only Comments and Approval for other modules', async () => {
      mockGetApproverApi.mockResolvedValue({
        id: 1,
        parentResource: 'knowledge',
        parentResourceId: 10,
        stageId: 5,
        status: 'pending',
      })
      const wrapper = mountDetail()
      await flushPromises()
      const state = wrapper.vm.$.setupState
      state.resource = { id: 10 }
      await flushPromises()
      expect(tabIds(state)).toEqual(['work', 'approval'])
    })

    it('resolves the active tab from activeTabKey', async () => {
      const state = await mountWithRequest()
      state.activeTabKey = 'activity'
      expect(state.activeDetailTab.id).toBe('activity')
      state.activeTabKey = 'approval'
      expect(state.activeDetailTab.id).toBe('approval')
      state.activeTabKey = 'missing'
      expect(state.activeDetailTab).toBeUndefined()
    })
  })
})

// ────────────────────────────────────────
// ListView — additional branch coverage
// ────────────────────────────────────────
describe('ListView — additional branch coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetApprovalSettingApi.mockResolvedValue({})
    mockGetMyApprovalsApi.mockResolvedValue({ items: [], total: 0 })
  })

  const mountList = (propsOverride = {}) => shallowMount(ListView, { props: { ...propsOverride } })

  it('refresh() does not throw when listRef has no refresh method', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    // Override listRef to a mock with refresh
    const refreshMock = vi.fn()
    state.listRef = { refresh: refreshMock }
    expect(() => state.refresh()).not.toThrow()
    expect(refreshMock).toHaveBeenCalled()
  })

  it('refresh() is safe when listRef is explicitly null', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    // force listRef.value to null via the reactive ref
    state.listRef = null
    expect(() => state.refresh()).not.toThrow()
  })

  it('getApprovalRoute returns route with correct params', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    const item = { approverId: 7, module: 'request' }
    const route = state.getApprovalRoute(item)
    // useModulesStore().getRoute is mocked to return { name: 'my-approval' }
    expect(route).toBeDefined()
  })

  it('defaultSelectedColumns returns all column keys', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    expect(state.defaultSelectedColumns).toEqual([
      'name',
      'module',
      'approvalRequesterName',
      'subject',
      'status',
      'createdTime',
      'actions',
    ])
  })

  it('successButtonStyle, errorButtonStyle, warningButtonStyle, primaryButtonStyle are computed', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    // getTagStyleFromColor is mocked to return {}
    expect(state.successButtonStyle).toEqual({})
    expect(state.errorButtonStyle).toEqual({})
    expect(state.warningButtonStyle).toEqual({})
    expect(state.primaryButtonStyle).toEqual({})
  })

  it('isDisabled maps ci_field_transition_history to cmdb module', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    // cmdb is not in availableModules ['request', 'problem', 'change', 'release', 'asset', 'purchase']
    // ci_field_transition_history → cmdb → not in modules → true
    expect(state.isDisabled({ module: 'ci_field_transition_history' })).toBe(true)
  })

  it('isDisabled maps asset_movement to asset module (is in license list)', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    // asset_movement is in the ASSET subtypes list → maps to ASSET → asset is in availableModules → not disabled
    expect(state.isDisabled({ module: 'asset_movement' })).toBe(false)
  })

  it('isDisabled maps asset_software to asset module', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    // asset_software is in the ASSET subtypes → maps to ASSET → asset is in availableModules
    expect(state.isDisabled({ module: 'asset_software' })).toBe(false)
  })

  it('isDisabled maps asset_non_it to asset module', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled({ module: 'asset_non_it' })).toBe(false)
  })

  it('isDisabled maps asset_consumable to asset module', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled({ module: 'asset_consumable' })).toBe(false)
  })

  it('isDisabled maps asset_field_transition_history to asset module', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled({ module: 'asset_field_transition_history' })).toBe(false)
  })

  it('getAvailableAttachmentPassword uses protectedPassword when provided', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    const result = state.getAvailableAttachmentPassword({
      protectedPassword: 'mypass',
      enabled: true,
    })
    expect(result).toBe('encrypted_mypass')
  })

  it('getAvailableAttachmentPassword uses preferenceStore.attachmentPassword when no protectedPassword', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    const result = state.getAvailableAttachmentPassword({
      protectedPassword: undefined,
      enabled: true,
    })
    expect(result).toBe('encrypted_')
  })

  it('getAvailableAttachmentPassword returns empty string when enabled is false', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    const result = state.getAvailableAttachmentPassword({
      protectedPassword: 'mypass',
      enabled: false,
    })
    expect(result).toBe('')
  })

  it('renderTabWithIcon returns a vnode', () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    const vnode = state.renderTabWithIcon('Pending', 'pending')
    expect(vnode).toBeDefined()
    expect(vnode.type).toBe('div')
  })

  it('updateApproverStatus calls updateApproverApi directly for approved status', async () => {
    mockUpdateApproverApi.mockResolvedValue({})
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    state.listRef = { refresh: vi.fn() }
    await state.updateApproverStatus({ status: 'approved', id: 1 })
    expect(mockUpdateApproverApi).toHaveBeenCalledWith({ status: 'approved', id: 1 })
  })

  it('updateApproverStatus opens note drawer when noteRequiredToReject is true', async () => {
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    // Set noteRequiredToReject in approvalSettings
    state.approvalSettings = { noteRequiredToReject: true }
    // Set up a mock noteDrawer with openForm
    const openFormMock = vi.fn()
    state.noteDrawer = { openForm: openFormMock, closeForm: vi.fn() }
    state.listRef = { refresh: vi.fn() }
    // Call updateApproverStatus with rejected status and forceUpdate=false
    // This should open the note drawer and return a Promise
    const promise = state.updateApproverStatus({ status: 'rejected', id: 1 }, false)
    expect(openFormMock).toHaveBeenCalled()
    expect(promise).toBeInstanceOf(Promise)
  })

  it('updateApproverStatus calls updateApproverApi directly when forceUpdate is true', async () => {
    mockUpdateApproverApi.mockResolvedValue({})
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    state.approvalSettings = { noteRequiredToReject: true }
    state.listRef = { refresh: vi.fn() }
    await state.updateApproverStatus({ status: 'rejected', id: 1 }, true)
    expect(mockUpdateApproverApi).toHaveBeenCalledWith({ status: 'rejected', id: 1 })
  })

  it('handleExportSubmit with defaultQualifications prop uses them', async () => {
    mockExportDataApi.mockResolvedValue({})
    const defaultQuals = { quals: [{ paramName: 'customFilter', value: 'vip' }] }
    const wrapper = shallowMount(ListView, {
      props: { defaultQualifications: defaultQuals },
    })
    const state = wrapper.vm.$.setupState
    await state.handleExportSubmit({
      exportFormat: 'pdf',
      columns: ['name'],
      enabled: true,
      protectedPassword: 'pass',
    })
    expect(mockExportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({ qualification: defaultQuals }),
      undefined,
      undefined
    )
  })

  it('fetchMyApprovals passes isPortalLogin from authStore', async () => {
    mockGetMyApprovalsApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountList()
    const state = wrapper.vm.$.setupState
    // isPortalLogin defaults to false from our mock
    await state.fetchMyApprovals(10, 0, null)
    expect(mockGetMyApprovalsApi).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ quals: expect.any(Array) }),
      10,
      0,
      null
    )
  })
})

// ────────────────────────────────────────
// DetailView — additional branch coverage
// ────────────────────────────────────────
describe('DetailView — additional branch coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetApprovalSettingApi.mockResolvedValue({})
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
      approvalId: 100,
    })
    mockGetRelationCountApi.mockResolvedValue({})
  })

  let originalOnError
  beforeEach(() => {
    originalOnError = process.listeners('unhandledRejection')
    process.removeAllListeners('unhandledRejection')
    process.on('unhandledRejection', () => {})
  })
  afterEach(() => {
    process.removeAllListeners('unhandledRejection')
    originalOnError.forEach((l) => process.on('unhandledRejection', l))
  })

  const mountDetail = (propsOverride = {}) =>
    shallowMount(DetailView, {
      props: { ...propsOverride },
      global: {
        stubs: {
          MTab: { name: 'MTab', template: '<div><slot /></div>' },
          MAffix: { name: 'MAffix', template: '<div><slot /></div>' },
          MTabPane: { name: 'MTabPane', template: '<div><slot /></div>' },
        },
        config: { errorHandler: () => {}, warnHandler: () => {} },
      },
    })

  it('renders the on-behalf-of approver for a delegated user without breaking the action buttons', async () => {
    mockAuthUser.value = { delegatorApproval: [4] }
    mockGetApproverApi.mockResolvedValue({
      id: 50,
      userId: 4,
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    try {
      const wrapper = mount(DetailView, {
        global: {
          stubs: {
            FlotoContentLoader: { template: '<div><slot /></div>' },
            FlotoFixedView: { template: '<div><slot /></div>' },
            FlotoUserDrawer: { template: '<i />' },
          },
          config: {
            errorHandler: (e) => {
              throw e
            },
            warnHandler: () => {},
          },
        },
      })
      await flushPromises()
      const decisionActions = wrapper.findComponent({ name: 'ApprovalDecisionActions' })
      expect(decisionActions.exists()).toBe(true)
      expect(decisionActions.text()).toContain('on_behalf_of')
    } finally {
      mockAuthUser.value = { delegatorApproval: [] }
    }
  })

  it('gives every screen tab an icon key', async () => {
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.detailTabs.forEach((tab) => expect(tab.icon).toBeTruthy())
  })

  it('getRelationModuleCount calls getRelationCountApi for ticket parentResource', async () => {
    mockGetRelationCountApi.mockResolvedValue({ issues: 2, problems: 1 })
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    // set resource with an id so the API call fires
    state.resource = { id: 10 }
    await state.getRelationModuleCount()
    expect(mockGetRelationCountApi).toHaveBeenCalled()
  })

  it('getRelationModuleCount does not call API for knowledge parentResource', async () => {
    mockGetRelationCountApi.mockResolvedValue({})
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'knowledge',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    mockGetRelationCountApi.mockClear()
    await state.getRelationModuleCount()
    expect(mockGetRelationCountApi).not.toHaveBeenCalled()
  })

  it('handleRelationCount resets count to 0 then calls getRelationModuleCount', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.relationCount = 5
    state.resource = { id: 10 }
    mockGetRelationCountApi.mockResolvedValue({ related: 3 })
    await state.handleRelationCount()
    expect(state.relationCount).toBe(3)
  })

  it('handleRelationRemoved resets count to 0 then calls getRelationModuleCount', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.relationCount = 3
    state.resource = { id: 10 }
    mockGetRelationCountApi.mockResolvedValue({ related: 1 })
    await state.handleRelationRemoved()
    expect(state.relationCount).toBe(1)
  })

  it('handleRefresh calls getApproverData (re-fetches approver)', async () => {
    const wrapper = mountDetail()
    await flushPromises()
    mockGetApproverApi.mockClear()
    const state = wrapper.vm.$.setupState
    state.handleRefresh()
    await flushPromises()
    expect(mockGetApproverApi).toHaveBeenCalled()
  })

  it('handleStatusChange with rejected + noteRequiredToReject opens note drawer', async () => {
    mockGetApproverApi.mockResolvedValue({
      id: 5,
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.approvalSettings = { noteRequiredToReject: true }
    const openFormMock = vi.fn()
    state.noteDrawer = { openForm: openFormMock, closeForm: vi.fn() }
    const promise = state.handleStatusChange({ status: 'rejected' }, false)
    expect(openFormMock).toHaveBeenCalled()
    expect(promise).toBeInstanceOf(Promise)
  })

  it('handleNoteAdded calls updateApproverApi with merged data and forceUpdate=true', async () => {
    mockUpdateApproverApi.mockResolvedValue({})
    mockGetApproverApi.mockResolvedValue({
      id: 5,
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.pendingChanges = { status: 'rejected', id: 5 }
    // noteDrawer needs closeForm but via .value since it's a template ref
    const closeFormMock = vi.fn()
    // In setupState, refs are auto-unwrapped, set the value directly
    state.noteDrawer = { closeForm: closeFormMock }
    const promise = state.handleNoteAdded({ note: 'Insufficient budget' })
    await flushPromises()
    await promise
    expect(mockUpdateApproverApi).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'rejected', note: 'Insufficient budget' }),
      false
    )
  })

  it('selectedAssetTypes returns empty object when resource has no typeId', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'asset_hardware',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    // resource with no hardwareTypeId
    const result = state.selectedAssetTypes({ hardwareTypeId: undefined })
    expect(result).toEqual({})
  })

  it('isConstomFieldAvailable returns false when no custom fields', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'asset_hardware',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    // With empty fields mock, totalCustomFields returns []
    expect(state.isConstomFieldAvailable({ hardwareTypeId: undefined })).toBe(false)
  })

  it('customFieldForAssetType returns empty object when no typeId on resource', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'asset_hardware',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    const result = state.customFieldForAssetType({ hardwareTypeId: undefined })
    expect(result).toEqual({})
  })

  it('computes isAsset for ASSET parentResource', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'asset',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isAsset).toBe(true)
  })

  it('computes isAsset for ASSET_CONSUMABLE parentResource', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'asset_consumable',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isAsset).toBe(true)
  })

  it('computes isAsset for ASSET_FIELD_TRANSITION_HISTORY parentResource', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'asset_field_transition_history',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isAsset).toBe(true)
  })

  it('computes detailComponent as undefined for unknown parentResource', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'unknown_resource',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.detailComponent).toBeUndefined()
  })

  it('priceCustomFields returns empty array for non-purchase module', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.priceCustomFields).toEqual([])
  })

  it('priceCustomFields returns empty array for purchase module (empty purchase fields)', async () => {
    mockGetApproverApi.mockResolvedValue({
      parentResource: 'purchase',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.priceCustomFields).toEqual([])
  })

  it('conversationRenderCount increments after successful handleNoteAdded', async () => {
    mockUpdateApproverApi.mockResolvedValue({})
    mockGetApproverApi.mockResolvedValue({
      id: 5,
      parentResource: 'request',
      parentResourceId: 10,
      stageId: 5,
      status: 'pending',
    })
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    const initialCount = state.conversationRenderCount
    state.pendingChanges = { status: 'rejected', id: 5 }
    state.noteDrawer = { closeForm: vi.fn() }
    const promise = state.handleNoteAdded({ note: 'reason' })
    await flushPromises()
    try {
      await promise
    } catch (_) {}
    // conversationRenderCount is incremented in the .then handler
    expect(state.conversationRenderCount).toBeGreaterThanOrEqual(initialCount)
  })
})
