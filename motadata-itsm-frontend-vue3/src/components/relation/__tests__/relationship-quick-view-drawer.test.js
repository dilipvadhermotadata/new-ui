import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const { mockPref } = vi.hoisted(() => ({
  mockPref: { myAllowedModules: { value: [] } },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => mockPref,
}))

// Isolate from the heavy real graph (cytoscape, asset-api, providers).
vi.mock('@/modules/asset/components/relationship/relationship.vue', () => ({
  default: {
    name: 'RelationShip',
    props: ['resource', 'moduleName', 'subModuleName', 'disabled'],
    template: '<div class="relationship-graph-stub" />',
  },
}))

import RelationshipQuickViewDrawer from '../relationship-quick-view-drawer.vue'

const assetItem = {
  id: '12:asset_hardware',
  model: 'asset_hardware',
  name: 'AST-1',
  displayName: 'Laptop',
  assetTypeId: 5,
}

const ciItem = {
  id: '34:cmdb',
  model: 'cmdb',
  ciName: 'CI-7',
  ciDisplayName: 'Database',
  ciTypeId: 9,
}

const mountComp = (item, moduleName) =>
  mount(RelationshipQuickViewDrawer, { props: { item, moduleName } })

describe('RelationshipQuickViewDrawer', () => {
  beforeEach(() => {
    mockPref.myAllowedModules.value = []
  })

  it('renders without errors', () => {
    const wrapper = mountComp(assetItem, 'asset')
    expect(wrapper.exists()).toBe(true)
  })

  it('maps asset module name and model to the graph (REL_002 centered node)', () => {
    const state = mountComp(assetItem, 'asset').vm.$.setupState
    expect(state.graphModuleName).toBe('asset')
    expect(state.subModuleName).toBe('asset_hardware')
  })

  it('maps cmdb module name and model to the graph', () => {
    const state = mountComp(ciItem, 'cmdb').vm.$.setupState
    expect(state.graphModuleName).toBe('cmdb')
    expect(state.subModuleName).toBe('cmdb')
  })

  it('parses numeric id from "<id>:<model>" item id', () => {
    const state = mountComp(assetItem, 'asset').vm.$.setupState
    expect(state.resource.id).toBe(12)
  })

  it('parses numeric id when item id is already numeric', () => {
    const state = mountComp({ ...assetItem, id: 99 }, 'asset').vm.$.setupState
    expect(state.resource.id).toBe(99)
  })

  it('builds asset resource with asset fields', () => {
    const state = mountComp(assetItem, 'asset').vm.$.setupState
    expect(state.resource).toMatchObject({ id: 12, name: 'AST-1', displayName: 'Laptop', assetTypeId: 5 })
    expect(state.nodeName).toBe('AST-1')
  })

  it('builds ci resource and uses ci name', () => {
    const state = mountComp(ciItem, 'cmdb').vm.$.setupState
    expect(state.resource).toMatchObject({ id: 34, ciName: 'CI-7', ciDisplayName: 'Database', ciTypeId: 9 })
    expect(state.nodeName).toBe('CI-7')
  })

  it('asset disables Add Relationship without Manage Relationship permission', () => {
    const state = mountComp(assetItem, 'asset').vm.$.setupState
    expect(state.isAddRelationshipDisabled).toBe(true)
  })

  it('asset enables Add Relationship with Manage Relationship permission', () => {
    mockPref.myAllowedModules.value = [
      'asset.manage_relationship_hardware_software_asset',
    ]
    const state = mountComp(assetItem, 'asset').vm.$.setupState
    expect(state.isAddRelationshipDisabled).toBe(false)
  })

  it('CI disables Add Relationship without Manage Relationship permission', () => {
    mockPref.myAllowedModules.value = ['cmdb']
    const state = mountComp(ciItem, 'cmdb').vm.$.setupState
    expect(state.isAddRelationshipDisabled).toBe(true)
  })

  it('CI enables Add Relationship with Manage Relationship permission', () => {
    mockPref.myAllowedModules.value = ['cmdb', 'cmdb.manage_relationships_cmdb']
    const state = mountComp(ciItem, 'cmdb').vm.$.setupState
    expect(state.isAddRelationshipDisabled).toBe(false)
  })

  it('passes mapped props to the reused RelationShip graph', () => {
    const wrapper = mountComp(ciItem, 'cmdb')
    const graph = wrapper.findComponent({ name: 'RelationShip' })
    expect(graph.exists()).toBe(true)
    expect(graph.props('moduleName')).toBe('cmdb')
    expect(graph.props('subModuleName')).toBe('cmdb')
    expect(graph.props('resource').id).toBe(34)
  })

  it('close emits hide after the drawer transition', () => {
    vi.useFakeTimers()
    const wrapper = mountComp(assetItem, 'asset')
    wrapper.vm.$.setupState.close()
    expect(wrapper.vm.$.setupState.open).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.emitted('hide')).toBeTruthy()
    vi.useRealTimers()
  })
})
