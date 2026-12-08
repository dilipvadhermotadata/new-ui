import dagre from 'dagre'
import { NODE_TYPES } from '@constants/workflowTypes'

// Dimension-aware layout for the workflow canvas.
//
// The legacy layout assumed every node was a fixed 240x65 box. The redesigned
// nodes are dynamic (a Branch node grows a row per branch, triggers can be
// "Multiple Triggers", descriptions wrap, etc.), so fixed spacing caused
// vertical/horizontal overlaps. Everything here is driven by REAL node sizes:
// measured dimensions from Vue Flow when available, otherwise a per-type
// estimate so the very first paint (before measurement) is still close.

// Fallback base size — matches the rendered card's minimum footprint.
export const BASE_WIDTH = 240
export const BASE_HEIGHT = 72
// Collapsed loop header footprint (loops are collapsed during top-level layout).
const LOOP_COLLAPSED_WIDTH = 320
const LOOP_COLLAPSED_HEIGHT = 72

const SPLIT_CARD_WIDTH = 380

// Best-effort size estimate from a node's content, used until Vue Flow has
// measured the real DOM node. Intentionally errs slightly large so the
// estimate pass never overlaps; the measured pass then tightens it up.
export function estimateNodeSize(node) {
  if (!node) return { width: BASE_WIDTH, height: BASE_HEIGHT }
  const cfg = node.configuration || {}
  let width = BASE_WIDTH
  let height = BASE_HEIGHT

  switch (node.type) {
    case NODE_TYPES.branch: {
      const rows = (cfg.branches?.length || 0) + (cfg.defaultBranch ? 1 : 0)
      width = Math.max(width, SPLIT_CARD_WIDTH)
      height = Math.max(height, 56 + Math.max(rows, 1) * 40)
      break
    }
    case NODE_TYPES.if_else: {
      // "If" + "Else" rows, each with a condition summary line.
      width = Math.max(width, SPLIT_CARD_WIDTH)
      height = Math.max(height, 132)
      break
    }
    case NODE_TYPES.trigger: {
      const triggers = cfg.triggers?.length || 0
      if (triggers > 1) height = Math.max(height, 56 + triggers * 30)
      break
    }
    case NODE_TYPES.loop: {
      // Top-level layout collapses loops, so the collapsed footprint is the
      // right estimate here; an expanded loop's true size comes from measurement.
      width = LOOP_COLLAPSED_WIDTH
      height = LOOP_COLLAPSED_HEIGHT
      break
    }
    default:
      break
  }

  // Description wraps to extra lines (cap so a long string can't explode the box).
  if (node.description) {
    const extraLines = Math.min(3, Math.ceil(String(node.description).length / 34) - 1)
    if (extraLines > 0) height += extraLines * 16
  }

  return { width, height }
}

// Build a size resolver. `measure(id)` returns Vue Flow's measured
// `{ width, height }` (or null). Falls back to estimateNodeSize.
export function makeSizeOf(measure) {
  return function sizeOf(node) {
    if (measure) {
      const m = measure(node.id)
      if (m && m.width > 0 && m.height > 0) {
        return { width: m.width, height: m.height }
      }
    }
    return estimateNodeSize(node)
  }
}

// Bounding box of a set of positioned nodes (top-left coords + their sizes).
export function boundsOf(nodeList, sizeOf) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  ;(nodeList || []).forEach((n) => {
    const { width, height } = sizeOf(n)
    const x = n.position?.x ?? 0
    const y = n.position?.y ?? 0
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x + width)
    maxY = Math.max(maxY, y + height)
  })
  if (minX === Infinity) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 }
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY }
}

// Lay out a flat graph left-to-right with dagre, sizing each node by `sizeOf`.
// Mutates each node's `position` (converted from dagre's center origin to Vue
// Flow's top-left). Returns the resulting bounding box.
export function layoutGraph(nodeList, connectionList, sizeOf, opts = {}) {
  if (!nodeList || nodeList.length === 0) return boundsOf(nodeList, sizeOf)

  const {
    rankdir = 'LR',
    ranksep = 90, // gap between columns (dagre adds each node's width on top)
    nodesep = 48, // gap between stacked rows
    marginx = 100,
    marginy = 100,
    // A labeled split (Branch / If-Else / Wait / Merge) renders a decoration strip
    // between the node and its children: a per-edge label pill ("Branch 1"…) plus a
    // "+" add button. dagre is blind to it unless we give the labeled edge a size, so
    // children would land on top of the strip. Reserving the label's width makes dagre
    // open a horizontal slot for it; the height keeps stacked labels from colliding.
    labelWidth = 150,
    labelHeight = 32,
  } = opts

  const g = new dagre.graphlib.Graph({ multigraph: true })
  g.setGraph({ rankdir, ranksep, nodesep, marginx, marginy })
  g.setDefaultEdgeLabel(() => ({}))

  const ids = new Set()
  nodeList.forEach((n) => {
    const { width, height } = sizeOf(n)
    g.setNode(n.id, { width, height })
    ids.add(n.id)
  })
  ;(connectionList || []).forEach((c, i) => {
    if (ids.has(c.from) && ids.has(c.to)) {
      // Reserve space for the label pill + "+" button only on edges that carry a
      // label (the split outputs); plain sequential edges stay tight.
      const edgeLabel = c.label ? { width: labelWidth, height: labelHeight, labelpos: 'c' } : {}
      g.setEdge(c.from, c.to, edgeLabel, `e${i}`)
    }
  })

  dagre.layout(g)

  nodeList.forEach((n) => {
    const gn = g.node(n.id)
    if (gn) {
      n.position = {
        x: Math.round(gn.x - gn.width / 2),
        y: Math.round(gn.y - gn.height / 2),
      }
    }
  })

  return boundsOf(nodeList, sizeOf)
}

// dagre doesn't guarantee which sibling goes above which. For if/else (and any
// labeled split) the product expects the "true"/first path on top. This nudges
// each split node's labeled children into the canonical vertical order while
// keeping their dagre-assigned X/rows.
export function enforceLabeledOrder(nodeList, connectionList, orderByType) {
  const byId = new Map(nodeList.map((n) => [n.id, n]))
  nodeList.forEach((node) => {
    const order = orderByType[node.type]
    if (!order) return
    const outgoing = (connectionList || []).filter((c) => c.from === node.id)
    if (outgoing.length < 2) return
    // Children that carry a known label, in canonical order.
    const ordered = order
      .map((label) => outgoing.find((c) => (c.label || '').toLowerCase() === label))
      .filter(Boolean)
      .map((c) => byId.get(c.to))
      .filter((n) => n && n.position)
    if (ordered.length < 2) return
    // Sort their current Y values ascending and reassign in canonical order, so
    // the first label always ends up highest on the canvas.
    const ys = ordered.map((n) => n.position.y).sort((a, b) => a - b)
    ordered.forEach((n, i) => {
      n.position.y = ys[i]
    })
  })
}

// ---------------------------------------------------------------------------
// Placement geometry, moved verbatim from the provider. `nodes` is the
// top-level node list and `sizeOf` the measured-or-estimated size resolver.
// ---------------------------------------------------------------------------

export function areasOverlap(area1, area2) {
  return !(
    area1.x + area1.width <= area2.x ||
    area2.x + area2.width <= area1.x ||
    area1.y + area1.height <= area2.y ||
    area2.y + area2.height <= area1.y
  )
}

export function calculateLoopNodeHeight(node) {
  let loopHeight = 65
  if (node.configuration && node.configuration.isLoopExpanded !== false) {
    if (node.configuration.canvasSize) {
      loopHeight = Math.max(360, node.configuration.canvasSize.height + 60)
    } else {
      loopHeight = 360
    }
  }
  return loopHeight
}

export function isPositionAvailable(position, nodeWidth, nodeHeight, nodes, sizeOf) {
  const margin = 20
  const checkArea = {
    x: position.x - margin,
    y: position.y - margin,
    width: nodeWidth + margin * 2,
    height: nodeHeight + margin * 2,
  }

  for (const node of nodes) {
    let nodeArea

    if (node.type === 'loop') {
      const { width: loopW } = sizeOf(node)
      const loopHeight = calculateLoopNodeHeight(node)
      nodeArea = {
        x: node.position.x,
        y: node.position.y - 32.5,
        width: Math.max(320, loopW),
        height: loopHeight + 32.5,
      }
    } else {
      const { width, height } = sizeOf(node)
      nodeArea = {
        x: node.position.x,
        y: node.position.y,
        width,
        height,
      }
    }

    if (areasOverlap(checkArea, nodeArea)) {
      return false
    }
  }

  return true
}

export function findBestAvailablePosition(nodeWidth, nodeHeight, nodes, sizeOf) {
  const canvasW = 50000
  const canvasH = 50000
  const gridSize = 300

  const centerX = canvasW / 2
  const centerY = canvasH / 2
  const searchRadius = 5000

  for (let y = centerY - searchRadius; y < centerY + searchRadius; y += gridSize) {
    for (let x = centerX - searchRadius; x < centerX + searchRadius; x += gridSize) {
      if (x >= 0 && y >= 0 && x < canvasW && y < canvasH) {
        const position = { x, y }
        if (isPositionAvailable(position, nodeWidth, nodeHeight, nodes, sizeOf)) {
          return position
        }
      }
    }
  }

  return { x: centerX, y: centerY }
}

export function calculateSmartPosition(parentLoopNodePosition, nodes, sizeOf) {
  const nodeWidth = 240
  const nodeHeight = 65
  const spacing = 50
  const canvasH = 50000

  const loopNodeWidth = 320
  const parentLoopNode = nodes.find(
    (n) =>
      n.type === 'loop' &&
      n.position.x === parentLoopNodePosition.x &&
      n.position.y === parentLoopNodePosition.y
  )
  const loopNodeHeight = parentLoopNode ? calculateLoopNodeHeight(parentLoopNode) : 65

  const baseX = parentLoopNodePosition.x
  const baseY = parentLoopNodePosition.y

  const loopNodeRight = baseX + loopNodeWidth
  const loopNodeBottom = baseY + loopNodeHeight
  const loopNodeTop = baseY - 32.5 - loopNodeHeight

  const positions = [
    { x: loopNodeRight + spacing, y: baseY - 80 },
    { x: loopNodeRight + spacing, y: baseY - 40 },
    { x: loopNodeRight + spacing, y: baseY },
    { x: loopNodeRight + spacing, y: loopNodeBottom + spacing },
    { x: baseX, y: loopNodeTop - nodeHeight - spacing },
    { x: baseX, y: loopNodeBottom + spacing },
    {
      x: Math.max(0, baseX - nodeWidth - spacing),
      y: loopNodeTop - nodeHeight - spacing,
    },
    { x: Math.max(0, baseX - nodeWidth - spacing), y: baseY },
    {
      x: Math.max(0, baseX - nodeWidth - spacing),
      y: loopNodeBottom + spacing,
    },
    { x: baseX + 600, y: baseY },
    { x: Math.max(0, baseX - 400), y: baseY },
    { x: baseX, y: Math.max(0, baseY - 400) },
    { x: baseX, y: Math.min(canvasH - nodeHeight, baseY + 400) },
  ]

  for (const pos of positions) {
    if (isPositionAvailable(pos, nodeWidth, nodeHeight, nodes, sizeOf)) {
      return pos
    }
  }

  return findBestAvailablePosition(nodeWidth, nodeHeight, nodes, sizeOf)
}

export function calculatePositionAboveLoop(parentLoopNodePosition, nodeType, nodes, sizeOf) {
  const nodeWidth = 240
  const nodeHeight = 65
  const spacing = 50

  const positions = [
    {
      x: parentLoopNodePosition.x + 320 + spacing,
      y: parentLoopNodePosition.y - 80,
    },
    {
      x: parentLoopNodePosition.x + 320 + spacing,
      y: parentLoopNodePosition.y - 40,
    },
    {
      x: parentLoopNodePosition.x + 320 + spacing,
      y: parentLoopNodePosition.y,
    },
    {
      x: parentLoopNodePosition.x + 320 + spacing,
      y: parentLoopNodePosition.y + 50,
    },
    {
      x: parentLoopNodePosition.x + 320 + spacing * 2,
      y: parentLoopNodePosition.y - 60,
    },
    {
      x: parentLoopNodePosition.x + 320 + spacing * 2,
      y: parentLoopNodePosition.y,
    },
    {
      x: parentLoopNodePosition.x + 320 + spacing * 2,
      y: parentLoopNodePosition.y - 100,
    },
    {
      x: parentLoopNodePosition.x + 320 + spacing * 3,
      y: parentLoopNodePosition.y - 80,
    },
  ]

  for (const pos of positions) {
    if (isPositionAvailable(pos, nodeWidth, nodeHeight, nodes, sizeOf)) {
      return pos
    }
  }

  return calculateSmartPosition(parentLoopNodePosition, nodes, sizeOf)
}

export function centerNodesWithLeftMargin(nodeList, sizeOf, zoom) {
  if (!nodeList || nodeList.length === 0) return
  const z = zoom || 1
  const visibleHeight = (window.innerHeight || 800) / z
  const MIN_Y_BUFFER = 200
  const MIN_X_BUFFER = 100

  let minX = Math.min(...nodeList.map((n) => n.position.x))
  let minY = Math.min(...nodeList.map((n) => n.position.y))
  let maxY = Math.max(...nodeList.map((n) => n.position.y + sizeOf(n).height))
  const groupHeight = maxY - minY
  const offsetX = 21 - minX

  const verticalOffset = 80
  let offsetY = Math.round((visibleHeight - groupHeight) / 2 - minY - verticalOffset)

  const finalMinY = minY + offsetY
  const finalMaxY = maxY + offsetY

  if (finalMinY < MIN_Y_BUFFER) {
    offsetY = MIN_Y_BUFFER - minY
  } else if (finalMaxY > visibleHeight - MIN_Y_BUFFER) {
    offsetY = visibleHeight - MIN_Y_BUFFER - maxY
  }

  const finalMinX = minX + offsetX
  let adjustedOffsetX = offsetX
  if (finalMinX < MIN_X_BUFFER) {
    adjustedOffsetX = MIN_X_BUFFER - minX
  }

  nodeList.forEach((n) => {
    n.position.x += adjustedOffsetX
    n.position.y += offsetY

    n.position.x = Math.max(MIN_X_BUFFER, n.position.x)
    n.position.y = Math.max(MIN_Y_BUFFER, n.position.y)
  })
}

export function createSmartLayout(nodeList, connectionList, sizeOf) {
  // Dimension-aware layered layout (dagre). Node sizes come from real measured
  // dimensions (or per-type estimates) so dynamic nodes never overlap. Loops are
  // collapsed before this runs (see applySmartLayoutOnCurrent), so each node here
  // is at its normal footprint.
  layoutGraph(nodeList, connectionList, sizeOf, {
    ranksep: 105,
    nodesep: 48,
    marginx: 100,
    marginy: 100,
  })

  // dagre doesn't fix which sibling sits on top; keep the canonical order
  // (true above false, success above timeout) for labeled splits.
  enforceLabeledOrder(nodeList, connectionList, {
    [NODE_TYPES.if_else]: ['true', 'false'],
    [NODE_TYPES.wait_node]: ['success', 'timeout'],
  })
}

export function createSmartLayoutForLoopInternal(internalNodes, internalConnections, sizeOf) {
  if (!internalNodes || internalNodes.length === 0) return

  // Same dimension-aware dagre layout as the top level, with tighter margins to
  // fit inside the loop's bounding box.
  layoutGraph(internalNodes, internalConnections, sizeOf, {
    ranksep: 105,
    nodesep: 36,
    marginx: 40,
    marginy: 30,
  })

  enforceLabeledOrder(internalNodes, internalConnections, {
    [NODE_TYPES.if_else]: ['true', 'false'],
    [NODE_TYPES.wait_node]: ['success', 'timeout'],
  })
}

export function ensureLoopInternalPositions(nodeList, sizeOf) {
  if (!nodeList || nodeList.length === 0) return

  nodeList.forEach((node) => {
    if (
      node.type === NODE_TYPES.loop &&
      node.configuration &&
      node.configuration.nodes &&
      node.configuration.nodes.length > 0
    ) {
      const internalNodes = node.configuration.nodes
      const internalConnections = node.configuration.connections || []

      const internalNodesWithoutPositions = internalNodes.filter(
        (internalNode) =>
          !internalNode.position ||
          typeof internalNode.position.x === 'undefined' ||
          typeof internalNode.position.y === 'undefined'
      )

      if (internalNodesWithoutPositions.length > 0) {
        createSmartLayoutForLoopInternal(internalNodes, internalConnections, sizeOf)
      }

      ensureLoopInternalPositions(internalNodes, sizeOf)
    }
  })
}

export function ensureNodePositions(nodeList, connectionList, sizeOf) {
  if (!nodeList || nodeList.length === 0) return

  const nodeSpacing = 150
  const defaultStartX = 100
  const defaultStartY = 100

  const nodesWithoutPositions = nodeList.filter(
    (node) =>
      !node.position ||
      typeof node.position.x === 'undefined' ||
      typeof node.position.y === 'undefined'
  )

  if (nodesWithoutPositions.length === 0) {
    ensureLoopInternalPositions(nodeList, sizeOf)
    return
  }

  if (nodesWithoutPositions.length === nodeList.length) {
    createSmartLayout(nodeList, connectionList, sizeOf)
  } else {
    nodesWithoutPositions.forEach((node, index) => {
      node.position = {
        x: defaultStartX,
        y: defaultStartY + index * nodeSpacing,
      }
    })
  }

  ensureLoopInternalPositions(nodeList, sizeOf)
}

export function collapseAllLoops(nodeList) {
  nodeList.forEach((n) => {
    if (n.type !== NODE_TYPES.loop) return
    if (!n.configuration) n.configuration = {}
    n.configuration.isLoopExpanded = false
    // Recurse in case of nested loops
    collapseAllLoops(n.configuration.nodes || [])
  })
}

export function applySmartLayoutToLoops(nodeList, sizeOf) {
  nodeList.forEach((n) => {
    if (n.type !== NODE_TYPES.loop) return
    const innerNodes = n.configuration?.nodes || []
    const innerConnections = n.configuration?.connections || []
    if (innerNodes.length > 0) {
      createSmartLayoutForLoopInternal(innerNodes, innerConnections, sizeOf)
    }
    // Recurse — inner nodes may themselves be loops
    applySmartLayoutToLoops(innerNodes, sizeOf)
  })
}

// Overlap/edge-crossing resolver run after node sizes change. Mutates positions
// in place and returns the ids it moved; the caller owns any state bump.
export function relayoutForSizeChange(nodeList, conns, sizeOf) {
  if (!nodeList || nodeList.length < 2) return []

  const GAP = 40
  const adj = new Map() // from -> [to]
  const parentsOf = new Map() // to -> [from]
  conns.forEach((c) => {
    if (!adj.has(c.from)) adj.set(c.from, [])
    adj.get(c.from).push(c.to)
    if (!parentsOf.has(c.to)) parentsOf.set(c.to, [])
    parentsOf.get(c.to).push(c.from)
  })
  const byId = new Map(nodeList.map((n) => [n.id, n]))

  const movedIds = new Set()

  // ─── Phase A: edge-crossing removal (Sugiyama layer ordering) ───
  // Depth rank = longest path from a root, via bounded edge relaxation.
  const rank = new Map(nodeList.map((n) => [n.id, 0]))
  for (let pass = 0; pass < nodeList.length; pass++) {
    let changed = false
    for (const c of conns) {
      const r = (rank.get(c.from) ?? 0) + 1
      if (rank.has(c.to) && r > rank.get(c.to)) {
        rank.set(c.to, r)
        changed = true
      }
    }
    if (!changed) break
  }
  const ranks = new Map()
  nodeList.forEach((n) => {
    const r = rank.get(n.id) ?? 0
    if (!ranks.has(r)) ranks.set(r, [])
    ranks.get(r).push(n)
  })
  const parentY = (n) => {
    const ps = (parentsOf.get(n.id) || []).map((pid) => byId.get(pid)).filter(Boolean)
    if (!ps.length) return n.position?.y ?? 0
    return ps.reduce((s, p) => s + (p.position?.y ?? 0), 0) / ps.length
  }
  ranks.forEach((group) => {
    if (group.length < 2) return
    // The Y slots currently occupied by this rank (ascending), reassigned so the node
    // whose parent sits highest takes the highest slot — removing the inversion that
    // crossed the edges. Tie-break on current Y to stay stable (no needless moves).
    const slots = group.map((n) => n.position?.y ?? 0).sort((a, b) => a - b)
    const ordered = [...group].sort((a, b) => {
      const d = parentY(a) - parentY(b)
      return d !== 0 ? d : (a.position?.y ?? 0) - (b.position?.y ?? 0)
    })
    ordered.forEach((n, i) => {
      if (n.position && n.position.y !== slots[i]) {
        n.position.y = slots[i]
        movedIds.add(n.id)
      }
    })
  })

  // ─── Phase B: node-overlap removal ───
  // Reachability is graph structure — constant across passes — so compute each
  // node's descendant set ONCE and memoize, instead of a fresh DFS per overlapping
  // pair (which made the whole reflow O(N³)). reaches() is then an O(1) set lookup.
  const descCache = new Map()
  const descendantsOf = (id) => {
    const cached = descCache.get(id)
    if (cached) return cached
    const seen = new Set()
    const stack = [...(adj.get(id) || [])]
    while (stack.length) {
      const cur = stack.pop()
      if (seen.has(cur)) continue
      seen.add(cur)
      for (const nxt of adj.get(cur) || []) if (!seen.has(nxt)) stack.push(nxt)
    }
    descCache.set(id, seen)
    return seen
  }
  const reaches = (fromId, toId) => descendantsOf(fromId).has(toId)
  const directlyConnected = (a, b) => (adj.get(a) || []).includes(b)
  const boxOf = (n) => {
    const { width, height } = sizeOf(n)
    return { x: n.position?.x ?? 0, y: n.position?.y ?? 0, width, height }
  }
  // Vertical breathing room: treat stacked nodes closer than VGAP_MIN as overlapping
  // so near-touching cards (a couple of px apart) still get nudged to a clean gap.
  // Horizontal stays exact — columns are already well separated and we don't want to
  // perturb a node and its right-hand neighbour.
  const VGAP_MIN = 16
  const overlaps = (a, b) =>
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height + VGAP_MIN &&
    b.y < a.y + a.height + VGAP_MIN

  const resolveOverlaps = (list, reachesFn, directlyConnectedFn) => {
    for (let pass = 0; pass < 8; pass++) {
      let changed = false
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const A = list[i]
          const B = list[j]
          const ba = boxOf(A)
          const bb = boxOf(B)
          if (!overlaps(ba, bb)) continue

          let up = null
          let down = null
          let upBox = null
          if (reachesFn(A.id, B.id)) {
            up = A
            down = B
            upBox = ba
          } else if (reachesFn(B.id, A.id)) {
            up = B
            down = A
            upBox = bb
          }

          if (up) {
            // Downstream node belongs to the right of the upstream one.
            const dx = upBox.x + upBox.width + GAP - (down.position?.x ?? 0)
            if (dx > 0 && down.position) {
              down.position.x += dx
              changed = true
              movedIds.add(down.id)
            }
            // Right after a loop, keep the next node centered on the loop's middle
            // so the edge from the loop's right-middle handle stays level.
            if (
              up.type === NODE_TYPES.loop &&
              directlyConnectedFn(up.id, down.id) &&
              down.position
            ) {
              const cy = upBox.y + upBox.height / 2 - sizeOf(down).height / 2
              if (Math.abs((down.position.y ?? 0) - cy) > 1) {
                down.position.y = cy
                changed = true
                movedIds.add(down.id)
              }
            }
          } else {
            // Unrelated / siblings: push the lower node down past the upper one.
            const upper = ba.y <= bb.y ? A : B
            const lower = ba.y <= bb.y ? B : A
            const ub = boxOf(upper)
            const dy = ub.y + ub.height + GAP - (lower.position?.y ?? 0)
            if (dy > 0 && lower.position) {
              lower.position.y += dy
              changed = true
              movedIds.add(lower.id)
            }
          }
        }
      }
      if (!changed) break
    }
  }

  resolveOverlaps(nodeList, reaches, directlyConnected)

  for (const loopNode of nodeList) {
    if (loopNode.type !== NODE_TYPES.loop) continue
    const inner = loopNode.configuration?.nodes || []
    if (inner.length < 2) continue
    const iAdj = new Map()
    ;(loopNode.configuration?.connections || []).forEach((c) => {
      if (!iAdj.has(c.from)) iAdj.set(c.from, [])
      iAdj.get(c.from).push(c.to)
    })
    const iReaches = (fromId, toId) => {
      const seen = new Set()
      const stack = [...(iAdj.get(fromId) || [])]
      while (stack.length) {
        const cur = stack.pop()
        if (cur === toId) return true
        if (seen.has(cur)) continue
        seen.add(cur)
        for (const nx of iAdj.get(cur) || []) stack.push(nx)
      }
      return false
    }
    resolveOverlaps(inner, iReaches, () => false)
  }

  return [...movedIds]
}
