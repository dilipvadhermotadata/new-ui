// Radial layout + tree flattening for the Vue Flow relationship graph.

const CHILDREN_KEY = 'children'

const RING_RADIUS = 280 // centre -> level 1
const SUB_RADIUS = 190 // an expanded node -> its own children
const NODE_GAP = 90 // clearance between an expanded node's ring and its siblings
const SUB_ARC = Math.PI * 0.9 // sector a child cluster may occupy

const ROW_GAP = 200 // parent -> child row
const COL_GAP = 190 // one leaf column; labels are capped to fit inside it

// Hovered-edge colour; see --relationship-accent in variable.less.
export const EDGE_FOCUS_COLOUR = 'var(--relationship-accent)'

export const NODE_DEFAULT_COLOUR = 'var(--relationship-node-default)'

/** Children sit ~58px apart on the ring, so a crowded ring has to grow. */
const childRing = (n) => Math.max(SUB_RADIUS, n > 2 ? 58 / Math.sin(Math.PI / n) : 0)

export const childrenOf = (node) => node?.[CHILDREN_KEY] || []

export const FORCE_DEFAULTS = { nodeDistance: 20, repulsion: 1, gravity: 0.22 }

// Deterministic relaxation over the seeded positions — same input, same layout.
function applyForces(nodes, edges, centreId, { nodeDistance, repulsion, gravity }) {
  const ITER = 120
  const SEP = 150 // personal space before repulsion engages
  const SEP2 = SEP * SEP
  const STEP_CAP = 12 // px per iteration, keeps high repulsion from oscillating

  // Flat arrays: the O(n²) repulsion pass is hot.
  const n = nodes.length
  const index = new Map()
  const xs = new Float64Array(n)
  const ys = new Float64Array(n)
  const movable = new Uint8Array(n)
  nodes.forEach((node, i) => {
    index.set(node.id, i)
    xs[i] = node.position.x
    ys[i] = node.position.y
    movable[i] = node.id === centreId ? 0 : 1
  })

  const springs = []
  for (const e of edges) {
    const a = index.get(e.data.from)
    const b = index.get(e.data.to)
    if (a === undefined || b === undefined) continue
    const seed = Math.sqrt((xs[b] - xs[a]) ** 2 + (ys[b] - ys[a]) ** 2) || 1
    // At the default distance the seeded radial look is the equilibrium.
    springs.push({ a, b, rest: seed + (nodeDistance - FORCE_DEFAULTS.nodeDistance) * 2 })
  }

  const clamp = (v) => (v > STEP_CAP ? STEP_CAP : v < -STEP_CAP ? -STEP_CAP : v)
  const g = gravity * 0.0015

  for (let it = 0; it < ITER; it++) {
    for (let k = 0; k < springs.length; k++) {
      const { a, b, rest } = springs[k]
      const dx = xs[b] - xs[a]
      const dy = ys[b] - ys[a]
      const d = Math.sqrt(dx * dx + dy * dy) || 1
      const f = ((d - rest) / d) * 0.1
      const mx = clamp(dx * f) / 2
      const my = clamp(dy * f) / 2
      if (movable[a]) {
        xs[a] += mx
        ys[a] += my
      }
      if (movable[b]) {
        xs[b] -= mx
        ys[b] -= my
      }
    }

    // repulsion 0 means the pass cannot move anything — skip the whole O(n²).
    if (repulsion !== 0) {
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dx = xs[j] - xs[i]
          const dy = ys[j] - ys[i]
          const d2 = dx * dx + dy * dy
          if (d2 >= SEP2) continue
          const d = Math.sqrt(d2) || 1
          const f = ((SEP - d) / d) * 0.1 * repulsion
          const mx = clamp(dx * f)
          const my = clamp(dy * f)
          if (movable[i]) {
            xs[i] -= mx
            ys[i] -= my
          }
          if (movable[j]) {
            xs[j] += mx
            ys[j] += my
          }
        }
      }
    }

    // gentle pull to the origin
    for (let i = 0; i < n; i++) {
      if (!movable[i]) continue
      xs[i] -= xs[i] * g
      ys[i] -= ys[i] * g
    }
  }

  return nodes.map((node, i) => ({ ...node, position: { x: xs[i], y: ys[i] } }))
}

/** Stable id — `source` uses .id, relations use .resourceId. */
export const nodeKey = (rel) => `${rel.model}:${rel.resourceId ?? rel.id}`

/** Emit Vue Flow nodes/edges for everything visible under `expandedIds`. */
export function buildGraph({ source, tree, expandedIds, layout = 'radial', force }) {
  const isTree = layout === 'tree'

  const nodes = []
  const edges = []
  const visited = new Set()

  const makeNode = (rel, position, extra) => ({
    id: extra.id,
    type: 'rgNode',
    position,
    data: {
      isTree,
      label: rel?.displayName || rel?.name || '',
      subLabel: rel?.name || '',
      icon: rel?.assetIconName,
      colour: rel?.colourCode,
      model: rel?.model,
      resourceId: rel?.resourceId,
      // Hover card: the server's display id, resolved type name and the
      // relation this node has to its parent.
      displayId: rel?.name || '',
      typeName: rel?.assetTypeName || '',
      relation: rel?.relation || '',
      // Lazy mode: children not fetched yet, so `count` is 0 but the node opens.
      expandable: Boolean(rel?.expandable),
      pending: Boolean(rel?.loading),
      ...extra.data,
    },
  })

  const centreId = source ? nodeKey(source) : 'centre'
  visited.add(centreId)
  nodes.push(
    makeNode(
      source,
      { x: 0, y: 0 },
      {
        id: centreId,
        data: { isCentre: true, count: (tree || []).length, expanded: true },
      }
    )
  )

  const makeEdge = (rel, parentId, id) => ({
    id: `e:${parentId}->${id}:${rel.id}`,
    source: rel.arrowInward ? id : parentId,
    target: rel.arrowInward ? parentId : id,
    type: isTree ? 'smoothstep' : 'swirl',
    ...(isTree ? { pathOptions: { borderRadius: 16 } } : {}),
    label: rel.relation,
    data: { relation: rel.relation, from: parentId, to: id },
  })

  // Tidy tree: leaves take consecutive columns, parents centre over drawn children.
  // A shared node is drawn once; reserving it under every parent grew exponentially.
  const placeTree = (roots) => {
    const placed = []
    let column = 0

    const walk = (rel, parentId, depth, ancestors) => {
      const id = nodeKey(rel)
      if (visited.has(id)) {
        // A link back up its own branch is the parent's edge seen from the
        // other side; drawing it loops a line over the parent.
        if (!ancestors.has(id)) edges.push(makeEdge(rel, parentId, id))
        return null
      }
      visited.add(id)

      const kids = childrenOf(rel).filter(Boolean)
      const isExpanded = expandedIds.has(id)
      const entry = { rel, id, depth, count: kids.length, isExpanded, x: 0 }
      placed.push(entry)
      edges.push(makeEdge(rel, parentId, id))

      const below = new Set(ancestors).add(id)
      const xs = isExpanded
        ? kids.map((kid) => walk(kid, id, depth + 1, below)).filter((x) => x !== null)
        : []
      entry.x = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : column++ * COL_GAP
      return entry.x
    }

    roots.filter(Boolean).forEach((rel) => walk(rel, centreId, 1, new Set([centreId])))

    // Columns run 0..n-1; shift so the block is centred under the centre node.
    const shift = (Math.max(column - 1, 0) * COL_GAP) / 2
    placed.forEach(({ rel, id, depth, count, isExpanded, x }) => {
      nodes.push(
        makeNode(
          rel,
          { x: x - shift, y: depth * ROW_GAP },
          { id, data: { isCentre: false, count, expanded: isExpanded, depth } }
        )
      )
    })
  }

  const place = (rels, parentId, parentPos, baseAngle, spread, radius, depth) => {
    const list = rels.filter(Boolean)
    if (!list.length) return
    const step = list.length === 1 ? 0 : spread / list.length
    const start = baseAngle - spread / 2 + step / 2

    list.forEach((rel, i) => {
      const id = nodeKey(rel)
      const kids = childrenOf(rel)
      const isExpanded = expandedIds.has(id)
      const angle = list.length === 1 ? baseAngle : start + step * i
      // Push expanded nodes out so their child ring clears collapsed siblings.
      const r = radius + (isExpanded && kids.length ? childRing(kids.length) + NODE_GAP : 0)
      const pos = {
        x: parentPos.x + Math.cos(angle) * r,
        y: parentPos.y + Math.sin(angle) * r,
      }

      const isNew = !visited.has(id)
      if (isNew) {
        visited.add(id)
        nodes.push(
          makeNode(rel, pos, {
            id,
            data: { isCentre: false, count: kids.length, expanded: isExpanded, depth },
          })
        )
      }

      // The edge is drawn even for an already-placed node; only placement is skipped.
      edges.push(makeEdge(rel, parentId, id))

      // Descend only on first placement — inverse pairs recurse forever otherwise.
      if (isNew && isExpanded && kids.length) {
        place(kids, id, pos, angle, SUB_ARC, childRing(kids.length), depth + 1)
      }
    })
  }

  if (isTree) placeTree(tree || [])
  else place(tree || [], centreId, { x: 0, y: 0 }, -Math.PI / 2, Math.PI * 2, RING_RADIUS, 1)

  const finalNodes = !isTree && force ? applyForces(nodes, edges, centreId, force) : nodes

  return { nodes: finalNodes, edges, centreId }
}

/** Ids surviving search + filters; null means nothing is filtering. */
export function matchSet(graph, { term = '', models = [], relations = [], activeIssues = false }) {
  const q = term.trim().toLowerCase()
  const modelSet = new Set(models)
  const relSet = new Set(relations)
  if (!q && !modelSet.size && !relSet.size && !activeIssues) return null

  const keep = new Set([graph.centreId])
  graph.nodes.forEach((n) => {
    if (q && (n.data.label || '').toLowerCase().includes(q)) keep.add(n.id)
    if (modelSet.size && modelSet.has(n.data.model)) keep.add(n.id)
    // colourCode is the server's alert flag — set means the node has open issues
    if (activeIssues && n.data.colour) keep.add(n.id)
  })
  if (relSet.size) {
    graph.edges.forEach((e) => {
      if (relSet.has(e.data.relation)) {
        keep.add(e.data.from)
        keep.add(e.data.to)
      }
    })
  }
  return keep
}

/** Hovered node plus its direct parent and children — everything else dims. */
export function focusSet(edges, hoveredId) {
  if (!hoveredId) return null
  const keep = new Set([hoveredId])
  edges.forEach((e) => {
    if (e.data.to === hoveredId) keep.add(e.data.from)
    if (e.data.from === hoveredId) keep.add(e.data.to)
  })
  return keep
}
