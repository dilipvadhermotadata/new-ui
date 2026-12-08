import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/components/relationship-graph/relationship-graph-v2.vue', () => ({
  default: {
    name: 'RelationshipGraphV2',
    props: ['tree', 'source', 'canAddRelation', 'disabled', 'moduleName', 'nodeDetails'],
    emits: ['add-relation', 'node-click', 'node-open'],
    template:
      '<div class="v2-stub"><slot name="toolbar-lead" /><slot name="toolbar-extra" /><slot name="list-view" /></div>',
  },
}))

import RelationshipGraph from '../relationship-graph.vue'

// The wrapper's whole job: measure available height, pass data/slots through,
// re-emit open. The graph itself is tested in vue-flow/__tests__.
describe('RelationshipGraph', () => {
  const defaultProps = {
    moduleName: 'asset_hardware',
    relations: [{ id: 1, resourceId: 2, model: 'asset_hardware', name: 'AST-2' }],
    source: { resourceId: 1, model: 'asset_hardware', name: 'AST-1' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = () => shallowMount(RelationshipGraph, { props: defaultProps })

  it('renders the Vue Flow graph with relations as tree', () => {
    const wrapper = wrap()
    const v2 = wrapper.findComponent({ name: 'RelationshipGraphV2' })
    expect(v2.exists()).toBe(true)
    expect(v2.props('tree')).toEqual(defaultProps.relations)
    expect(v2.props('source')).toEqual(defaultProps.source)
    // graphViewSetting is saved per module, so the graph must know which one.
    expect(v2.props('moduleName')).toBe('asset_hardware')
  })

  it('re-emits add-relation from the graph', () => {
    const wrapper = wrap()
    wrapper.findComponent({ name: 'RelationshipGraphV2' }).vm.$emit('add-relation')
    expect(wrapper.emitted('add-relation')).toHaveLength(1)
  })

  it('re-emits node-click and node-open with the node payload', () => {
    const wrapper = wrap()
    const graph = wrapper.findComponent({ name: 'RelationshipGraphV2' })
    const node = { model: 'asset_software', resourceId: 4 }
    graph.vm.$emit('node-click', node)
    graph.vm.$emit('node-open', node)
    expect(wrapper.emitted('node-click')).toEqual([[node]])
    expect(wrapper.emitted('node-open')).toEqual([[node]])
  })

  it('hands the hover-card loader to the graph', () => {
    const nodeDetails = vi.fn()
    const wrapper = shallowMount(RelationshipGraph, { props: { ...defaultProps, nodeDetails } })
    expect(wrapper.findComponent({ name: 'RelationshipGraphV2' }).props('nodeDetails')).toBe(
      nodeDetails
    )
  })

  it('passes the add-relation permission through', () => {
    const wrapper = shallowMount(RelationshipGraph, {
      props: { ...defaultProps, canAddRelation: true },
    })
    expect(wrapper.findComponent({ name: 'RelationshipGraphV2' }).props('canAddRelation')).toBe(
      true
    )
  })

  // The approval screen mirrors this tab read-only; the graph hides its settings on it.
  it('passes the read-only flag through', () => {
    const wrapper = shallowMount(RelationshipGraph, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.findComponent({ name: 'RelationshipGraphV2' }).props('disabled')).toBe(true)
    expect(wrap().findComponent({ name: 'RelationshipGraphV2' }).props('disabled')).toBe(false)
  })

  it('sizes the graph from the viewport, never below the minimum', () => {
    const wrapper = wrap()
    const style = wrapper.findComponent({ name: 'RelationshipGraphV2' }).attributes('style') || ''
    const height = parseInt((style.match(/height:\s*(\d+)px/) || [])[1], 10)
    expect(height).toBeGreaterThanOrEqual(300)
  })

  it('removes its resize listener on unmount', () => {
    const off = vi.spyOn(window, 'removeEventListener')
    wrap().unmount()
    expect(off).toHaveBeenCalledWith('resize', expect.any(Function))
    off.mockRestore()
  })
})
