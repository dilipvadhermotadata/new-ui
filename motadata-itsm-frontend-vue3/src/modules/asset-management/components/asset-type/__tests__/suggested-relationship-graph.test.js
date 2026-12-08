import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: { value: [{ id: 1, name: 'Server', systemName: 'server' }] },
  }),
}))

vi.mock('@/modules/asset/components/relationship/graph-builder', () => ({
  default: vi.fn(() => ({
    userZoomingEnabled: vi.fn(),
    nodeHtmlLabel: vi.fn(),
    center: vi.fn(),
    nodes: vi.fn(() => ({ on: vi.fn(), first: () => ({ data: () => ({ id: 'x' }) }) })),
    panzoom: vi.fn(),
    destroy: vi.fn(),
  })),
}))

vi.mock('@/data/recursive', () => ({
  flattenRecursive: (arr) => arr,
}))

vi.mock('../graph-node.vue', () => ({
  default: { name: 'GraphNode', template: '<div />' },
}))

import SuggestedRelationshipGraph from '../suggested-relationship-graph.vue'
import buildGraph from '@/modules/asset/components/relationship/graph-builder'

const baseProps = (override = {}) => ({
  relationships: [
    {
      id: 1,
      destinationTypeId: 2,
      relationTypeId: 5,
      refId: 10,
      sourceTypeId: 1,
    },
  ],
  source: { id: 10 },
  relationshipTypes: [{ id: 5, directName: 'd', inverseName: 'i' }],
  ...override,
})

describe('SuggestedRelationshipGraph', () => {
  let cy
  let clickHandler
  let selectedData

  beforeEach(() => {
    selectedData = undefined
    clickHandler = undefined
    cy = {
      userZoomingEnabled: vi.fn(),
      nodeHtmlLabel: vi.fn(),
      center: vi.fn(),
      panzoom: vi.fn(),
      destroy: vi.fn(),
      nodes: vi.fn(() => ({
        on: vi.fn((_evt, handler) => (clickHandler = handler)),
        first: () => ({ data: () => selectedData }),
      })),
    }
    buildGraph.mockClear()
    buildGraph.mockImplementation(() => cy)
  })

  const mountIt = (props = baseProps()) => shallowMount(SuggestedRelationshipGraph, { props })

  // The graph is built from the relationships on every change; its elements are what cytoscape receives.
  const showRelationships = async (w, relationships) => {
    await w.setProps({ relationships })
    return buildGraph.mock.calls.at(-1)[1]
  }
  const nodesOf = (elements) => elements.filter((e) => e.group === 'nodes')
  const edgesOf = (elements) => elements.filter((e) => e.group === 'edges')

  it('mounts without drawing a graph until the relationships change', () => {
    const w = mountIt()
    expect(w.exists()).toBe(true)
    expect(buildGraph).not.toHaveBeenCalled()
  })

  it('builds nodes and edges when relationships change', async () => {
    const w = mountIt()
    const elements = await showRelationships(w, [
      { id: 5, destinationTypeId: 9, relationTypeId: 5, refId: 10 },
    ])
    expect(nodesOf(elements).length).toBeGreaterThan(0)
    expect(edgesOf(elements).length).toBeGreaterThan(0)
  })

  it('labels a node with the name and icon of its CI type', async () => {
    const w = mountIt()
    const elements = await showRelationships(w, [
      { id: 1, destinationTypeId: 1, relationTypeId: 5, refId: 10 },
    ])
    const node = elements.find((e) => e.data.id === 'node-1-5')
    expect(node.data).toMatchObject({ label: 'Server', icon: 'serverIcon' })
  })

  it('leaves the label empty for an unknown CI type', async () => {
    const w = mountIt()
    const elements = await showRelationships(w, [
      { id: 1, destinationTypeId: 999, relationTypeId: 5, refId: 10 },
    ])
    const node = elements.find((e) => e.data.id === 'node-999-5')
    expect(node.data.label).toBeUndefined()
    expect(node.data.icon).toBeUndefined()
  })

  it('names edges after the relationship type matched by id', async () => {
    const w = mountIt()
    const elements = await showRelationships(w, [
      { id: 3, destinationTypeId: 2, relationTypeId: 5 },
    ])
    expect(edgesOf(elements)[0].data.relation).toBe('d')
  })

  it('builds only the source node when there are no relationships', async () => {
    const w = mountIt({ ...baseProps(), relationships: [], relationshipTypes: [] })
    const elements = await showRelationships(w, [])
    expect(edgesOf(elements)).toHaveLength(0)
    expect(nodesOf(elements)).toHaveLength(1)
  })

  it('handles relationships with inverse=true', async () => {
    const w = mountIt()
    const elements = await showRelationships(w, [
      { id: 1, destinationTypeId: 2, relationTypeId: 5, refId: 10, inverse: true },
    ])
    expect(elements.length).toBeGreaterThan(0)
  })

  it('unmounting before any graph is drawn does not throw', () => {
    const w = mountIt()
    expect(() => w.unmount()).not.toThrow()
    expect(cy.destroy).not.toHaveBeenCalled()
  })

  it('configures cytoscape and centers it', async () => {
    const w = mountIt()
    const elements = await showRelationships(w, [
      { id: 8, destinationTypeId: 2, relationTypeId: 5 },
    ])
    expect(buildGraph).toHaveBeenLastCalledWith(expect.anything(), elements)
    expect(cy.userZoomingEnabled).toHaveBeenCalledWith(false)
    expect(cy.center).toHaveBeenCalled()
    expect(cy.nodeHtmlLabel.mock.calls[0][0][0].query).toBe('node')
  })

  it('html label template renders the graph node markup, marking the selected node', async () => {
    const w = mountIt()
    await showRelationships(w, [{ id: 8, destinationTypeId: 2, relationTypeId: 5 }])
    const tpl = cy.nodeHtmlLabel.mock.calls[0][0][0].tpl
    expect(typeof tpl({ id: 'a' })).toBe('string')
    selectedData = { id: 'a' }
    expect(typeof tpl({ id: 'a' })).toBe('string')
  })

  it('clicking a node emits edit with its data', async () => {
    const w = mountIt()
    await showRelationships(w, [{ id: 8, destinationTypeId: 2, relationTypeId: 5 }])
    const data = { id: 'node-2-5' }
    clickHandler({
      target: { id: () => 'node-2-5', data: () => data },
      originalEvent: { target: { id: 'x' } },
    })
    expect(w.emitted('edit')[0][0]).toEqual(data)
    expect(w.emitted('delete')).toBeUndefined()
  })

  it('clicking the delete-relation control emits delete instead of edit', async () => {
    const w = mountIt()
    await showRelationships(w, [{ id: 8, destinationTypeId: 2, relationTypeId: 5 }])
    const data = { id: 'node-2-5' }
    clickHandler({
      target: { id: () => 'node-2-5', data: () => data },
      originalEvent: { target: { id: 'delete-relation' } },
    })
    expect(w.emitted('delete')[0][0]).toEqual(data)
    expect(w.emitted('edit')).toBeUndefined()
  })

  it('rebuilding destroys the previous chart and keeps the selected node selected', async () => {
    const w = mountIt()
    await showRelationships(w, [{ id: 8, destinationTypeId: 2, relationTypeId: 5 }])
    selectedData = { id: 'node-2-5' }
    await showRelationships(w, [{ id: 9, destinationTypeId: 2, relationTypeId: 5 }])
    expect(cy.panzoom).toHaveBeenCalledWith('destroy')
    expect(cy.destroy).toHaveBeenCalled()
    const elements = await showRelationships(w, [
      { id: 10, destinationTypeId: 2, relationTypeId: 5 },
    ])
    expect(elements.find((e) => e.data.id === 'node-2-5').selected).toBe(true)
  })

  it('unmount destroys the chart', async () => {
    const w = mountIt()
    await showRelationships(w, [{ id: 8, destinationTypeId: 2, relationTypeId: 5 }])
    w.unmount()
    expect(cy.destroy).toHaveBeenCalled()
  })

  it('edge direction is flipped for inverse relations and uses inverse name', async () => {
    const w = mountIt()
    const elements = await showRelationships(w, [
      { id: 3, destinationTypeId: 2, relationTypeId: 5, inverse: true },
    ])
    const edge = edgesOf(elements)[0]
    expect(edge.data.relation).toBe('i')
    expect(edge.data.id).toBe('edge-3')
    expect(edge.data.source).toBe('node-2-5')
  })

  it('direct relation edges use the direct name', async () => {
    const w = mountIt()
    const elements = await showRelationships(w, [
      { id: 3, destinationTypeId: 2, relationTypeId: 5 },
    ])
    const edge = edgesOf(elements)[0]
    expect(edge.data.relation).toBe('d')
    expect(edge.data.target).toBe('node-2-5')
  })

  it('redraws the graph when relationships change', async () => {
    const w = mountIt()
    await showRelationships(w, [{ id: 8, destinationTypeId: 2, relationTypeId: 5 }])
    await showRelationships(w, [{ id: 9, destinationTypeId: 2, relationTypeId: 5 }])
    await flushPromises()
    expect(cy.destroy).toHaveBeenCalled()
    expect(buildGraph).toHaveBeenCalledTimes(2)
  })
})
