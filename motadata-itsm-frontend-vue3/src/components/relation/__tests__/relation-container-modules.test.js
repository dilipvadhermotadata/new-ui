import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// relation.test.js only ever mounts with moduleName 'request', so the
// per-module tab composition and the create/relate branches for the other
// modules are never reached.

const licensedModules = vi.hoisted(() => ({ current: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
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
vi.mock('@/state/license', async () => {
  const { ref } = await import('vue')
  licensedModules.current = ref([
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
  ])
  return { useLicenseComputed: () => ({ availableModules: licensedModules.current }) }
})

const ALL_ASSET_PERMISSIONS = [
  'asset.hardware_software_asset',
  'asset.non_it_asset',
  'asset.consumable_asset',
]
const allowedModules = vi.hoisted(() => ({ current: null }))
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  allowedModules.current = ref([])
  return { usePreferenceComputed: () => ({ myAllowedModules: allowedModules.current }) }
})

const tag = vi.hoisted(() => (name) => (d) => ({ ...d, _via: name }))
vi.mock('@/data/ticket', () => ({ transformTicketForList: vi.fn(tag('ticket')) }))
vi.mock('@/data/asset', () => ({ transformAssetForList: vi.fn(tag('asset')) }))
vi.mock('@/data/knowledge', () => ({ transformKnowledge: vi.fn(tag('knowledge')) }))
vi.mock('@/data/contract', () => ({ transformContract: vi.fn(tag('contract')) }))
vi.mock('@data/purchase', () => ({ transformPurchaseForList: vi.fn(tag('purchase')) }))
vi.mock('@data/project', () => ({ transformProjectForList: vi.fn(tag('project')) }))

vi.mock('../relation-api', () => ({
  bulkAddRelationApi: vi.fn().mockResolvedValue({}),
  getRelationsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteRelationApi: vi.fn().mockResolvedValue({}),
  createAndRelateApi: vi.fn().mockResolvedValue({}),
  getEligableRelationApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  getRelationCountApi: vi.fn().mockResolvedValue({ request: 2 }),
}))
vi.mock('../relation-content.vue', () => ({
  default: { name: 'RelationContent', template: '<div class="relation-content" />' },
}))
vi.mock('@/components/custom-tabs/custom-tabs.vue', () => ({
  default: {
    name: 'CustomTabs',
    props: ['modelValue', 'tabs', 'showCount'],
    emits: ['update:modelValue'],
    template: '<div class="custom-tabs"><slot /><slot name="buttons" /></div>',
  },
}))
vi.mock('@/utils/get-icon', () => ({ getIcon: vi.fn(() => 'icon-stub') }))
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeRestFromModule: { asset_hardware: 'HW', asset_software: 'SW' },
  getAssetTypeSystemName: {
    asset_hardware: 'HW',
    asset_software: 'SW',
    asset_non_it: 'NIT',
    asset_consumable: 'CON',
  },
}))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>' },
}))

const listStub = vi.hoisted(() => (name) => ({ default: { name, template: '<div />' } }))
vi.mock('@/components/item-selection-list/ticket-list.vue', () => listStub('TicketSelectionList'))
vi.mock('@/components/item-selection-list/knowledge-list.vue', () =>
  listStub('KnowledgeSelectionList')
)
vi.mock('@/components/item-selection-list/contract-list.vue', () =>
  listStub('ContractSelectionList')
)
vi.mock('@/components/item-selection-list/purchase-list.vue', () =>
  listStub('PurchaseSelectionList')
)
vi.mock('@/components/item-selection-list/project-list.vue', () => listStub('ProjectSelectionList'))
vi.mock('@/components/item-selection-list/asset-list.vue', () => listStub('AssetSelectionList'))
vi.mock('../asset-selection-container.vue', () => listStub('AssetSelectionContainer'))
vi.mock('@/modules/ticket/components/ticket-form.vue', () => listStub('TicketForm'))
vi.mock('@/modules/service-catalog/views/service-catalog-form.vue', () =>
  listStub('ServiceCatalogForm')
)
vi.mock('@/modules/asset/components/asset-form.vue', () => listStub('AssetForm'))
vi.mock('@/modules/purchase/components/purchase-form.vue', () => listStub('PurchaseForm'))
vi.mock('@/modules/knowledge/components/knowledge-form.vue', () => listStub('KnowledgeForm'))

import RelationContainer from '../relation-container.vue'
import {
  bulkAddRelationApi,
  createAndRelateApi,
  getEligableRelationApi,
  getRelationCountApi,
  getRelationsApi,
} from '../relation-api'

const ALL = [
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
]

const mountComp = (props = {}) =>
  mount(RelationContainer, {
    props: { moduleName: 'request', resourceId: 1, ...props },
    global: {
      stubs: {
        FlotoDrawerForm: {
          props: ['open', 'width'],
          template:
            '<div><slot name="header" /><slot /><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
        },
      },
    },
  })

const st = (w) => w.vm.$.setupState
const tabsOf = (w) => st(w).tabs.map((t) => t.moduleName)

beforeEach(() => {
  vi.clearAllMocks()
  getRelationCountApi.mockResolvedValue({ request: 2 })
  getRelationsApi.mockResolvedValue({ items: [], total: 0 })
  getEligableRelationApi.mockResolvedValue({ items: [], total: 0 })
  licensedModules.current.value = [...ALL]
  allowedModules.current.value = [...ALL_ASSET_PERMISSIONS]
})

describe('RelationContainer — Create and Relate asset types follow permissions', () => {
  const typesOf = (w) => st(w).availableAssetTypeComputed

  it('offers every supported sub-type to a technician with full asset access', () => {
    expect(typesOf(mountComp({ moduleName: 'request' }))).toEqual(['HW', 'SW', 'NIT', 'CON'])
    expect(typesOf(mountComp({ moduleName: 'contract' }))).toEqual(['HW', 'SW', 'NIT', 'CON'])
  })

  it('hides Non IT from a request when the technician has only hardware/software access', () => {
    allowedModules.current.value = ['asset.hardware_software_asset']
    expect(typesOf(mountComp({ moduleName: 'request' }))).toEqual(['HW', 'SW'])
  })

  it('hides Consumable from a contract without the consumable permission', () => {
    allowedModules.current.value = ['asset.hardware_software_asset', 'asset.non_it_asset']
    expect(typesOf(mountComp({ moduleName: 'contract' }))).toEqual(['HW', 'SW', 'NIT'])
  })

  it('hides hardware and software from a technician with only Non IT access', () => {
    allowedModules.current.value = ['asset.non_it_asset']
    expect(typesOf(mountComp({ moduleName: 'request' }))).toEqual(['NIT'])
  })

  it('never offers Consumable from a module that cannot link it, even with permission', () => {
    expect(typesOf(mountComp({ moduleName: 'cmdb' }))).toEqual(['HW', 'SW', 'NIT'])
  })

  it('offers nothing when the technician has no asset permission', () => {
    allowedModules.current.value = []
    expect(typesOf(mountComp({ moduleName: 'request' }))).toEqual([])
  })
})

describe('RelationContainer — tab composition per module', () => {
  it('offers the merged-request tab only from a request', () => {
    expect(tabsOf(mountComp({ moduleName: 'request' }))).toContain('merged')
    expect(tabsOf(mountComp({ moduleName: 'change' }))).not.toContain('merged')
  })

  it('never offers a module a link back to its own type', () => {
    expect(tabsOf(mountComp({ moduleName: 'asset' }))).not.toContain('asset')
    expect(tabsOf(mountComp({ moduleName: 'cmdb' }))).not.toContain('cmdb')
  })

  it('swaps the asset tab for contract when viewing an asset', () => {
    const tabs = tabsOf(mountComp({ moduleName: 'asset' }))
    expect(tabs).toContain('contract')
    expect(tabs).not.toContain('asset')
  })

  it('drops the release tab from a project', () => {
    expect(tabsOf(mountComp({ moduleName: 'project' }))).not.toContain('release')
  })

  it('drops the project tab from release, contract and project themselves', () => {
    expect(tabsOf(mountComp({ moduleName: 'release' }))).not.toContain('project')
    expect(tabsOf(mountComp({ moduleName: 'contract' }))).not.toContain('project')
    expect(tabsOf(mountComp({ moduleName: 'project' }))).not.toContain('project')
  })

  it('narrows a contract to request, asset and purchase', () => {
    expect(tabsOf(mountComp({ moduleName: 'contract' })).sort()).toEqual(
      ['asset', 'purchase', 'request'].sort()
    )
  })

  it('narrows a purchase to request, asset, contract and project', () => {
    expect(tabsOf(mountComp({ moduleName: 'purchase' })).sort()).toEqual(
      ['asset', 'contract', 'project', 'request'].sort()
    )
  })

  it('narrows a consumable asset to contract alone', () => {
    expect(tabsOf(mountComp({ moduleName: 'asset', subModuleName: 'asset_consumable' }))).toEqual([
      'contract',
    ])
  })

  it('offers purchase from the asset sub-modules that can be procured', () => {
    ;['asset_hardware', 'asset_software', 'asset_non_it'].forEach((subModuleName) => {
      expect(tabsOf(mountComp({ moduleName: 'change', subModuleName }))).toContain('purchase')
    })
  })

  it('withholds purchase from a change with no procurable sub-module', () => {
    expect(tabsOf(mountComp({ moduleName: 'change' }))).not.toContain('purchase')
  })

  it('always keeps knowledge, which needs no license', () => {
    licensedModules.current.value = []
    expect(tabsOf(mountComp({ moduleName: 'request' }))).toContain('knowledge')
  })

  it('hides tabs for modules that are not licensed', () => {
    licensedModules.current.value = ['request', 'knowledge']
    expect(tabsOf(mountComp({ moduleName: 'change' })).sort()).toEqual(['knowledge', 'request'])
  })
})

describe('RelationContainer — allowed and excluded modules', () => {
  it('restricts the tabs to the allowed list', () => {
    expect(tabsOf(mountComp({ allowedModules: ['problem', 'change'] })).sort()).toEqual([
      'change',
      'problem',
    ])
  })

  it('removes the excluded modules', () => {
    expect(tabsOf(mountComp({ excludedModules: ['knowledge', 'merged'] }))).not.toContain(
      'knowledge'
    )
  })

  it('applies both lists together', () => {
    expect(
      tabsOf(mountComp({ allowedModules: ['problem', 'change'], excludedModules: ['change'] }))
    ).toEqual(['problem'])
  })

  it('selects the first surviving tab when no default is given', () => {
    expect(st(mountComp({ allowedModules: ['project'] })).currentTab).toBe('project')
  })

  it('honours an explicit default tab', () => {
    expect(st(mountComp({ defaultActive: 'knowledge' })).currentTab).toBe('knowledge')
  })

  it('falls back to request when every tab is filtered away', () => {
    expect(st(mountComp({ allowedModules: ['nothing-matches'] })).currentTab).toBe('request')
  })
})

describe('RelationContainer — component resolution', () => {
  const selectionFor = (type) => {
    const w = mountComp()
    st(w).selectedRelationType = type
    return st(w).selectionComponent
  }
  const formFor = (type) => {
    const w = mountComp()
    st(w).selectedRelationType = type
    return st(w).formComponent
  }

  it.each(['request', 'problem', 'change', 'release'])(
    'picks the ticket list and ticket form for %s',
    (type) => {
      expect(selectionFor(type).name).toBe('TicketSelectionList')
      expect(formFor(type).name).toBe('TicketForm')
    }
  )

  it.each([
    ['knowledge', 'KnowledgeSelectionList'],
    ['asset', 'AssetSelectionContainer'],
    ['cmdb', 'AssetSelectionList'],
    ['contract', 'ContractSelectionList'],
    ['purchase', 'PurchaseSelectionList'],
    ['project', 'ProjectSelectionList'],
  ])('picks the %s selection list', (type, name) => {
    expect(selectionFor(type).name).toBe(name)
  })

  it.each([
    ['service_catalog', 'ServiceCatalogForm'],
    ['knowledge', 'KnowledgeForm'],
    ['asset', 'AssetForm'],
    ['cmdb', 'AssetForm'],
    ['purchase', 'PurchaseForm'],
  ])('picks the %s form', (type, name) => {
    expect(formFor(type).name).toBe(name)
  })

  it('falls back to a bare template when nothing is selected', () => {
    expect(selectionFor(null)).toBe('template')
    expect(formFor(null)).toBe('template')
  })

  it('offers no selection list for service catalog, which is create-only', () => {
    expect(selectionFor('service_catalog')).toBe('template')
  })

  it('offers no form for contract or project, which cannot be created inline', () => {
    expect(formFor('contract')).toBe('template')
    expect(formFor('project')).toBe('template')
  })
})

describe('RelationContainer — relate and create menus', () => {
  it('keeps service catalog out of the relate menu', () => {
    const keys = st(mountComp()).addRelationOptions.map((o) => o.key)
    expect(keys).not.toContain('service_catalog')
  })

  it('labels the request option with the singular request term', () => {
    const request = st(mountComp()).addRelationOptions.find((o) => o.key === 'request')
    expect(request.text).toBe('request')
  })

  it('empties the relate menu on the merged tab, which is read-only', () => {
    const w = mountComp()
    st(w).currentTab = 'merged'
    expect(st(w).addRelationOptions).toEqual([])
  })

  it('keeps the types that cannot be created out of the create menu', () => {
    const keys = st(mountComp()).createRelationOptions.map((o) => o.key)
    expect(keys).not.toContain('knowledge')
    expect(keys).not.toContain('contract')
    expect(keys).not.toContain('project')
  })

  it('offers no create menu at all from a purchase', () => {
    expect(st(mountComp({ moduleName: 'purchase' })).createRelationOptions).toEqual([])
  })
})

describe('RelationContainer — transformFn', () => {
  it.each([
    ['request', 'ticket'],
    ['problem', 'ticket'],
    ['knowledge', 'knowledge'],
    ['asset', 'asset'],
    ['cmdb', 'asset'],
    ['contract', 'contract'],
    ['purchase', 'purchase'],
    ['project', 'project'],
  ])('routes %s through the %s transform', (moduleName, via) => {
    expect(st(mountComp()).transformFn(moduleName)({ id: 1 })).toEqual({ id: 1, _via: via })
  })

  it('passes an unmapped module through untouched', () => {
    expect(st(mountComp()).transformFn('change')({ id: 1 })).toEqual({ id: 1 })
  })

  it('applies the transform to every eligible relation fetched', async () => {
    getEligableRelationApi.mockResolvedValue({ items: [{ id: 1 }], total: 1 })
    const w = mountComp()
    const data = await st(w).fetchEligableRelations('contract', null, 10, 0)
    expect(data.items).toEqual([{ id: 1, _via: 'contract' }])
  })

  it('queries eligible relations against the sub-module when there is one', async () => {
    const w = mountComp({ moduleName: 'asset', subModuleName: 'asset_hardware' })
    await st(w).fetchEligableRelations('contract', null, 10, 0)
    expect(getEligableRelationApi).toHaveBeenCalledWith(
      { moduleName: 'asset_hardware', id: 1 },
      'contract',
      null,
      10,
      0
    )
  })
})

describe('RelationContainer — relation count', () => {
  it('fetches its own count when the parent does not own it', async () => {
    mountComp()
    await vi.waitFor(() => expect(getRelationCountApi).toHaveBeenCalledWith('request', 1))
  })

  it('counts against the sub-module when there is one', async () => {
    mountComp({ moduleName: 'asset', subModuleName: 'asset_hardware' })
    await vi.waitFor(() => expect(getRelationCountApi).toHaveBeenCalledWith('asset_hardware', 1))
  })

  it('skips its own fetch when the parent supplies the count', async () => {
    const w = mountComp({ relationCountByModule: { request: 9 } })
    await nextTick()
    expect(getRelationCountApi).not.toHaveBeenCalled()
    expect(st(w).relationCount).toEqual({ request: 9 })
  })

  it('prefers the parent count even when it is empty', async () => {
    const w = mountComp({ relationCountByModule: {} })
    await nextTick()
    expect(st(w).relationCount).toEqual({})
    expect(getRelationCountApi).not.toHaveBeenCalled()
  })
})

describe('RelationContainer — parent request assets', () => {
  it('preloads the linked assets of a request', async () => {
    getRelationsApi.mockResolvedValue({ items: [{ id: 5, model: 'HW' }], total: 1 })
    const w = mountComp({ moduleName: 'request' })
    await vi.waitFor(() => expect(st(w).parentRequestSelectedAssets).toHaveLength(1))
    expect(getRelationsApi).toHaveBeenCalledWith(
      'request',
      1,
      'asset',
      'related',
      undefined,
      undefined,
      {}
    )
  })

  it('flags the query as an approval when asked', async () => {
    mountComp({ moduleName: 'request', isApproval: true })
    await vi.waitFor(() => expect(getRelationsApi).toHaveBeenCalled())
    expect(getRelationsApi.mock.calls[0][6]).toEqual({ isApproval: true })
  })

  it('does not preload assets from a non-request module', async () => {
    mountComp({ moduleName: 'change' })
    await nextTick()
    expect(getRelationsApi).not.toHaveBeenCalled()
  })

  it('does not preload assets when the asset module is unlicensed', async () => {
    licensedModules.current.value = ['request']
    mountComp({ moduleName: 'request' })
    await nextTick()
    expect(getRelationsApi).not.toHaveBeenCalled()
  })

  it('records the assets already related on the asset tab of a request', () => {
    const w = mountComp({ moduleName: 'request' })
    st(w).currentTab = 'asset'
    st(w).alreadyRelatedItemsReceived([{ id: 7, model: 'HW' }])
    expect(st(w).parentRequestSelectedAssets).toEqual([
      { id: 7, model: 'HW', relationId: null, _via: 'asset' },
    ])
  })

  it('ignores already-related items on any other tab', () => {
    const w = mountComp({ moduleName: 'request' })
    st(w).currentTab = 'problem'
    st(w).parentRequestSelectedAssets = []
    st(w).alreadyRelatedItemsReceived([{ id: 7 }])
    expect(st(w).parentRequestSelectedAssets).toEqual([])
  })
})

describe('RelationContainer — copying data from the parent request', () => {
  it('is offered only when relating a request to a request', () => {
    const w = mountComp({ moduleName: 'request' })
    st(w).selectedRelationType = 'request'
    expect(st(w).allowCopyParentData).toBe(true)
    st(w).selectedRelationType = 'problem'
    expect(st(w).allowCopyParentData).toBe(false)
  })

  it('is not offered from a non-request module', () => {
    const w = mountComp({ moduleName: 'change' })
    st(w).selectedRelationType = 'request'
    expect(st(w).allowCopyParentData).toBe(false)
  })

  it('copies the parent fields but not its identity', () => {
    const w = mountComp({
      moduleName: 'request',
      resource: {
        id: 99,
        subject: 'Printer down',
        serviceCatalogId: 3,
        sourceId: 1,
        requestType: 'x',
      },
    })
    st(w).changeCopyDataFromParent(true)
    expect(st(w).creatingResource).toMatchObject({ subject: 'Printer down' })
    ;['id', 'serviceCatalogId', 'serviceId', 'requestType', 'sourceId'].forEach((k) =>
      expect(st(w).creatingResource[k]).toBeUndefined()
    )
  })

  it('carries the parent linked assets across as module-qualified ids', () => {
    const w = mountComp({ moduleName: 'request', resource: { subject: 's' } })
    st(w).parentRequestSelectedAssets = [{ id: 5, model: 'HW' }]
    st(w).changeCopyDataFromParent(true)
    expect(st(w).creatingResource.linkAssetIds).toEqual(['5:HW'])
  })

  it('clears the draft when the copy is switched off', () => {
    const w = mountComp({ moduleName: 'request', resource: { subject: 's' } })
    st(w).changeCopyDataFromParent(true)
    st(w).changeCopyDataFromParent(false)
    expect(st(w).creatingResource).toEqual({})
    expect(st(w).copyDataFromParent).toBe(false)
  })

  it('re-renders the form on each toggle so the new draft is picked up', () => {
    const w = mountComp({ moduleName: 'request', resource: { subject: 's' } })
    const before = st(w).renderCreateFormCount
    st(w).changeCopyDataFromParent(true)
    st(w).changeCopyDataFromParent(false)
    expect(st(w).renderCreateFormCount).toBe(before + 2)
  })
})

describe('RelationContainer — opening the drawers', () => {
  it('opens the relate drawer for the chosen type', async () => {
    const w = mountComp()
    st(w).addNewRelation({ value: 'problem' })
    await nextTick()
    expect(st(w).selectedRelationType).toBe('problem')
    expect(st(w).showDrawer).toBe(true)
  })

  it('accepts an option keyed rather than valued', async () => {
    const w = mountComp()
    st(w).addNewRelation({ key: 'change' })
    await nextTick()
    expect(st(w).selectedRelationType).toBe('change')
  })

  it('ignores an empty relate selection', async () => {
    const w = mountComp()
    st(w).addNewRelation(undefined)
    await nextTick()
    expect(st(w).showDrawer).toBe(false)
  })

  it('opens the create drawer for the chosen type', async () => {
    const w = mountComp()
    st(w).createAndRelateNew({ value: 'change' })
    await nextTick()
    expect(st(w).showCreateDrawer).toBe(true)
    expect(st(w).selectedRelationType).toBe('change')
  })

  it('pre-copies the parent when creating a request from a request', async () => {
    const w = mountComp({ moduleName: 'request', resource: { subject: 'Printer down' } })
    st(w).createAndRelateNew({ value: 'request' })
    await nextTick()
    expect(st(w).copyDataFromParent).toBe(true)
    expect(st(w).creatingResource).toMatchObject({ subject: 'Printer down' })
  })

  it('does not pre-copy when creating a different type', async () => {
    const w = mountComp({ moduleName: 'request', resource: { subject: 's' } })
    st(w).createAndRelateNew({ value: 'problem' })
    await nextTick()
    expect(st(w).copyDataFromParent).toBe(false)
  })

  it('ignores an empty create selection', async () => {
    const w = mountComp()
    st(w).createAndRelateNew(null)
    await nextTick()
    expect(st(w).showCreateDrawer).toBe(false)
  })
})

describe('RelationContainer — adding relations', () => {
  it('relates the selected items and reports the new relation', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'problem'
    st(w).setSelectedItems([{ id: 4 }, { id: 5 }])
    await st(w).handleAddRelations()
    expect(bulkAddRelationApi).toHaveBeenCalledWith('request', 1, 'problem', [4, 5])
    expect(w.emitted('relation-added')[0]).toEqual(['problem'])
  })

  it('relates against the chosen asset sub-module', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'asset'
    st(w).handleAssetSubModuleChange('asset_hardware')
    st(w).setSelectedItems([{ id: 4 }])
    await st(w).handleAddRelations()
    expect(bulkAddRelationApi).toHaveBeenCalledWith('request', 1, 'asset_hardware', [4])
  })

  it('asks the parent to refresh when a request gains a problem or purchase', async () => {
    for (const type of ['problem', 'purchase']) {
      const w = mountComp({ moduleName: 'request' })
      st(w).selectedRelationType = type
      await st(w).handleAddRelations()
      expect(w.emitted('refresh')).toHaveLength(1)
    }
  })

  it('does not ask the parent to refresh for an unrelated type', async () => {
    const w = mountComp({ moduleName: 'request' })
    st(w).selectedRelationType = 'knowledge'
    await st(w).handleAddRelations()
    expect(w.emitted('refresh')).toBeUndefined()
  })

  it('switches to the tab the new relation landed on', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'change'
    await st(w).handleAddRelations()
    expect(st(w).currentTab).toBe('change')
  })

  it('closes the drawer and clears the selection afterwards', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'problem'
    st(w).setSelectedItems([{ id: 4 }])
    await st(w).handleAddRelations()
    expect(st(w).showDrawer).toBe(false)
    expect(st(w).selectedItems).toEqual([])
    expect(st(w).selectedRelationType).toBeNull()
  })

  it('refreshes the counts after relating', async () => {
    const w = mountComp()
    getRelationCountApi.mockClear()
    st(w).selectedRelationType = 'problem'
    await st(w).handleAddRelations()
    expect(getRelationCountApi).toHaveBeenCalled()
  })

  it('ignores a second submit while one is in flight', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'problem'
    st(w).processing = true
    await st(w).handleAddRelations()
    expect(bulkAddRelationApi).not.toHaveBeenCalled()
  })
})

describe('RelationContainer — create and relate', () => {
  it('creates the resource and relates it', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'problem'
    st(w).creatingResource = { subject: 'New problem' }
    await st(w).handleCreateAndRelate()
    expect(createAndRelateApi).toHaveBeenCalledWith(
      'request',
      1,
      { subject: 'New problem', moduleName: 'problem' },
      undefined
    )
    expect(w.emitted('relation-added')).toHaveLength(1)
  })

  it('maps an asset draft onto its sub-module', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'asset'
    st(w).creatingResource = { type: 'HW', name: 'Laptop' }
    await st(w).handleCreateAndRelate()
    expect(createAndRelateApi.mock.calls[0][2].moduleName).toBe('asset_hardware')
  })

  it('sends the service id separately for a service catalog request', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'service_catalog'
    st(w).creatingResource = { serviceId: 12, subject: 'New laptop' }
    await st(w).handleCreateAndRelate()
    const [, , payload, serviceId] = createAndRelateApi.mock.calls[0]
    expect(serviceId).toBe(12)
    expect(payload.serviceId).toBeUndefined()
  })

  it('lands a new service catalog request on the request tab', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'service_catalog'
    st(w).creatingResource = { serviceId: 12 }
    await st(w).handleCreateAndRelate()
    expect(st(w).currentTab).toBe('request')
  })

  it('creates against the sub-module of the source resource', async () => {
    const w = mountComp({ moduleName: 'asset', subModuleName: 'asset_hardware' })
    st(w).selectedRelationType = 'contract'
    await st(w).handleCreateAndRelate()
    expect(createAndRelateApi.mock.calls[0][0]).toBe('asset_hardware')
  })

  it('clears the draft and closes the drawer afterwards', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'problem'
    st(w).creatingResource = { subject: 'x' }
    await st(w).handleCreateAndRelate()
    expect(st(w).creatingResource).toEqual({})
    expect(st(w).showCreateDrawer).toBe(false)
  })

  it('ignores a second create while one is in flight', async () => {
    const w = mountComp()
    st(w).processing = true
    await st(w).handleCreateAndRelate()
    expect(createAndRelateApi).not.toHaveBeenCalled()
  })
})

describe('RelationContainer — drawer submit routing', () => {
  it.each(['asset', 'cmdb', 'purchase'])(
    'delegates to the inner form for %s, which owns its own form',
    (type) => {
      const w = mountComp()
      const submit = vi.fn()
      st(w).selectedRelationType = type
      st(w).innerFormRef = { submit }
      st(w).handleDrawerSubmit()
      expect(submit).toHaveBeenCalledTimes(1)
      expect(createAndRelateApi).not.toHaveBeenCalled()
    }
  )

  it('creates directly for a type whose form has no submit of its own', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'problem'
    st(w).handleDrawerSubmit()
    await vi.waitFor(() => expect(createAndRelateApi).toHaveBeenCalled())
  })

  it('creates directly for service catalog even though it uses its own form', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'service_catalog'
    st(w).creatingResource = { serviceId: 1 }
    st(w).handleDrawerSubmit()
    await vi.waitFor(() => expect(createAndRelateApi).toHaveBeenCalled())
  })

  it('creates directly when the inner form has not mounted yet', async () => {
    const w = mountComp()
    st(w).selectedRelationType = 'asset'
    st(w).innerFormRef = null
    st(w).handleDrawerSubmit()
    await vi.waitFor(() => expect(createAndRelateApi).toHaveBeenCalled())
  })
})

describe('RelationContainer — removal and reset', () => {
  it('asks the parent to refresh when a request loses a problem or purchase', () => {
    const w = mountComp()
    st(w).relationRemoved({ sourceModuleName: 'request', destinationModuleName: 'problem' })
    expect(w.emitted('refresh')).toHaveLength(1)
    expect(w.emitted('relation-removed')).toHaveLength(1)
  })

  it('reports removal without a refresh for other module pairs', () => {
    const w = mountComp()
    st(w).relationRemoved({ sourceModuleName: 'change', destinationModuleName: 'knowledge' })
    expect(w.emitted('refresh')).toBeUndefined()
    expect(w.emitted('relation-removed')).toHaveLength(1)
  })

  it('refreshes the counts after a removal', () => {
    const w = mountComp()
    getRelationCountApi.mockClear()
    st(w).relationRemoved({ sourceModuleName: 'request', destinationModuleName: 'knowledge' })
    expect(getRelationCountApi).toHaveBeenCalled()
  })

  it('clears the draft when a template is deselected', () => {
    const w = mountComp()
    st(w).creatingResource = { subject: 'x' }
    st(w).handleTemplateSelected({})
    expect(st(w).creatingResource).toEqual({})
  })

  it('keeps the draft when a template is chosen', () => {
    const w = mountComp()
    st(w).creatingResource = { subject: 'x' }
    st(w).handleTemplateSelected({ id: 1 })
    expect(st(w).creatingResource).toEqual({ subject: 'x' })
  })

  it('merges form edits into the draft', () => {
    const w = mountComp()
    st(w).creatingResource = { subject: 'x' }
    st(w).handleChangeCreatingResource({ priority: 'high' })
    expect(st(w).creatingResource).toEqual({ subject: 'x', priority: 'high' })
  })

  it('resets the form without re-rendering when asked not to', () => {
    const w = mountComp()
    const before = st(w).renderCreateFormCount
    st(w).handleResetForm(false)
    expect(st(w).renderCreateFormCount).toBe(before)
  })
})
