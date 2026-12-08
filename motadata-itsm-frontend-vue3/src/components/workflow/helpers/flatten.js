// Flatten the workflow's nested node/connection tree (loops contain inner nodes and
// their own connections) into the flat lists Vue Flow renders. Pure — given the same
// input they return the same output, so the provider's computeds just call these.

// Inner-loop nodes are positioned relative to their loop parent (offset so the
// topmost type-pill clears the 52px loop header) and constrained to it
// (parentNode + extent='parent'). zIndex stacking: loop box 0 < inner child 10
// (inner-loop edges derive their z from the child nodes — see flattenEdges).
import { MarkerType } from '@vue-flow/core'

export function flattenNodes(rootNodes) {
  const flattened = []

  const extract = (nodeList, parentId = undefined) => {
    if (!nodeList) return

    let offsetX = 0
    let offsetY = 0
    if (parentId && nodeList.length) {
      const minX = Math.min(...nodeList.map((n) => n.position?.x ?? 0))
      const minY = Math.min(...nodeList.map((n) => n.position?.y ?? 0))
      offsetX = minX < 24 ? 24 - minX : 0
      // 52px loop header + ~28px for each inner node's type pill that renders
      // above the card, so the topmost pill clears the header instead of
      // poking out of the loop's top border.
      offsetY = minY < 80 ? 80 - minY : 0
    }

    nodeList.forEach((n) => {
      const isLoop = n.type === 'loop'
      const loopExpanded = isLoop && n.configuration?.isLoopExpanded !== false

      const rawPos = n.position || { x: 0, y: 0 }
      const position = parentId
        ? { x: (rawPos.x || 0) + offsetX, y: (rawPos.y || 0) + offsetY }
        : rawPos

      const node = {
        id: n.id,
        type: isLoop ? 'loop' : 'custom',
        position,
        // Stacking order so inner-loop edges are visible (see flattenEdges):
        // loop box = 0  <  inner edge (derived)  <  inner child node = 10.
        zIndex: parentId ? 10 : 0,
        deletable: n.type !== 'trigger',
        data: n,
      }
      if (parentId) {
        node.parentNode = parentId
        // Constrain children to the parent's bounds — prevents dragging an
        // inner node outside its loop.
        node.extent = 'parent'
      }
      flattened.push(node)

      // Only render inner nodes when the loop is EXPANDED
      if (isLoop && loopExpanded && n.configuration && n.configuration.nodes) {
        extract(n.configuration.nodes, n.id)
      }
    })
  }

  extract(rootNodes)
  return flattened
}

// Inner-loop edges get NO static zIndex: with elevate-edges-on-select, Vue Flow
// derives their z from the child nodes, so they track the loop box's +1000
// select-elevation instead of hiding behind it. Top-level edges keep an explicit 0.
// if_else / branch / merge / wait_node render one source Handle PER path (id = the
// path label). Their edges must anchor to the matching per-path handle, so we set
// `sourceHandle` = label for those sources only. Every other node keeps the single
// default handle (sourceHandle undefined) — untouched.
export function flattenEdges(rootNodes, rootConnections) {
  const flattened = []

  const extract = (connList, nodeList, zIndex) => {
    if (!connList) return
    const typeById = {}
    ;(nodeList || []).forEach((n) => {
      typeById[n.id] = n.type
    })
    connList.forEach((c) => {
      const srcType = typeById[c.from]
      const tgtType = typeById[c.to]
      const isMultiPathSrc =
        srcType === 'if_else' ||
        srcType === 'branch' ||
        srcType === 'merge' ||
        srcType === 'wait_node'
      // A branch edge must anchor to its branchId port even when the branch is UNNAMED
      // (blank label) — that's the exact case this fix targets. Other multi-path sources
      // still need a label to pick their port.
      const perPath = isMultiPathSrc && (c.label || (srcType === 'branch' && c.branchId))
      // Branch ports are keyed on the unique branchId (descriptions can be blank/
      // duplicate); the default branch keeps its 'Default' sentinel. Other multi-path
      // sources stay keyed on the label.
      const sourceHandle =
        srcType === 'branch' && c.label !== 'Default' ? c.branchId || c.label : c.label
      flattened.push({
        id: c.id,
        source: c.from,
        target: c.to,
        type: 'custom', // routes to #edge-custom slot (WorkflowEdge → smoothstep path)
        label: c.label || '',
        markerEnd: MarkerType.ArrowClosed,
        ...(perPath ? { sourceHandle } : {}),
        // Merge renders ONE target dot per incoming connection (handle id
        // `input-<connId>`); anchor each edge to its own dot instead of the single
        // shared "default" target so the inputs fan out to distinct rows.
        ...(tgtType === 'merge' ? { targetHandle: `input-${c.id}` } : {}),
        ...(zIndex == null ? {} : { zIndex }),
        data: c,
      })
    })
  }

  extract(rootConnections, rootNodes, 0)

  rootNodes.forEach((n) => {
    if (n.type === 'loop' && n.configuration && n.configuration.connections) {
      extract(n.configuration.connections, n.configuration.nodes || [], null)
    }
  })

  return flattened
}
