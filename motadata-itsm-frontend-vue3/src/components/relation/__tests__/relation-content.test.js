import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const {
  mockGetRelationsApi,
  mockDeleteRelationApi,
  mockUnmergedRelationApi,
  mockInitModule,
  mockInitTicketModule,
  mockPref,
  makeListStub,
} = vi.hoisted(() => {
  const makeListStub = (name) => ({
    name,
    props: [
      'moduleName',
      'fetchFn',
      'scrollable',
      'hasActions',
      'showNoData',
      'hiddenColumns',
      'internalLink',
      'linkable',
      'skipInit',
    ],
    template: `<div class="${name.toLowerCase()}" />`,
    expose: ['refresh'],
    setup() {
      return { refresh: vi.fn() }
    },
  })
  return {
    mockGetRelationsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    mockDeleteRelationApi: vi.fn().mockResolvedValue({}),
    mockUnmergedRelationApi: vi.fn().mockResolvedValue({}),
    mockInitModule: vi.fn().mockResolvedValue(undefined),
    mockInitTicketModule: vi.fn().mockResolvedValue(undefined),
    mockPref: { myAllowedModules: { value: [] } },
    makeListStub,
  }
})

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => mockPref,
}))

vi.mock('../relationship-quick-view-drawer.vue', () => ({
  default: {
    name: 'RelationshipQuickViewDrawer',
    props: ['item', 'moduleName'],
    template: '<div class="rel-quick-view" />',
  },
}))

vi.mock('../relation-api', () => ({
  getRelationsApi: (...args) => mockGetRelationsApi(...args),
  deleteRelationApi: (...args) => mockDeleteRelationApi(...args),
  unmergedRelationApi: (...args) => mockUnmergedRelationApi(...args),
}))

vi.mock('@/data/ticket', () => ({ transformTicketForList: vi.fn((e) => e) }))
vi.mock('@/data/knowledge', () => ({ transformKnowledge: vi.fn((e) => e) }))
vi.mock('@/data/asset', () => ({ transformAssetForList: vi.fn((e) => e) }))
vi.mock('@/data/contract', () => ({ transformContract: vi.fn((e) => e) }))
vi.mock('@/data/purchase', () => ({ transformPurchaseForList: vi.fn((e) => e) }))
vi.mock('@/data/project', () => ({ transformProjectForList: vi.fn((e) => e) }))

vi.mock('@/modules/ticket/composables/useInitTicketModule', () => ({
  useInitTicketModule: () => mockInitTicketModule,
}))

vi.mock('@/composables/useItemSelectionList', () => ({
  useItemSelectionList: () => ({ initModule: mockInitModule }),
}))

vi.mock('@/components/item-selection-list/ticket-list.vue', () => ({
  default: makeListStub('TicketSelectionList'),
}))
vi.mock('@/components/item-selection-list/knowledge-list.vue', () => ({
  default: makeListStub('KnowledgeSelectionList'),
}))
vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: makeListStub('AssetSelectionList'),
}))
vi.mock('@/components/item-selection-list/contract-list.vue', () => ({
  default: makeListStub('ContractSelectionList'),
}))
vi.mock('@/components/item-selection-list/purchase-list.vue', () => ({
  default: makeListStub('PurchaseSelectionList'),
}))
vi.mock('@/components/item-selection-list/project-list.vue', () => ({
  default: makeListStub('ProjectSelectionList'),
}))

import RelationContent from '../relation-content.vue'

const mountComp = (props = {}) =>
  mount(RelationContent, {
    props: {
      sourceModuleName: 'request',
      destinationModuleName: 'request',
      sourceId: 1,
      title: 'Related Requests',
      ...props,
    },
  })

describe('RelationContent', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the title', () => {
    const wrapper = mountComp({ title: 'My Relations' })
    expect(wrapper.text()).toContain('My Relations')
  })

  it('listComponent returns TicketSelectionList for request', () => {
    const wrapper = mountComp({ destinationModuleName: 'request' })
    const state = wrapper.vm.$.setupState
    expect(state.listComponent.name).toBe('TicketSelectionList')
  })

  it('listComponent returns TicketSelectionList for problem', () => {
    const wrapper = mountComp({ destinationModuleName: 'problem' })
    const state = wrapper.vm.$.setupState
    expect(state.listComponent.name).toBe('TicketSelectionList')
  })

  it('listComponent returns KnowledgeSelectionList for knowledge', () => {
    const wrapper = mountComp({ destinationModuleName: 'knowledge' })
    const state = wrapper.vm.$.setupState
    expect(state.listComponent.name).toBe('KnowledgeSelectionList')
  })

  it('listComponent returns AssetSelectionList for asset', () => {
    const wrapper = mountComp({ destinationModuleName: 'asset' })
    const state = wrapper.vm.$.setupState
    expect(state.listComponent.name).toBe('AssetSelectionList')
  })

  it('listComponent returns AssetSelectionList for cmdb', () => {
    const wrapper = mountComp({ destinationModuleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    expect(state.listComponent.name).toBe('AssetSelectionList')
  })

  it('listComponent returns ContractSelectionList for contract', () => {
    const wrapper = mountComp({ destinationModuleName: 'contract' })
    const state = wrapper.vm.$.setupState
    expect(state.listComponent.name).toBe('ContractSelectionList')
  })

  it('listComponent returns ProjectSelectionList for project', () => {
    const wrapper = mountComp({ destinationModuleName: 'project' })
    const state = wrapper.vm.$.setupState
    expect(state.listComponent.name).toBe('ProjectSelectionList')
  })

  it('hiddenColumns returns due_by and requesterId for request when not child', () => {
    const wrapper = mountComp({ destinationModuleName: 'request', relationType: 'peer' })
    const state = wrapper.vm.$.setupState
    expect(state.hiddenColumns).toContain('due_by')
    expect(state.hiddenColumns).toContain('requesterId')
  })

  it('hiddenColumns returns only due_by for child relationType', () => {
    const wrapper = mountComp({ destinationModuleName: 'request', relationType: 'child' })
    const state = wrapper.vm.$.setupState
    expect(state.hiddenColumns).toEqual(['due_by'])
    expect(state.hiddenColumns).not.toContain('requesterId')
  })

  it('hiddenColumns returns ipAddress and hostName for asset', () => {
    const wrapper = mountComp({ destinationModuleName: 'asset' })
    const state = wrapper.vm.$.setupState
    expect(state.hiddenColumns).toContain('ipAddress')
    expect(state.hiddenColumns).toContain('hostName')
  })

  it('hiddenColumns returns undefined for unknown module', () => {
    const wrapper = mountComp({ destinationModuleName: 'purchase' })
    const state = wrapper.vm.$.setupState
    expect(state.hiddenColumns).toBeUndefined()
  })

  it('fetchRelations calls getRelationsApi with correct args', async () => {
    const wrapper = mountComp({
      sourceModuleName: 'request',
      destinationModuleName: 'problem',
      sourceId: 5,
      relationType: 'peer',
    })
    const state = wrapper.vm.$.setupState
    await state.fetchRelations(null, null, 10, 0)
    expect(mockGetRelationsApi).toHaveBeenCalledWith('request', 5, 'problem', 'peer', 10, 0, {})
  })

  it('fetchRelations passes isApproval params', async () => {
    const wrapper = mountComp({
      sourceModuleName: 'request',
      destinationModuleName: 'request',
      sourceId: 1,
      isApproval: true,
    })
    const state = wrapper.vm.$.setupState
    await state.fetchRelations(null, null, 10, 0)
    expect(mockGetRelationsApi).toHaveBeenCalledWith('request', 1, 'request', undefined, 10, 0, {
      isApproval: true,
    })
  })

  it('fetchRelations emits related-items-received', async () => {
    mockGetRelationsApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchRelations(null, null, 10, 0)
    expect(wrapper.emitted('related-items-received')).toBeTruthy()
  })

  describe('onMounted module initialization (bug fix: status shows "--" after page refresh)', () => {
    beforeEach(() => {
      mockInitModule.mockClear()
      mockInitTicketModule.mockClear()
    })

    it.each(['request', 'problem', 'change', 'release'])(
      'calls initModule(%s) when destination is a ticket module (non-contract source)',
      async (destinationModuleName) => {
        mountComp({ sourceModuleName: 'request', destinationModuleName })
        // wait for onMounted to flush
        await new Promise((r) => setTimeout(r, 0))
        expect(mockInitModule).toHaveBeenCalledWith(destinationModuleName)
        expect(mockInitTicketModule).not.toHaveBeenCalled()
      }
    )

    it('calls initTicketModule (not initModule) for CONTRACT → REQUEST destination', async () => {
      mountComp({ sourceModuleName: 'contract', destinationModuleName: 'request' })
      await new Promise((r) => setTimeout(r, 0))
      expect(mockInitTicketModule).toHaveBeenCalledWith('request', false)
      expect(mockInitModule).not.toHaveBeenCalled()
    })

    it.each(['knowledge', 'asset', 'cmdb', 'contract', 'purchase', 'project'])(
      'does NOT call initModule for non-ticket destination module: %s',
      async (destinationModuleName) => {
        mountComp({ sourceModuleName: 'request', destinationModuleName })
        await new Promise((r) => setTimeout(r, 0))
        expect(mockInitModule).not.toHaveBeenCalled()
        expect(mockInitTicketModule).not.toHaveBeenCalled()
      }
    )
  })

  describe('relationship quick-view (REL_001)', () => {
    beforeEach(() => {
      mockPref.myAllowedModules.value = []
    })

    it('shows quick-view for asset tab when user has View Asset permission', () => {
      mockPref.myAllowedModules.value = ['asset']
      const wrapper = mountComp({ destinationModuleName: 'asset' })
      expect(wrapper.vm.$.setupState.showRelationshipQuickView).toBe(true)
    })

    it('shows quick-view for cmdb tab when user has View CI permission', () => {
      mockPref.myAllowedModules.value = ['cmdb']
      const wrapper = mountComp({ destinationModuleName: 'cmdb' })
      expect(wrapper.vm.$.setupState.showRelationshipQuickView).toBe(true)
    })

    it('hides quick-view for asset tab without View Asset permission', () => {
      mockPref.myAllowedModules.value = []
      const wrapper = mountComp({ destinationModuleName: 'asset' })
      expect(wrapper.vm.$.setupState.showRelationshipQuickView).toBe(false)
    })

    it.each([
      'request',
      'problem',
      'change',
      'release',
      'contract',
      'purchase',
      'project',
      'knowledge',
    ])('never shows quick-view for non Asset/CI tab: %s', (destinationModuleName) => {
      mockPref.myAllowedModules.value = ['asset', 'cmdb']
      const wrapper = mountComp({ destinationModuleName })
      expect(wrapper.vm.$.setupState.showRelationshipQuickView).toBe(false)
    })

    it('openRelationshipQuickView sets the clicked item', () => {
      mockPref.myAllowedModules.value = ['asset']
      const wrapper = mountComp({ destinationModuleName: 'asset' })
      const item = { id: '12:asset_hardware', model: 'asset_hardware' }
      wrapper.vm.$.setupState.openRelationshipQuickView(item)
      expect(wrapper.vm.$.setupState.quickViewItem).toEqual(item)
    })
  })
})
