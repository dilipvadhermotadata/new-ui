import { describe, it, expect, vi } from 'vitest'
import { NODE_TYPES } from '@constants/workflowTypes'
import {
  BASE_WIDTH,
  BASE_HEIGHT,
  estimateNodeSize,
  makeSizeOf,
  boundsOf,
  layoutGraph,
  enforceLabeledOrder,
} from '../layout'

// Fixed size function for deterministic layout assertions (independent of estimates).
const fixedSize = () => ({ width: 200, height: 80 })

describe('layout helpers', () => {
  describe('estimateNodeSize', () => {
    it('returns the base footprint for a null node', () => {
      expect(estimateNodeSize(null)).toEqual({ width: BASE_WIDTH, height: BASE_HEIGHT })
    })

    it('returns the base footprint for a plain action node', () => {
      expect(estimateNodeSize({ type: NODE_TYPES.action })).toEqual({
        width: BASE_WIDTH,
        height: BASE_HEIGHT,
      })
    })

    it('grows a branch node by one row per branch + default', () => {
      const node = {
        type: NODE_TYPES.branch,
        configuration: { branches: [{}, {}, {}], defaultBranch: {} },
      }
      // 56 + (3 branches + 1 default) * 40 = 216
      expect(estimateNodeSize(node).height).toBe(216)
      // Branch/If-Else render a wide card (SPLIT_CARD_WIDTH), not BASE_WIDTH.
      expect(estimateNodeSize(node).width).toBe(380)
    })

    it('uses at least one row for an empty branch node', () => {
      const node = { type: NODE_TYPES.branch, configuration: {} }
      // rows -> max(0, 1) = 1 -> 56 + 40 = 96
      expect(estimateNodeSize(node).height).toBe(96)
    })

    it('gives an if/else node its two-row minimum height', () => {
      expect(estimateNodeSize({ type: NODE_TYPES.if_else }).height).toBe(132)
    })

    it('grows a trigger node only when it has multiple triggers', () => {
      expect(
        estimateNodeSize({ type: NODE_TYPES.trigger, configuration: { triggers: [{}] } }).height
      ).toBe(BASE_HEIGHT)
      // 56 + 3 * 30 = 146
      expect(
        estimateNodeSize({ type: NODE_TYPES.trigger, configuration: { triggers: [{}, {}, {}] } })
          .height
      ).toBe(146)
    })

    it('uses the collapsed footprint for a loop node', () => {
      expect(estimateNodeSize({ type: NODE_TYPES.loop })).toEqual({ width: 320, height: 72 })
    })

    it('adds height for a wrapping description (capped at 3 extra lines)', () => {
      const short = { type: NODE_TYPES.action, description: 'x' }
      expect(estimateNodeSize(short).height).toBe(BASE_HEIGHT)

      // 80 chars -> ceil(80/34) - 1 = 2 extra lines -> +32
      const long = { type: NODE_TYPES.action, description: 'a'.repeat(80) }
      expect(estimateNodeSize(long).height).toBe(BASE_HEIGHT + 32)

      // Very long -> capped at 3 extra lines -> +48
      const huge = { type: NODE_TYPES.action, description: 'a'.repeat(500) }
      expect(estimateNodeSize(huge).height).toBe(BASE_HEIGHT + 48)
    })
  })

  describe('makeSizeOf', () => {
    it('returns the measured size when the measurer has one', () => {
      const measure = vi.fn(() => ({ width: 333, height: 111 }))
      const sizeOf = makeSizeOf(measure)
      expect(sizeOf({ id: 'a', type: NODE_TYPES.action })).toEqual({ width: 333, height: 111 })
      expect(measure).toHaveBeenCalledWith('a')
    })

    it('falls back to the estimate when the measurer returns null', () => {
      const sizeOf = makeSizeOf(vi.fn(() => null))
      // if_else falls back to the wide split-card estimate (SPLIT_CARD_WIDTH).
      expect(sizeOf({ type: NODE_TYPES.if_else })).toEqual({ width: 380, height: 132 })
    })

    it('falls back to the estimate for a zero-size measurement', () => {
      const sizeOf = makeSizeOf(vi.fn(() => ({ width: 0, height: 0 })))
      expect(sizeOf({ type: NODE_TYPES.action })).toEqual({
        width: BASE_WIDTH,
        height: BASE_HEIGHT,
      })
    })

    it('falls back to the estimate when no measurer is supplied', () => {
      const sizeOf = makeSizeOf(null)
      expect(sizeOf({ type: NODE_TYPES.loop })).toEqual({ width: 320, height: 72 })
    })
  })

  describe('boundsOf', () => {
    it('returns a zero box for no nodes', () => {
      expect(boundsOf([], fixedSize)).toEqual({
        minX: 0,
        minY: 0,
        maxX: 0,
        maxY: 0,
        width: 0,
        height: 0,
      })
    })

    it('computes the bounding box across positioned nodes', () => {
      const nodes = [{ position: { x: 10, y: 20 } }, { position: { x: 100, y: 60 } }]
      // sizes 200x80 each
      expect(boundsOf(nodes, fixedSize)).toEqual({
        minX: 10,
        minY: 20,
        maxX: 300, // 100 + 200
        maxY: 140, // 60 + 80
        width: 290,
        height: 120,
      })
    })
  })

  describe('layoutGraph', () => {
    it('returns a zero box for an empty node list', () => {
      expect(layoutGraph([], [], fixedSize)).toEqual(
        expect.objectContaining({ width: 0, height: 0 })
      )
    })

    it('lays a connected child out to the RIGHT of its parent (LR)', () => {
      const nodes = [
        { id: 'a', position: {} },
        { id: 'b', position: {} },
      ]
      layoutGraph(nodes, [{ from: 'a', to: 'b' }], fixedSize)
      const a = nodes.find((n) => n.id === 'a')
      const b = nodes.find((n) => n.id === 'b')
      expect(a.position.x).toBeTypeOf('number')
      expect(b.position.x).toBeGreaterThan(a.position.x)
    })

    it('reserves extra horizontal space for a LABELED edge (branch/split decoration strip)', () => {
      // Same graph, once with a plain edge and once with a labeled edge. The label
      // reservation should push the child further right on the labeled run.
      const plain = [
        { id: 'a', position: {} },
        { id: 'b', position: {} },
      ]
      layoutGraph(plain, [{ from: 'a', to: 'b' }], fixedSize)
      const plainChildX = plain.find((n) => n.id === 'b').position.x

      const labeled = [
        { id: 'a', position: {} },
        { id: 'b', position: {} },
      ]
      layoutGraph(labeled, [{ from: 'a', to: 'b', label: 'Branch 1' }], fixedSize)
      const labeledChildX = labeled.find((n) => n.id === 'b').position.x

      expect(labeledChildX).toBeGreaterThan(plainChildX)
    })

    it('ignores edges whose endpoints are not in the node list', () => {
      const nodes = [{ id: 'a', position: {} }]
      // Should not throw on a dangling edge target.
      expect(() => layoutGraph(nodes, [{ from: 'a', to: 'ghost' }], fixedSize)).not.toThrow()
      expect(nodes[0].position.x).toBeTypeOf('number')
    })
  })

  describe('enforceLabeledOrder', () => {
    it('reorders labeled children into the canonical order (true above false)', () => {
      const parent = { id: 'p', type: NODE_TYPES.if_else, position: { x: 0, y: 0 } }
      // "true" child is currently BELOW the "false" child — inverted.
      const trueChild = { id: 't', position: { x: 300, y: 200 } }
      const falseChild = { id: 'f', position: { x: 300, y: 0 } }
      const nodes = [parent, trueChild, falseChild]
      const conns = [
        { from: 'p', to: 't', label: 'true' },
        { from: 'p', to: 'f', label: 'false' },
      ]

      enforceLabeledOrder(nodes, conns, { [NODE_TYPES.if_else]: ['true', 'false'] })

      // After: true takes the smaller (top) Y, false the larger.
      expect(trueChild.position.y).toBeLessThan(falseChild.position.y)
      expect(trueChild.position.y).toBe(0)
      expect(falseChild.position.y).toBe(200)
    })

    it('leaves a split with a single labeled output untouched', () => {
      const parent = { id: 'p', type: NODE_TYPES.if_else, position: { x: 0, y: 0 } }
      const child = { id: 't', position: { x: 300, y: 120 } }
      const nodes = [parent, child]
      enforceLabeledOrder(nodes, [{ from: 'p', to: 't', label: 'true' }], {
        [NODE_TYPES.if_else]: ['true', 'false'],
      })
      expect(child.position.y).toBe(120)
    })

    it('does nothing for node types without a configured order', () => {
      const parent = { id: 'p', type: NODE_TYPES.action, position: { x: 0, y: 0 } }
      const c1 = { id: 'a', position: { x: 300, y: 100 } }
      const c2 = { id: 'b', position: { x: 300, y: 0 } }
      enforceLabeledOrder(
        [parent, c1, c2],
        [
          { from: 'p', to: 'a', label: 'x' },
          { from: 'p', to: 'b', label: 'y' },
        ],
        { [NODE_TYPES.if_else]: ['true', 'false'] }
      )
      // Action has no configured order — positions unchanged.
      expect(c1.position.y).toBe(100)
      expect(c2.position.y).toBe(0)
    })
  })
})
