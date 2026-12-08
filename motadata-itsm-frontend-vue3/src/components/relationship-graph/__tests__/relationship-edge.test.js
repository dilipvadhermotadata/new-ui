import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@vue-flow/core', () => ({
  BaseEdge: {
    name: 'BaseEdge',
    props: ['id', 'path', 'markerEnd', 'style', 'label', 'labelX', 'labelY'],
    template: '<path :d="path" />',
  },
}))

import RelationshipEdge from '../relationship-edge.vue'

const BOW = 0.22

const mountEdge = (props = {}) =>
  mount(RelationshipEdge, {
    props: { sourceX: 0, sourceY: 0, targetX: 100, targetY: 0, ...props },
  })

const edgeOf = (w) => w.findComponent({ name: 'BaseEdge' })

const parsePath = (d) => {
  const [, sx, sy, cx, cy, tx, ty] = d
    .match(/^M ([-\d.]+),([-\d.]+) Q ([-\d.]+),([-\d.]+) ([-\d.]+),([-\d.]+)$/)
    .map(Number)
  return { sx, sy, cx, cy, tx, ty }
}

describe('RelationshipEdge', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mountEdge().exists()).toBe(true)
  })

  it('has the expected component name', () => {
    expect(RelationshipEdge.name).toBe('RelationshipSwirlEdge')
  })

  describe('path', () => {
    it('is a single quadratic from source to target', () => {
      const d = edgeOf(mountEdge()).props('path')
      expect(d).toMatch(/^M [-\d.]+,[-\d.]+ Q [-\d.]+,[-\d.]+ [-\d.]+,[-\d.]+$/)
    })

    it('starts at the source and ends at the target', () => {
      const p = parsePath(edgeOf(mountEdge({ sourceX: 10, sourceY: 20 })).props('path'))
      expect([p.sx, p.sy]).toEqual([10, 20])
      expect([p.tx, p.ty]).toEqual([100, 0])
    })

    // The control point is the midpoint pushed perpendicular by BOW — that
    // offset is what reads as the swirl.
    it('offsets the control point perpendicular to the edge', () => {
      const p = parsePath(edgeOf(mountEdge()).props('path'))
      expect(p.cx).toBe(50) // midpoint x, dy is 0 so no x offset
      expect(p.cy).toBe(BOW * 100) // midpoint y plus BOW * dx
    })

    it('offsets on the other axis for a vertical edge', () => {
      const w = mountEdge({ targetX: 0, targetY: 100 })
      const p = parsePath(edgeOf(w).props('path'))
      expect(p.cx).toBe(-BOW * 100)
      expect(p.cy).toBe(50)
    })

    // Every edge must bow the same rotational direction, or the graph reads as
    // a tangle rather than a swirl.
    it('bows the same way when source and target are swapped', () => {
      const forward = parsePath(edgeOf(mountEdge()).props('path'))
      const reverse = parsePath(
        edgeOf(mountEdge({ sourceX: 100, sourceY: 0, targetX: 0, targetY: 0 })).props('path')
      )
      expect(Math.sign(forward.cy - 0)).toBe(1)
      expect(Math.sign(reverse.cy - 0)).toBe(-1)
    })

    it('collapses to a point when source and target coincide', () => {
      const w = mountEdge({ sourceX: 5, sourceY: 5, targetX: 5, targetY: 5 })
      const p = parsePath(edgeOf(w).props('path'))
      expect([p.cx, p.cy]).toEqual([5, 5])
    })

    it('handles negative coordinates', () => {
      const w = mountEdge({ sourceX: -100, sourceY: -50, targetX: -20, targetY: -50 })
      const p = parsePath(edgeOf(w).props('path'))
      expect([p.sx, p.sy]).toEqual([-100, -50])
      expect([p.tx, p.ty]).toEqual([-20, -50])
    })
  })

  describe('label position', () => {
    // t = 0.5 on the quadratic, so the label rides the arc rather than the
    // straight chord between the nodes.
    it('sits on the curve, not on the chord', () => {
      const w = mountEdge()
      const edge = edgeOf(w)
      expect(edge.props('labelX')).toBe(50)
      expect(edge.props('labelY')).toBe(0.25 * 0 + 0.5 * BOW * 100 + 0.25 * 0)
      expect(edge.props('labelY')).not.toBe(0) // the chord midpoint
    })

    it('tracks the midpoint for a straight horizontal edge', () => {
      const edge = edgeOf(mountEdge({ sourceX: 0, sourceY: 40, targetX: 80, targetY: 40 }))
      expect(edge.props('labelX')).toBe(40)
    })

    it('recomputes when the endpoints move', async () => {
      const w = mountEdge()
      const before = edgeOf(w).props('labelX')
      await w.setProps({ targetX: 200 })
      expect(edgeOf(w).props('labelX')).not.toBe(before)
    })
  })

  describe('passthrough', () => {
    it('forwards id, marker and style to the base edge', () => {
      const style = { stroke: 'var(--relationship-accent)' }
      const edge = edgeOf(mountEdge({ id: 'e:1', markerEnd: 'url(#arrow)', style }))
      expect(edge.props('id')).toBe('e:1')
      expect(edge.props('markerEnd')).toBe('url(#arrow)')
      expect(edge.props('style')).toEqual(style)
    })

    it('forwards a string label', () => {
      expect(edgeOf(mountEdge({ label: 'Depends On' })).props('label')).toBe('Depends On')
    })

    it('leaves the label undefined when none was given', () => {
      expect(edgeOf(mountEdge()).props('label')).toBeUndefined()
    })
  })
})
