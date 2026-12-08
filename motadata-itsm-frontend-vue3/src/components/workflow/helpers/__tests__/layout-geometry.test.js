/**
 * Test type: Unit (pure geometry)
 * Covers: the placement math moved out of the provider — overlap, loop height,
 * free-spot search and the fill-in-missing-positions rules.
 */
import { describe, it, expect } from 'vitest'
import {
  areasOverlap,
  calculateLoopNodeHeight,
  isPositionAvailable,
  findBestAvailablePosition,
  ensureNodePositions,
  collapseAllLoops,
} from '../layout'
import * as H from '../layout'

const sizeOf = () => ({ width: 240, height: 65 })
const at = (id, x, y, extra = {}) => ({ id, type: 'action', position: { x, y }, ...extra })

describe('areasOverlap', () => {
  const a = { x: 0, y: 0, width: 100, height: 100 }
  it('overlapping boxes overlap', () => {
    expect(areasOverlap(a, { x: 50, y: 50, width: 100, height: 100 })).toBe(true)
  })
  it('touching edges do not count as overlap', () => {
    expect(areasOverlap(a, { x: 100, y: 0, width: 50, height: 50 })).toBe(false)
  })
  it('disjoint boxes do not overlap', () => {
    expect(areasOverlap(a, { x: 500, y: 500, width: 10, height: 10 })).toBe(false)
  })
})

describe('calculateLoopNodeHeight', () => {
  it('is the collapsed height when the loop is collapsed', () => {
    expect(calculateLoopNodeHeight({ configuration: { isLoopExpanded: false } })).toBe(65)
  })
  it('is at least 360 when expanded', () => {
    expect(calculateLoopNodeHeight({ configuration: {} })).toBe(360)
  })
  it('grows with the measured canvas size', () => {
    expect(calculateLoopNodeHeight({ configuration: { canvasSize: { height: 500 } } })).toBe(560)
  })
})

describe('isPositionAvailable', () => {
  it('rejects a spot on top of an existing node, accepts a clear one', () => {
    const nodes = [at('a', 100, 100)]
    expect(isPositionAvailable({ x: 110, y: 110 }, 240, 65, nodes, sizeOf)).toBe(false)
    expect(isPositionAvailable({ x: 2000, y: 2000 }, 240, 65, nodes, sizeOf)).toBe(true)
  })

  it('respects a loop node’s expanded bounding box', () => {
    const loop = at('l', 100, 100, { type: 'loop', configuration: {} })
    // inside the 360-high expanded box, but below a normal node's 65px footprint
    expect(isPositionAvailable({ x: 150, y: 300 }, 240, 65, [loop], sizeOf)).toBe(false)
  })
})

describe('findBestAvailablePosition', () => {
  it('returns a free grid spot on an empty canvas', () => {
    const pos = findBestAvailablePosition(240, 65, [], sizeOf)
    expect(isPositionAvailable(pos, 240, 65, [], sizeOf)).toBe(true)
  })
})

describe('ensureNodePositions', () => {
  it('leaves fully-positioned graphs alone', () => {
    const nodes = [at('a', 10, 20), at('b', 300, 20)]
    ensureNodePositions(nodes, [], sizeOf)
    expect(nodes[0].position).toEqual({ x: 10, y: 20 })
  })

  it('columns-in only the nodes that lack a position when others have one', () => {
    const nodes = [at('a', 10, 20), { id: 'b', type: 'action' }, { id: 'c', type: 'action' }]
    ensureNodePositions(nodes, [], sizeOf)
    expect(nodes[1].position).toEqual({ x: 100, y: 100 })
    expect(nodes[2].position).toEqual({ x: 100, y: 250 })
  })

  it('lays out the whole graph when nothing has a position', () => {
    const nodes = [
      { id: 'a', type: 'action' },
      { id: 'b', type: 'action' },
    ]
    ensureNodePositions(nodes, [{ id: 'e', from: 'a', to: 'b' }], sizeOf)
    expect(nodes.every((n) => Number.isFinite(n.position?.x))).toBe(true)
  })
})

describe('collapseAllLoops', () => {
  it('collapses loops recursively and leaves other nodes alone', () => {
    const inner = { id: 'l2', type: 'loop', configuration: {} }
    const nodes = [
      { id: 'l1', type: 'loop', configuration: { nodes: [inner] } },
      { id: 'a', type: 'action' },
    ]
    collapseAllLoops(nodes)
    expect(nodes[0].configuration.isLoopExpanded).toBe(false)
    expect(inner.configuration.isLoopExpanded).toBe(false)
    expect(nodes[1].configuration).toBeUndefined()
  })
})

describe('applySmartLayoutToLoops', () => {
  const act = (id) => ({ id, type: 'action', position: { x: 0, y: 0 }, configuration: {} })
  const lp = (id, inner) => ({
    id,
    type: 'loop',
    position: { x: 0, y: 0 },
    configuration: { nodes: inner, connections: [], isLoopExpanded: true },
  })

  it('lays out a loop nested inside another loop', () => {
    // the recursive call used to drop sizeOf, so this threw
    const graph = [lp('A', [lp('B', [act('a1'), act('a2')])])]
    expect(() => H.applySmartLayoutToLoops(graph, sizeOf)).not.toThrow()
  })

  it('lays out a single-level loop', () => {
    expect(() => H.applySmartLayoutToLoops([lp('A', [act('a1')])], sizeOf)).not.toThrow()
  })
})
