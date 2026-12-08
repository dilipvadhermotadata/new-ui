import { describe, it, expect } from 'vitest'

import { buildGraph, focusSet, nodeKey } from '../radial-layout.js'

// Shaped like transformRelation() output in asset-api.js:1046
const rel = (id, extra = {}) => ({
  id: `r${id}`,
  resourceId: id,
  model: 'asset',
  name: `AST-${id}`,
  displayName: `Asset ${id}`,
  relation: 'Depends On',
  colourCode: '#f00',
  assetIconName: 'laptopIcon',
  ...extra,
})

const source = { resourceId: 1, model: 'asset', name: 'AST-001', displayName: 'Centre' }

const tree = [rel(2, { children: [rel(5), rel(6)] }), rel(3), rel(4, { arrowInward: true })]

const build = (expanded = []) => buildGraph({ source, tree, expandedIds: new Set(expanded) })

describe('radial-layout / buildGraph', () => {
  it('carries display id, type name and relation into node data for the hover card', () => {
    const { nodes } = buildGraph({
      source,
      tree: [rel(2, { assetTypeName: 'Windows Desktop' })],
      expandedIds: new Set(),
    })
    const node = nodes.find((n) => n.id === 'asset:2')
    expect(node.data).toMatchObject({
      displayId: 'AST-2',
      typeName: 'Windows Desktop',
      relation: 'Depends On',
    })
  })

  it('emits the centre plus one node per top-level relation when nothing is expanded', () => {
    const { nodes } = build()
    expect(nodes).toHaveLength(4)
  })

  it('pushes an expanded node further out than its collapsed siblings', () => {
    const { nodes } = build(['asset:2'])
    const dist = (id) => {
      const n = nodes.find((x) => x.id === id)
      return Math.hypot(n.position.x, n.position.y)
    }
    // Its own ring has to clear the collapsed ring, not overlap it.
    expect(dist('asset:2')).toBeGreaterThan(dist('asset:3') + 190)
    expect(dist('asset:3')).toBeCloseTo(dist('asset:4'))
  })

  it('marks the centre node and places it at the origin', () => {
    const { nodes, centreId } = build()
    const centre = nodes.find((n) => n.id === centreId)
    expect(centre.data.isCentre).toBe(true)
    expect(centre.position).toEqual({ x: 0, y: 0 })
  })

  it('keys nodes by model:resourceId so repeated relationships collapse to one node', () => {
    expect(nodeKey(rel(7))).toBe('asset:7')
  })

  it('badges a node with its child count', () => {
    const { nodes } = build()
    expect(nodes.find((n) => n.id === 'asset:2').data.count).toBe(2)
  })

  it('reports zero children for a leaf', () => {
    const { nodes } = build()
    expect(nodes.find((n) => n.id === 'asset:3').data.count).toBe(0)
  })

  it('reveals children only once the parent is expanded', () => {
    expect(build().nodes.map((n) => n.id)).not.toContain('asset:5')
    expect(build(['asset:2']).nodes.map((n) => n.id)).toContain('asset:5')
  })

  it('adds one edge per revealed child', () => {
    expect(build().edges).toHaveLength(3)
    expect(build(['asset:2']).edges).toHaveLength(5)
  })

  it('flags the expanded node so the badge can render a collapse affordance', () => {
    const { nodes } = build(['asset:2'])
    expect(nodes.find((n) => n.id === 'asset:2').data.expanded).toBe(true)
  })

  it('carries the relation name onto the edge label', () => {
    expect(build().edges[0].label).toBe('Depends On')
  })

  it('reverses source/target when arrowInward is set', () => {
    const { edges, centreId } = build()
    const inward = edges.find((e) => e.data.to === 'asset:4')
    expect(inward.source).toBe('asset:4')
    expect(inward.target).toBe(centreId)
  })

  it('places children away from the origin', () => {
    const { nodes } = build()
    const child = nodes.find((n) => n.id === 'asset:2')
    expect(Math.hypot(child.position.x, child.position.y)).toBeGreaterThan(100)
  })

  it('does not duplicate a node that appears under two parents', () => {
    const shared = rel(9)
    const g = buildGraph({
      source,
      tree: [rel(2, { children: [shared] }), rel(3, { children: [shared] })],
      expandedIds: new Set(['asset:2', 'asset:3']),
    })
    expect(g.nodes.filter((n) => n.id === 'asset:9')).toHaveLength(1)
    expect(g.edges.filter((e) => e.data.to === 'asset:9')).toHaveLength(2)
  })

  it('terminates on an Impacts / Impacted By cycle back to the centre', () => {
    const cyclic = { ...rel(2), children: [] }
    cyclic.children.push(cyclic)
    expect(() =>
      buildGraph({ source, tree: [cyclic], expandedIds: new Set(['asset:2']) })
    ).not.toThrow()
  })

  it('survives an empty tree', () => {
    const { nodes, edges } = buildGraph({ source, tree: [], expandedIds: new Set() })
    expect(nodes).toHaveLength(1)
    expect(edges).toHaveLength(0)
  })

  it('survives a null tree', () => {
    expect(() => buildGraph({ source, tree: null, expandedIds: new Set() })).not.toThrow()
  })
})

describe('radial-layout / focusSet', () => {
  it('returns null when nothing is hovered, so nothing dims', () => {
    const { edges, centreId } = build()
    expect(focusSet(edges, null)).toBeNull()
  })

  it('keeps the hovered node and the centre', () => {
    const { edges, centreId } = build()
    const keep = focusSet(edges, 'asset:2')
    expect(keep.has('asset:2')).toBe(true)
    expect(keep.has(centreId)).toBe(true)
  })

  it('excludes unrelated siblings so they dim', () => {
    const { edges, centreId } = build()
    expect(focusSet(edges, 'asset:2').has('asset:3')).toBe(false)
  })

  it('keeps only the immediate parent of a nested node, not the whole chain', () => {
    const { edges, centreId } = build(['asset:2'])
    const keep = focusSet(edges, 'asset:5')
    expect(keep.has('asset:5')).toBe(true)
    expect(keep.has('asset:2')).toBe(true)
    // the grandparent dims — matches the reference graph
    expect(keep.has(centreId)).toBe(false)
  })

  it('keeps the direct children of the hovered node', () => {
    const { edges } = build(['asset:2'])
    const keep = focusSet(edges, 'asset:2')
    expect(keep.has('asset:5')).toBe(true)
    expect(keep.has('asset:6')).toBe(true)
  })
})

describe('radial-layout / force relaxation', () => {
  const FORCE = { nodeDistance: 20, repulsion: 1, gravity: 0.22 }
  const buildWith = (force, rels = tree) =>
    buildGraph({ source, tree: rels, expandedIds: new Set(), force })
  const radius = (g) => {
    const sats = g.nodes.filter((n) => !n.data.isCentre)
    return sats.reduce((a, n) => a + Math.hypot(n.position.x, n.position.y), 0) / sats.length
  }

  it('is skipped entirely when no force config is passed', () => {
    expect(buildWith(undefined).nodes).toEqual(
      buildGraph({ source, tree, expandedIds: new Set() }).nodes
    )
  })

  it('is deterministic — same input, identical output', () => {
    expect(buildWith(FORCE).nodes).toEqual(buildWith(FORCE).nodes)
  })

  it('keeps the centre pinned at the origin', () => {
    const { nodes, centreId } = buildWith({ ...FORCE, repulsion: 5, gravity: 0.9 })
    expect(nodes.find((n) => n.id === centreId).position).toEqual({ x: 0, y: 0 })
  })

  it('stays close to the approved radial look at the defaults', () => {
    const seed = buildWith(undefined).nodes
    const relaxed = buildWith(FORCE).nodes
    relaxed.forEach((n, i) => {
      const d = Math.hypot(n.position.x - seed[i].position.x, n.position.y - seed[i].position.y)
      expect(d).toBeLessThan(60)
    })
  })

  it('a larger node distance spreads the ring outward', () => {
    expect(radius(buildWith({ ...FORCE, nodeDistance: 200 }))).toBeGreaterThan(
      radius(buildWith(FORCE)) + 100
    )
  })

  it('stronger gravity compacts the layout', () => {
    expect(radius(buildWith({ ...FORCE, gravity: 0.9 }))).toBeLessThan(
      radius(buildWith({ ...FORCE, gravity: 0.02 }))
    )
  })

  it('stronger repulsion increases the tightest sibling spacing on a crowded ring', () => {
    const crowded = Array.from({ length: 12 }, (_, i) => rel(100 + i))
    const minGap = (g) => {
      const sats = g.nodes.filter((n) => !n.data.isCentre)
      let min = Infinity
      for (let i = 0; i < sats.length; i++)
        for (let j = i + 1; j < sats.length; j++)
          min = Math.min(
            min,
            Math.hypot(
              sats[i].position.x - sats[j].position.x,
              sats[i].position.y - sats[j].position.y
            )
          )
      return min
    }
    expect(minGap(buildWith({ ...FORCE, repulsion: 5 }, crowded))).toBeGreaterThan(
      minGap(buildWith({ ...FORCE, repulsion: 0 }, crowded))
    )
  })

  it('never touches tree mode', () => {
    const treeArgs = { source, tree, expandedIds: new Set(), layout: 'tree' }
    expect(buildGraph({ ...treeArgs, force: FORCE }).nodes).toEqual(buildGraph(treeArgs).nodes)
  })
})

describe('buildGraph tree layout', () => {
  const centre = { id: 1, model: 'asset', name: 'centre' }
  const rel = (id, children = []) => ({
    id,
    resourceId: id,
    model: 'asset',
    name: `n${id}`,
    children,
  })
  const build = (tree, expanded = []) =>
    buildGraph({ source: centre, tree, expandedIds: new Set(expanded), layout: 'tree' })
  const xOf = (graph, id) => graph.nodes.find((n) => n.id === `asset:${id}`).position.x
  const yOf = (graph, id) => graph.nodes.find((n) => n.id === `asset:${id}`).position.y

  it('spreads leaves over consecutive columns, centred under the centre node', () => {
    const graph = build([rel(2), rel(3), rel(4)])
    expect([2, 3, 4].map((id) => xOf(graph, id))).toEqual([-190, 0, 190])
    expect([2, 3, 4].map((id) => yOf(graph, id))).toEqual([200, 200, 200])
  })

  it('centres a parent over its first and last drawn child', () => {
    const graph = build([rel(2, [rel(5), rel(6), rel(7)]), rel(3)], ['asset:2'])
    expect([5, 6, 7, 3].map((id) => xOf(graph, id))).toEqual([-285, -95, 95, 285])
    expect(xOf(graph, 2)).toBe(-95)
    expect(yOf(graph, 5)).toBe(400)
  })

  it('gives no column to a child that points back at the centre, and draws no edge for it', () => {
    const back = { ...centre, resourceId: undefined, relation: 'Used By' }
    const graph = build([rel(2, [back, rel(5), rel(6)])], ['asset:2'])
    expect([5, 6].map((id) => xOf(graph, id))).toEqual([-95, 95])
    expect(xOf(graph, 2)).toBe(0)
    expect(graph.edges.map((e) => `${e.data.from}>${e.data.to}`)).toEqual([
      'asset:1>asset:2',
      'asset:2>asset:5',
      'asset:2>asset:6',
    ])
  })

  it('keeps the edge to a node already drawn under another parent', () => {
    const graph = build([rel(2, [rel(9)]), rel(3, [rel(9)])], ['asset:2', 'asset:3'])
    expect(graph.nodes.filter((n) => n.id === 'asset:9')).toHaveLength(1)
    expect(graph.edges.some((e) => e.data.from === 'asset:3' && e.data.to === 'asset:9')).toBe(true)
  })

  it('stays as wide as its drawn leaves when every parent shares the same children', () => {
    // Expand-all on real data: many parents, all pointing at one shared pool.
    const pool = Array.from({ length: 25 }, (_, i) => rel(100 + i))
    const parents = Array.from({ length: 6 }, (_, i) => rel(10 + i, pool))
    const graph = build(
      parents,
      [...parents, ...pool].map((r) => `asset:${r.id}`)
    )
    const xs = graph.nodes.map((n) => n.position.x)
    // 25 shared leaves + 5 parents left with nothing new to draw = 30 columns.
    expect(Math.max(...xs) - Math.min(...xs)).toBe(29 * 190)
  })
})
