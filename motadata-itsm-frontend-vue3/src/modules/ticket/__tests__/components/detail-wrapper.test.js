import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), resolve: vi.fn(() => ({ href: '/' })) }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
  createI18n: vi.fn(() => ({ global: { t: (k) => k, tc: (k) => k } })),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    SERVICE_CATALOG: 'servicecatalog',
    AI_SIMILARITY: 'ai_similarity',
    AI_SENTIMENT_ANALYSIS: 'ai_sentiment_analysis',
    FEEDBACK: 'feedback',
  }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    SERVICE_CATALOG: 'servicecatalog',
    AI_SIMILARITY: 'ai_similarity',
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1, name: 'Admin' } },
    isPortalLogin: { value: false },
  }),
}))
vi.mock('@/state/form', () => ({
  useFormComputed: () => ({
    requestForm: { value: { fields: [] } },
    requestHiddenFields: { value: [] },
  }),
  useFormMethods: () => ({ fetchForm: vi.fn().mockResolvedValue({}) }),
}))
vi.mock('@/state/status', () => ({
  useStatusComputed: () => ({
    requestFindStatus: { value: vi.fn(() => ({ id: 1, name: 'open', stage: 'open' })) },
    requestFindStatusFromId: { value: vi.fn(() => ({ id: 1, name: 'open', stage: 'open' })) },
    requestStatus: { value: [] },
    changeStatus: { value: [] },
    releaseStatus: { value: [] },
    problemStatus: { value: [] },
    changeFindStatusFromId: { value: vi.fn(() => ({ id: 1, stage: 'planning' })) },
    releaseFindStatusFromId: { value: vi.fn(() => ({ id: 1, stage: 'build' })) },
  }),
  useStatusMethods: () => ({
    findStatus: vi.fn(() => ({ id: 1, name: 'open' })),
    findStatusFromId: vi.fn(() => ({ id: 1, name: 'open', stage: 'open' })),
  }),
}))
vi.mock('@/state/custom-rules', () => ({
  useCustomRulesComputed: () => ({
    getFields: vi.fn(() => []),
    getQualifiedFields: vi.fn(() => ({})),
    getDialogFields: vi.fn(() => []),
    getQualifiedDialogFields: vi.fn(() => ({})),
    fields: { value: {} },
    qualifiedFields: { value: {} },
    worklogAccess: { value: {} },
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request'] } }),
}))
vi.mock('@/state/ai-text-intelligence/helpers', () => ({
  useAiTextIntelligenceComputed: () => ({ isEnabled: { value: false } }),
  useAiTextIntelligenceMethods: () => ({ fetchAllAiConfigs: vi.fn().mockResolvedValue({}) }),
}))
// CRITICAL: canViewTask must be a function, not a ref — it's called as canViewTask(moduleName) in source
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canViewTask: vi.fn(() => false) }),
}))
vi.mock('@/utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() } }))
vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
  },
}))
vi.mock('../../ticket-api', () => ({
  getApi: vi.fn().mockResolvedValue({ id: 1, name: 'REQ-1', subject: 'Test', statusId: 1 }),
  updateApi: vi.fn().mockResolvedValue({}),
  archiveApi: vi.fn().mockResolvedValue({}),
  getWatcherApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/modules/my-approval/my-approval-api', () => ({
  getRequestChangeApprovalDetailApi: vi.fn().mockResolvedValue({}),
  getApprovalResourceDetailApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/modules/form/form-api', () => ({
  getFormApi: vi.fn().mockResolvedValue({ fields: [] }),
}))
vi.mock('@/modules/custom-rules/custom-rules-api', () => ({
  getServiceCatalogCustomRulesInfoApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/components/conversation/api', () => ({
  getDefaultOutgoingEmailApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/modules/approval/approval-api', () => ({
  getApprovalSettingApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/modules/sla/sla-api', () => ({ getSLASettingApi: vi.fn().mockResolvedValue({}) }))
vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/utils/get-icon', () => ({ getIcon: vi.fn(() => 'icon') }))
vi.mock('@data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 1, edit: 2 },
  userTypeMap: { all: 1, technician: 2, requester: 3, logged_in_user: 4 },
  eventTypeMap: { load: 1, change: 2 },
  formRulesSupportedModules: [],
}))
vi.mock('../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: vi.fn(() => false),
}))
vi.mock('@/components/ai-chatbot', () => ({
  usePageContext: () => ({ setPageContext: vi.fn() }),
}))
vi.mock('@/utils/status', () => ({
  stageConstants: { PLANNING: 'planning', CLOSE: 'close' },
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => `${d}`) }))
vi.mock('lodash/cloneDeep', () => ({ default: vi.fn((v) => JSON.parse(JSON.stringify(v || {}))) }))
vi.mock('lodash/intersection', () => ({ default: vi.fn(() => []) }))

import DetailWrapper from '../../components/detail.vue'
import { getRelationCountApi } from '@/components/relation/relation-api'

describe('detail.vue (wrapper)', () => {
  it('can be imported as a Vue component', () => {
    expect(DetailWrapper).toBeDefined()
    expect(DetailWrapper.__name || DetailWrapper.name).toBeTruthy()
  })

  it('defines expected props', () => {
    const props = DetailWrapper.props || DetailWrapper.__props || []
    // Check that moduleName and resourceId are defined
    const propNames = Array.isArray(props) ? props : Object.keys(props)
    expect(propNames).toContain('moduleName')
    expect(propNames).toContain('resourceId')
  })

  it('defines expected emits', () => {
    const emits = DetailWrapper.emits || DetailWrapper.__emits || []
    expect(emits).toContain('delete')
  })

  it('has inheritAttrs set to false', () => {
    expect(DetailWrapper.inheritAttrs).toBe(false)
  })
})

describe('detail.vue relation removal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // The Relations tab only exists while the count is > 0.
  const mountOnRelationTab = async () => {
    const wrapper = shallowMount(DetailWrapper, {
      props: { moduleName: 'request', resourceId: 1 },
      global: {
        provide: {
          formRulesContext: {
            showEditFormModal: false,
            hasTicketFormRules: false,
            hasServiceCatalogFormRules: false,
            isFormRuleQualified: vi.fn(() => false),
            applyFormRules: vi.fn(),
            setInitState: vi.fn(),
            setServiceCatalogFormFieldsForDetails: vi.fn(),
            fetchServiceCatalogFormRules: vi.fn().mockResolvedValue({}),
            handleShowEditFormModal: vi.fn(),
            handleHideEditFormModal: vi.fn(),
          },
        },
      },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    getRelationCountApi.mockResolvedValueOnce({ asset: 1 })
    await state.getRelationModuleCount()
    state.activeTabKey = 'relation'
    return state
  }

  it('falls back to the first tab when the last relation is removed', async () => {
    const state = await mountOnRelationTab()
    getRelationCountApi.mockResolvedValueOnce({ asset: 0 })
    await state.handleRelationRemoved()
    expect(state.allowedTabs.some((t) => t.id === 'relation')).toBe(false)
    expect(state.activeTabKey).toBe(state.allowedTabs[0].id)
  })

  it('stays on the Relations tab while relations remain', async () => {
    const state = await mountOnRelationTab()
    getRelationCountApi.mockResolvedValueOnce({ asset: 1, cmdb: 2 })
    await state.handleRelationRemoved()
    expect(state.activeTabKey).toBe('relation')
  })
})
