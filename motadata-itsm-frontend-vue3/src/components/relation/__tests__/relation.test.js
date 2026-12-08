import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CONTRACT: 'contract',
    REQUEST: 'request',
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: ['asset.hardware_software_asset', 'asset.non_it_asset'] },
  }),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    props: ['selectable', 'searchable', 'moduleName', 'fetchFn', 'excludeItemsById'],
    emits: ['selection-change'],
    template: '<div class="asset-selection-list" />',
  },
}))

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: ['asset.hardware_software_asset', 'asset.non_it_asset'] },
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    KNOWLEDGE: 'knowledge',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    PROJECT: 'project',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

vi.mock('@/data/ticket', () => ({
  transformTicketForServer: vi.fn((d) => d),
  transformTicketForList: vi.fn((d) => d),
}))
vi.mock('@/data/asset', () => ({
  transformAssetForServer: vi.fn((d) => d),
  transformAssetForList: vi.fn((d) => d),
}))
vi.mock('@/data/purchase', () => ({
  transformPurchaseForServer: vi.fn((d) => d),
  transformPurchaseForList: vi.fn((d) => d),
}))
vi.mock('@data/purchase', () => ({
  transformPurchaseForServer: vi.fn((d) => d),
  transformPurchaseForList: vi.fn((d) => d),
}))
vi.mock('@/data/knowledge', () => ({
  transformKnowledgeForServer: vi.fn((d) => d),
  transformKnowledge: vi.fn((d) => d),
}))
vi.mock('@/data/contract', () => ({
  transformContract: vi.fn((d) => d),
}))
vi.mock('@data/project', () => ({
  transformProjectForList: vi.fn((d) => d),
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => k,
  getRootTranslator: () => (k) => k,
}))

vi.mock('../relation-api', () => ({
  bulkAddRelationApi: vi.fn().mockResolvedValue({}),
  getRelationsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteRelationApi: vi.fn().mockResolvedValue({}),
  unmergedRelationApi: vi.fn().mockResolvedValue({}),
  createAndRelateApi: vi.fn().mockResolvedValue({}),
  getEligableRelationApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  getRelationCountApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../relation-content.vue', () => ({
  default: {
    name: 'RelationContent',
    template: '<div class="relation-content" />',
    props: [
      'disabled',
      'sourceModuleName',
      'relationType',
      'destinationModuleName',
      'sourceId',
      'title',
      'isApproval',
    ],
  },
}))

vi.mock('@/components/custom-tabs/custom-tabs.vue', () => ({
  default: {
    name: 'CustomTabs',
    props: ['modelValue', 'tabs', 'showCount'],
    emits: ['update:modelValue'],
    template: '<div class="custom-tabs"><slot /><slot name="buttons" /></div>',
  },
}))

vi.mock('@/utils/get-icon', () => ({
  getIcon: vi.fn(() => 'icon-stub'),
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    availableModules: {
      value: [
        'request',
        'problem',
        'change',
        'release',
        'asset',
        'knowledge',
        'contract',
        'purchase',
        'project',
        'cmdb',
      ],
    },
  }),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeRestFromModule: { asset_hardware: 'HW', asset_software: 'SW' },
  getAssetTypeSystemName: {
    asset_hardware: 'HW',
    asset_software: 'SW',
    asset_non_it: 'NIT',
    asset_consumable: 'CON',
  },
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>', props: ['moduleName'] },
}))

vi.mock('@/components/item-selection-list/ticket-list.vue', () => ({
  default: { name: 'TicketSelectionList', template: '<div />' },
}))
vi.mock('@/components/item-selection-list/knowledge-list.vue', () => ({
  default: { name: 'KnowledgeSelectionList', template: '<div />' },
}))
vi.mock('@/components/item-selection-list/contract-list.vue', () => ({
  default: { name: 'ContractSelectionList', template: '<div />' },
}))
vi.mock('@/components/item-selection-list/purchase-list.vue', () => ({
  default: { name: 'PurchaseSelectionList', template: '<div />' },
}))
vi.mock('@/components/item-selection-list/project-list.vue', () => ({
  default: { name: 'ProjectSelectionList', template: '<div />' },
}))
vi.mock('@/modules/ticket/components/ticket-form.vue', () => ({
  default: { name: 'TicketForm', template: '<div />' },
}))
vi.mock('@/modules/service-catalog/views/service-catalog-form.vue', () => ({
  default: { name: 'ServiceCatalogForm', template: '<div />' },
}))
vi.mock('@/modules/asset/components/asset-form.vue', () => ({
  default: { name: 'AssetForm', template: '<div />' },
}))
vi.mock('@/modules/purchase/components/purchase-form.vue', () => ({
  default: { name: 'PurchaseForm', template: '<div />' },
}))
vi.mock('@/modules/knowledge/components/knowledge-form.vue', () => ({
  default: { name: 'KnowledgeForm', template: '<div />' },
}))
vi.mock('lodash/omit', () => ({
  default: (obj, keys) => {
    const r = { ...obj }
    keys.forEach((k) => delete r[k])
    return r
  },
}))
vi.mock('lodash/invert', () => ({
  default: (obj) => {
    const r = {}
    Object.entries(obj).forEach(([k, v]) => {
      r[v] = k
    })
    return r
  },
}))

// ----- relation-api.js -----
import {
  bulkAddRelationApi,
  getRelationsApi,
  deleteRelationApi,
  getRelationCountApi,
  createAndRelateApi,
} from '../relation-api'

describe('relation-api (mocked)', () => {
  it('bulkAddRelationApi is callable', async () => {
    const result = await bulkAddRelationApi('request', 1, 'problem', [2, 3])
    expect(result).toEqual({})
  })

  it('getRelationsApi is callable', async () => {
    const result = await getRelationsApi('request', 1, 'problem')
    expect(result).toEqual({ items: [], total: 0 })
  })

  it('deleteRelationApi is callable', async () => {
    const result = await deleteRelationApi(1, 'request')
    expect(result).toEqual({})
  })

  it('getRelationCountApi is callable', async () => {
    const result = await getRelationCountApi('request', 1)
    expect(result).toEqual({})
  })
})

// ----- AssetSelectionContainer -----
import AssetSelectionContainer from '../asset-selection-container.vue'

describe('AssetSelectionContainer', () => {
  const mountComp = (props = {}) =>
    mount(AssetSelectionContainer, {
      props: {
        sourceModuleName: 'request',
        ...props,
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults assetModuleName to ASSET_HARDWARE', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.assetModuleName).toBe('asset_hardware')
  })

  it('assetModuleOptions includes hardware and software when allowed', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.assetModuleOptions.map((o) => o.key)
    expect(keys).toContain('asset_hardware')
    expect(keys).toContain('asset_software')
  })

  it('emits asset-sub-module-change on mount', () => {
    const wrapper = mountComp()
    expect(wrapper.emitted('asset-sub-module-change')).toBeTruthy()
  })

  it('fetchAssetFn uses custom fetchFn when provided', async () => {
    const customFetch = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFetch })
    const state = wrapper.vm.$.setupState
    await state.fetchAssetFn('asset_hardware', {}, 10, 0)
    expect(customFetch).toHaveBeenCalled()
  })

  it('handleSelectionChange emits selection-change', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleSelectionChange([{ id: 1 }])
    const emitted = wrapper.emitted('selection-change')
    expect(emitted).toBeTruthy()
    // First emission is from onBeforeMount (empty selection change from watcher),
    // then from handleSelectionChange
  })
})

// ----- RelationContainer -----
import RelationContainer from '../relation-container.vue'

describe('RelationContainer', () => {
  const mountComp = (props = {}) =>
    mount(RelationContainer, {
      props: {
        moduleName: 'request',
        resourceId: 1,
        ...props,
      },
      global: {
        stubs: {
          FlotoDrawerForm: {
            template:
              '<div><slot name="header" /><slot /><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
            props: ['open', 'width'],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes with showDrawer false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showDrawer).toBe(false)
  })

  it('hideDrawer resets state', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.showDrawer = true
    state.selectedRelationType = 'request'
    state.selectedItems = [{ id: 1 }]
    state.hideDrawer()
    expect(state.showDrawer).toBe(false)
    expect(state.selectedRelationType).toBeNull()
    expect(state.selectedItems).toHaveLength(0)
  })

  it('setSelectedItems stores items', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.setSelectedItems([{ id: 1 }, { id: 2 }])
    expect(state.selectedItems).toHaveLength(2)
  })

  it('handleAssetSubModuleChange sets selectedAssetSubModuleName', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleAssetSubModuleChange('asset_hardware')
    expect(state.selectedAssetSubModuleName).toBe('asset_hardware')
  })

  it('addNewRelation sets selectedRelationType and opens drawer', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.addNewRelation({ value: 'problem', key: 'problem' })
    expect(state.selectedRelationType).toBe('problem')
    await wrapper.vm.$nextTick()
    expect(state.showDrawer).toBe(true)
  })

  it('handleResetForm clears creatingResource', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.creatingResource = { name: 'test' }
    state.handleResetForm()
    expect(state.creatingResource).toEqual({})
  })

  describe('handleDrawerSubmit', () => {
    beforeEach(() => {
      createAndRelateApi.mockClear()
    })

    it('calls innerFormRef.submit when selectedRelationType is ASSET (uses AssetForm)', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      const submitMock = vi.fn()
      state.selectedRelationType = 'asset'
      state.innerFormRef = { submit: submitMock }
      state.handleDrawerSubmit()
      expect(submitMock).toHaveBeenCalledTimes(1)
      expect(createAndRelateApi).not.toHaveBeenCalled()
    })

    it('calls innerFormRef.submit when selectedRelationType is CMDB (also uses AssetForm)', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      const submitMock = vi.fn()
      state.selectedRelationType = 'cmdb'
      state.innerFormRef = { submit: submitMock }
      state.handleDrawerSubmit()
      expect(submitMock).toHaveBeenCalledTimes(1)
      expect(createAndRelateApi).not.toHaveBeenCalled()
    })

    it('calls innerFormRef.submit when selectedRelationType is PURCHASE', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      const submitMock = vi.fn()
      state.selectedRelationType = 'purchase'
      state.innerFormRef = { submit: submitMock }
      state.handleDrawerSubmit()
      expect(submitMock).toHaveBeenCalledTimes(1)
      expect(createAndRelateApi).not.toHaveBeenCalled()
    })

    it('falls through to handleCreateAndRelate for SERVICE_CATALOG even if innerFormRef.submit exists', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      const submitMock = vi.fn()
      state.selectedRelationType = 'service_catalog'
      state.creatingResource = { serviceId: 1 }
      state.innerFormRef = { submit: submitMock }
      state.handleDrawerSubmit()
      expect(submitMock).not.toHaveBeenCalled()
      expect(createAndRelateApi).toHaveBeenCalledTimes(1)
    })

    it('falls through to handleCreateAndRelate for TicketForm-based types (REQUEST)', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      const submitMock = vi.fn()
      state.selectedRelationType = 'request'
      state.innerFormRef = { submit: submitMock }
      state.handleDrawerSubmit()
      expect(submitMock).not.toHaveBeenCalled()
      expect(createAndRelateApi).toHaveBeenCalledTimes(1)
    })

    it('falls through to handleCreateAndRelate for KNOWLEDGE (uses KnowledgeForm)', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      const submitMock = vi.fn()
      state.selectedRelationType = 'knowledge'
      state.innerFormRef = { submit: submitMock }
      state.handleDrawerSubmit()
      expect(submitMock).not.toHaveBeenCalled()
      expect(createAndRelateApi).toHaveBeenCalledTimes(1)
    })

    it('falls through to handleCreateAndRelate when innerFormRef is null even for AssetForm', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.selectedRelationType = 'asset'
      state.innerFormRef = null
      state.handleDrawerSubmit()
      expect(createAndRelateApi).toHaveBeenCalledTimes(1)
    })

    it('falls through to handleCreateAndRelate when innerFormRef.submit is missing', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.selectedRelationType = 'asset'
      state.innerFormRef = {}
      state.handleDrawerSubmit()
      expect(createAndRelateApi).toHaveBeenCalledTimes(1)
    })

    it('does not call createAndRelateApi when innerFormRef.submit path is taken', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.selectedRelationType = 'purchase'
      state.innerFormRef = { submit: vi.fn() }
      state.handleDrawerSubmit()
      expect(createAndRelateApi).not.toHaveBeenCalled()
    })
  })
})
