import { describe, it, expect, vi } from 'vitest'

// flatten.js pulls MarkerType from @vue-flow/core, which drags in the whole runtime.
// These are pure functions — stub the one constant they use.
vi.mock('@vue-flow/core', () => ({
  MarkerType: { ArrowClosed: 'arrowclosed' },
}))

import { flattenNodes, flattenEdges } from '../flatten'

const node = (id, type, extra = {}) => ({ id, type, position: { x: 0, y: 0 }, ...extra })
const conn = (id, from, to, extra = {}) => ({ id, from, to, ...extra })

// Finds the flattened edge for a given connection id.
const edgeOf = (edges, id) => edges.find((e) => e.id === id)

describe('flattenNodes', () => {
  it('maps a root node to a custom Vue Flow node carrying the original as data', () => {
    const n = node('n1', 'action')
    const [flat] = flattenNodes([n])

    expect(flat).toMatchObject({ id: 'n1', type: 'custom', zIndex: 0, data: n })
    expect(flat.parentNode).toBeUndefined()
    expect(flat.extent).toBeUndefined()
  })

  it('returns an empty list for no nodes', () => {
    expect(flattenNodes([])).toEqual([])
  })

  it('defaults a missing position to the origin', () => {
    const [flat] = flattenNodes([{ id: 'n1', type: 'action' }])
    expect(flat.position).toEqual({ x: 0, y: 0 })
  })

  it('marks the trigger non-deletable and every other node deletable', () => {
    const flat = flattenNodes([node('t', 'trigger'), node('a', 'action')])
    expect(flat.find((n) => n.id === 't').deletable).toBe(false)
    expect(flat.find((n) => n.id === 'a').deletable).toBe(true)
  })

  it('types a loop node as loop', () => {
    const [flat] = flattenNodes([node('l1', 'loop')])
    expect(flat.type).toBe('loop')
  })

  describe('loop children', () => {
    const loopWith = (inner, isLoopExpanded) =>
      node('l1', 'loop', { configuration: { isLoopExpanded, nodes: inner } })

    it('extracts inner nodes, parenting and constraining them to the loop', () => {
      const inner = node('i1', 'action', { position: { x: 100, y: 200 } })
      const flat = flattenNodes([loopWith([inner], true)])

      expect(flat).toHaveLength(2)
      expect(flat[1]).toMatchObject({
        id: 'i1',
        parentNode: 'l1',
        extent: 'parent',
        // Stacking: loop box 0 < inner edge 5 < inner child 10.
        zIndex: 10,
      })
    })

    it('treats an absent isLoopExpanded as expanded', () => {
      const flat = flattenNodes([
        node('l1', 'loop', { configuration: { nodes: [node('i1', 'action')] } }),
      ])
      expect(flat).toHaveLength(2)
    })

    it('omits inner nodes when the loop is collapsed', () => {
      const flat = flattenNodes([loopWith([node('i1', 'action')], false)])
      expect(flat).toHaveLength(1)
      expect(flat[0].id).toBe('l1')
    })

    it('offsets inner nodes so the topmost type-pill clears the loop header', () => {
      // minX 0 < 24 → +24; minY 0 < 80 → +80.
      const inner = node('i1', 'action', { position: { x: 0, y: 0 } })
      const flat = flattenNodes([loopWith([inner], true)])
      expect(flat[1].position).toEqual({ x: 24, y: 80 })
    })

    it('shifts the whole inner group by the same offset, preserving relative layout', () => {
      const flat = flattenNodes([
        loopWith(
          [
            node('i1', 'action', { position: { x: 10, y: 30 } }),
            node('i2', 'action', { position: { x: 60, y: 130 } }),
          ],
          true
        ),
      ])
      // min is (10, 30) → offset (+14, +50); both nodes move by that same delta.
      expect(flat[1].position).toEqual({ x: 24, y: 80 })
      expect(flat[2].position).toEqual({ x: 74, y: 180 })
    })

    it('leaves inner nodes already clear of the header untouched', () => {
      const inner = node('i1', 'action', { position: { x: 50, y: 100 } })
      const flat = flattenNodes([loopWith([inner], true)])
      expect(flat[1].position).toEqual({ x: 50, y: 100 })
    })

    it('ignores a loop with no inner nodes', () => {
      expect(flattenNodes([node('l1', 'loop', { configuration: {} })])).toHaveLength(1)
    })
  })
})

describe('flattenEdges', () => {
  it('maps a connection to a custom edge carrying the original as data', () => {
    const c = conn('c1', 'a', 'b')
    const [edge] = flattenEdges([node('a', 'action'), node('b', 'action')], [c])

    expect(edge).toMatchObject({
      id: 'c1',
      source: 'a',
      target: 'b',
      type: 'custom',
      label: '',
      markerEnd: 'arrowclosed',
      zIndex: 0,
      data: c,
    })
  })

  it('returns an empty list when there are no connections', () => {
    expect(flattenEdges([node('a', 'action')], [])).toEqual([])
    expect(flattenEdges([node('a', 'action')], null)).toEqual([])
  })

  describe('sourceHandle — per-path ports', () => {
    // The fix: branch ports are keyed on the unique branchId, because descriptions can
    // be blank or duplicated and would otherwise collapse every port onto one id.
    it('anchors a branch edge to its branchId, not its label', () => {
      const edges = flattenEdges(
        [node('b1', 'branch'), node('x', 'action')],
        [conn('c1', 'b1', 'x', { label: 'Some Branch', branchId: 'br-123' })]
      )
      expect(edgeOf(edges, 'c1').sourceHandle).toBe('br-123')
    })

    it('anchors an UNNAMED branch edge to its branchId', () => {
      // The exact case the fix targets: no label at all, so a label-keyed port would
      // have been dropped entirely (perPath false → no sourceHandle).
      const edges = flattenEdges(
        [node('b1', 'branch'), node('x', 'action')],
        [conn('c1', 'b1', 'x', { branchId: 'br-123' })]
      )
      expect(edgeOf(edges, 'c1').sourceHandle).toBe('br-123')
    })

    it('keeps the Default sentinel as the default branch port id', () => {
      const edges = flattenEdges(
        [node('b1', 'branch'), node('x', 'action')],
        [conn('c1', 'b1', 'x', { label: 'Default', branchId: 'br-default' })]
      )
      expect(edgeOf(edges, 'c1').sourceHandle).toBe('Default')
    })

    it('falls back to the label for a branch connection with no branchId', () => {
      const edges = flattenEdges(
        [node('b1', 'branch'), node('x', 'action')],
        [conn('c1', 'b1', 'x', { label: 'Legacy Branch' })]
      )
      expect(edgeOf(edges, 'c1').sourceHandle).toBe('Legacy Branch')
    })

    it('drops the port for an unnamed branch with no branchId at all', () => {
      const edges = flattenEdges(
        [node('b1', 'branch'), node('x', 'action')],
        [conn('c1', 'b1', 'x')]
      )
      expect(edgeOf(edges, 'c1').sourceHandle).toBeUndefined()
    })

    it.each(['if_else', 'merge', 'wait_node'])(
      'keys a %s edge on its label, not a branchId',
      (srcType) => {
        const edges = flattenEdges(
          [node('s1', srcType), node('x', 'action')],
          [conn('c1', 's1', 'x', { label: 'true', branchId: 'br-999' })]
        )
        expect(edgeOf(edges, 'c1').sourceHandle).toBe('true')
      }
    )

    it('drops the port for a labelless if_else edge', () => {
      // Non-branch multi-path sources still need a label to pick their port.
      const edges = flattenEdges(
        [node('s1', 'if_else'), node('x', 'action')],
        [conn('c1', 's1', 'x', { branchId: 'br-999' })]
      )
      expect(edgeOf(edges, 'c1').sourceHandle).toBeUndefined()
    })

    it('leaves a single-handle source on the default handle', () => {
      const edges = flattenEdges(
        [node('a', 'action'), node('x', 'action')],
        [conn('c1', 'a', 'x', { label: 'ignored', branchId: 'br-1' })]
      )
      expect(edgeOf(edges, 'c1').sourceHandle).toBeUndefined()
    })

    it('drops the port when the source node is unknown', () => {
      const edges = flattenEdges([node('x', 'action')], [conn('c1', 'ghost', 'x', { label: 'l' })])
      expect(edgeOf(edges, 'c1').sourceHandle).toBeUndefined()
    })
  })

  describe('targetHandle — merge inputs', () => {
    // Merge renders one target dot per incoming connection so the inputs fan out to
    // distinct rows; each edge must anchor to its own dot.
    it('anchors each incoming merge edge to its own input dot', () => {
      const edges = flattenEdges(
        [node('a', 'action'), node('b', 'action'), node('m', 'merge')],
        [conn('c1', 'a', 'm'), conn('c2', 'b', 'm')]
      )
      expect(edgeOf(edges, 'c1').targetHandle).toBe('input-c1')
      expect(edgeOf(edges, 'c2').targetHandle).toBe('input-c2')
    })

    it('leaves a non-merge target on the shared default handle', () => {
      const edges = flattenEdges([node('a', 'action'), node('b', 'action')], [conn('c1', 'a', 'b')])
      expect(edgeOf(edges, 'c1').targetHandle).toBeUndefined()
    })

    it('sets both handles when a branch feeds a merge', () => {
      const edges = flattenEdges(
        [node('b1', 'branch'), node('m', 'merge')],
        [conn('c1', 'b1', 'm', { branchId: 'br-1' })]
      )
      expect(edgeOf(edges, 'c1')).toMatchObject({
        sourceHandle: 'br-1',
        targetHandle: 'input-c1',
      })
    })
  })

  describe('loop-inner connections', () => {
    const loop = (nodes, connections) =>
      node('l1', 'loop', { configuration: { nodes, connections } })

    it('leaves inner edges without a static zIndex so Vue Flow derives it from the child nodes', () => {
      const edges = flattenEdges(
        [loop([node('i1', 'action'), node('i2', 'action')], [conn('ic1', 'i1', 'i2')])],
        []
      )
      expect(edges).toHaveLength(1)
      expect('zIndex' in edges[0]).toBe(false)
    })

    it('resolves inner per-path ports against the loop’s own node list', () => {
      const edges = flattenEdges(
        [
          loop(
            [node('ib', 'branch'), node('i2', 'action')],
            [conn('ic1', 'ib', 'i2', { branchId: 'br-inner' })]
          ),
        ],
        []
      )
      expect(edgeOf(edges, 'ic1').sourceHandle).toBe('br-inner')
    })

    it('emits root and inner edges together at their own depths', () => {
      const edges = flattenEdges(
        [
          node('a', 'action'),
          loop([node('i1', 'action'), node('i2', 'action')], [conn('ic1', 'i1', 'i2')]),
        ],
        [conn('c1', 'a', 'l1')]
      )
      expect(edgeOf(edges, 'c1').zIndex).toBe(0)
      expect('zIndex' in edgeOf(edges, 'ic1')).toBe(false)
    })

    it('ignores a loop with no inner connections', () => {
      expect(flattenEdges([node('l1', 'loop', { configuration: {} })], [])).toEqual([])
    })
  })
})
