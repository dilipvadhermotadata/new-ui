import { NODE_TYPES } from '@constants/workflowTypes'
import { areModulesCompatible, hasArrayOutput } from './module-rules'

// Action categories that carry no module of their own. Such nodes keep the
// relaxed filter and are never module-matched against their source.
export const MODULE_AGNOSTIC_ACTION_CATEGORIES = ['notification', 'plugin', 'api']

export function isModuleAgnosticActionCategory(categoryKey) {
  return MODULE_AGNOSTIC_ACTION_CATEGORIES.includes(categoryKey)
}

const CONTROL_FLOW = [NODE_TYPES.if_else, NODE_TYPES.branch, NODE_TYPES.merge, NODE_TYPES.wait_node]

// Locates the loop a node sits inside (recursively), with its siblings and the
// node's declaration index among them.
function findParentLoopAndSiblings(nodes, targetNodeId) {
  for (const node of nodes) {
    if (node.type === 'loop' && node.configuration && Array.isArray(node.configuration.nodes)) {
      const foundIndex = node.configuration.nodes.findIndex(
        (n) => n.id === targetNodeId || n.nodeIdentifier === targetNodeId
      )
      if (foundIndex !== -1) {
        return {
          parentLoopNode: node,
          siblings: node.configuration.nodes,
          currentIndex: foundIndex,
        }
      }
      const result = findParentLoopAndSiblings(node.configuration.nodes, targetNodeId)
      if (result) return result
    }
  }
  return null
}

// Branch-path scoping inside a loop: a sibling is only a valid source if it is
// a TRUE ancestor of the current node along its own branch path. The loop's
// internal connections encode the path as from/to edges, so walking them
// backwards stays on the same branch and excludes sibling paths (Branch B,
// Default). Flat declaration order (currentIndex) cannot tell paths apart.
function getInnerAncestorIds(loopNode, startKey) {
  const result = new Set()
  const innerNodes = (loopNode.configuration || {}).nodes || []
  const innerConns = (loopNode.configuration || {}).connections || []
  const resolveId = (key) => {
    const n = innerNodes.find((x) => x.id === key || x.nodeIdentifier === key)
    return n ? n.id : key
  }
  const visited = new Set()
  const stack = [resolveId(startKey)]
  while (stack.length) {
    const cur = stack.pop()
    if (visited.has(cur)) continue
    visited.add(cur)
    innerConns
      .filter((c) => c.to === cur)
      .forEach((c) => {
        const fromNode = innerNodes.find((x) => x.id === c.from || x.nodeIdentifier === c.from)
        result.add(fromNode ? fromNode.id : c.from)
        if (fromNode) result.add(fromNode.nodeIdentifier)
        if (!visited.has(c.from)) stack.push(c.from)
      })
  }
  return result
}

/**
 * Keeps only options that are ancestors of the selected node: walks the
 * top-level connections backwards, folds in every branch feeding a merge on
 * that path, and — for a node inside a loop — the loop itself, its ancestors
 * and the earlier siblings.
 */
export function filterToAncestry(formattedList, { selectedNode, connections }, parentAndSiblings) {
  if (!selectedNode || !connections || !formattedList) return []

  const parentMap = connections.reduce((acc, conn) => {
    acc[conn.to] = conn.from
    return acc
  }, {})

  const ancestrySet = new Set()
  let current = selectedNode.id

  while (current) {
    ancestrySet.add(current)
    current = parentMap[current]
  }

  const mergeNodes = new Set()
  connections.forEach((conn) => {
    const incomingConnections = connections.filter((c) => c.to === conn.to)
    if (incomingConnections.length > 1) {
      mergeNodes.add(conn.to)
    }
  })

  const addMergeBranches = () => {
    mergeNodes.forEach((mergeNodeId) => {
      if (ancestrySet.has(mergeNodeId)) {
        const branchNodes = connections.filter((c) => c.to === mergeNodeId).map((c) => c.from)

        branchNodes.forEach((branchNodeId) => {
          let branchCurrent = branchNodeId
          while (branchCurrent) {
            if (!ancestrySet.has(branchCurrent)) {
              ancestrySet.add(branchCurrent)
            }
            branchCurrent = parentMap[branchCurrent]
          }
        })
      }
    })
  }

  addMergeBranches()

  if (parentAndSiblings) {
    const { parentLoopNode, siblings, currentIndex } = parentAndSiblings

    ancestrySet.add(parentLoopNode.nodeIdentifier)
    ancestrySet.add(parentLoopNode.id)
    let loopCurrent = parentLoopNode.id
    while (loopCurrent) {
      ancestrySet.add(loopCurrent)
      loopCurrent = parentMap[loopCurrent]
    }

    addMergeBranches()

    for (let i = 0; i < currentIndex; i++) {
      const sibling = siblings[i]
      ancestrySet.add(sibling.nodeIdentifier)
      ancestrySet.add(sibling.id)
    }
  }

  return formattedList.filter((item) => ancestrySet.has(item.key))
}

/**
 * The Reference Node dropdown: which upstream nodes the given node may read a
 * record from. Pure — every input is passed in.
 *
 * @param {object} args
 * @param {object} args.node the node being configured
 * @param {object[]} args.nodes top-level canvas nodes (loops carry their inner graph)
 * @param {object[]} args.connections top-level connections
 * @param {object} args.selectedNode the canvas's selected node, start of the ancestry walk
 * @param {{text:string,key:string}[]} args.baseOptions every candidate option
 * @param {string} [args.workflowType] 'periodic' excludes the trigger (no triggering record)
 */
export function referenceNodeOptions({
  node,
  nodes = [],
  connections,
  selectedNode,
  baseOptions = [],
  workflowType,
}) {
  const currentModuleName = node.moduleName || (node.configuration && node.configuration.assetModel)

  // A source node's module must line up with the current node's module. Request
  // and Service Catalog are cross-compatible; everything else must match exactly.
  const isCompatibleModule = (moduleName) => areModulesCompatible(moduleName, currentModuleName)

  // A node qualifies as a same-module source if any of its module-bearing fields
  // is compatible with the current node's module.
  const nodeMatchesModule = (n) =>
    isCompatibleModule(n.moduleName) ||
    isCompatibleModule((n.configuration || {}).assetModel) ||
    isCompatibleModule((n.output || {}).model) ||
    isCompatibleModule((n.output || {}).assetModel)

  // True when the current node carries no module of its own (control-flow nodes,
  // or notification/plugin/api actions). Such nodes keep the relaxed filter and
  // are NOT module-filtered. Note: merely being *inside* a loop does NOT make a
  // node module-agnostic — that was the original leak for Bug "other modules".
  const isModuleAgnosticNode =
    [...CONTROL_FLOW, NODE_TYPES.loop].includes(node.type) ||
    isModuleAgnosticActionCategory(node?.attributes?.nodeActionCategory?.key)

  const targetNodeId = node.nodeIdentifier || node.id
  const parentAndSiblings = findParentLoopAndSiblings(nodes, targetNodeId)
  const loopInternalOptions = []

  // A loop node needs an array source; every other node operates on a single
  // resource, so array-output nodes (e.g. Get Records) must be excluded as a source.
  const matchesSourceArrayRule = (n) =>
    node.type === NODE_TYPES.loop ? hasArrayOutput(n) : !hasArrayOutput(n)

  // An announcement node's output is not a record another node can operate on.
  const isAnnouncementSource = (n) => (n.output || {}).model === 'announcement'

  // Only scope by branch path when the loop actually has an internal connection
  // graph; a plain linear loop with no connections yet falls back to order.
  const innerAncestorIds =
    parentAndSiblings &&
    ((parentAndSiblings.parentLoopNode.configuration || {}).connections || []).length
      ? getInnerAncestorIds(parentAndSiblings.parentLoopNode, targetNodeId)
      : null

  // Only module-filter inner siblings when the current node has a module to match
  // against (skip for module-agnostic nodes to avoid emptying the list).
  const shouldFilterSiblingsByModule = !isModuleAgnosticNode && !!currentModuleName

  const parentLoopMatchesModule = (pLoop) => {
    if (!shouldFilterSiblingsByModule) return true
    const itemModel = (pLoop.output || {}).model
    if (!itemModel || itemModel === 'loop_output') return nodeMatchesModule(pLoop)
    return isCompatibleModule(itemModel) || isCompatibleModule((pLoop.output || {}).assetModel)
  }

  if (parentAndSiblings) {
    if (parentAndSiblings.parentLoopNode) {
      const pLoop = parentAndSiblings.parentLoopNode
      if (
        !CONTROL_FLOW.includes(pLoop.type) &&
        matchesSourceArrayRule(pLoop) &&
        parentLoopMatchesModule(pLoop)
      ) {
        loopInternalOptions.push({
          text: pLoop.title,
          key: pLoop.nodeIdentifier,
          disabled: pLoop?.output?.model === 'loop_output',
        })
      }
    }
    for (let i = 0; i < parentAndSiblings.currentIndex; i++) {
      const sib = parentAndSiblings.siblings[i]
      // Bug "sibling branch leak": keep only real ancestors on this branch path.
      const isInnerAncestor =
        innerAncestorIds === null ||
        innerAncestorIds.has(sib.id) ||
        innerAncestorIds.has(sib.nodeIdentifier)
      if (
        isInnerAncestor &&
        !CONTROL_FLOW.includes(sib.type) &&
        matchesSourceArrayRule(sib) &&
        !isAnnouncementSource(sib) &&
        // Bug "other modules leak": restrict siblings to the reference module.
        (!shouldFilterSiblingsByModule || nodeMatchesModule(sib))
      ) {
        loopInternalOptions.push({
          text: sib.title,
          key: sib.nodeIdentifier,
          disabled: sib?.output?.model === 'loop_output',
        })
      }
    }
  }

  const allFilteredOptions = baseOptions.filter((opt) => {
    const candidate = nodes.find((n) => n.nodeIdentifier === opt.key)
    const nodeIndex = nodes.findIndex((n) => n.nodeIdentifier === opt.key)

    if (!candidate) return false

    if (CONTROL_FLOW.includes(candidate.type)) {
      return false
    }

    if (candidate.output && candidate.output.model === 'loop_output') {
      return false
    }

    if (isAnnouncementSource(candidate)) {
      return false
    }

    if (candidate.type === NODE_TYPES.trigger && workflowType === 'periodic') {
      return false
    }

    const optionParentLoop = findParentLoopAndSiblings(nodes, opt.key)

    if (parentAndSiblings) {
      if (optionParentLoop) {
        if (optionParentLoop.parentLoopNode.id !== parentAndSiblings.parentLoopNode.id) {
          return false
        }
      }
      // Exclude OTHER loop nodes as sources (they're not valid record sources
      // for an inner node). The PARENT loop is already offered via
      // loopInternalOptions, so exclude it here to avoid duplicates.
      if (candidate.type === 'loop' && candidate.id !== parentAndSiblings.parentLoopNode.id) {
        return false
      }
    } else {
      if (optionParentLoop) {
        return false
      }
      if (candidate.type === 'loop') {
        return false
      }
    }

    // Module-agnostic current nodes (control-flow, notification/plugin/api) keep
    // the relaxed filter. Action nodes that merely sit inside a loop fall through
    // to the module check below — previously they were bypassed here, which let
    // other-module nodes appear as a Source Node inside a loop.
    if (isModuleAgnosticNode) {
      const basicFilter = nodeIndex > -1 && !(candidate.output || {}).noOutput
      // Loop needs an array source; every other node needs a single resource.
      return basicFilter && matchesSourceArrayRule(candidate)
    }

    return (
      candidate &&
      (isCompatibleModule(candidate.moduleName) ||
        isCompatibleModule((candidate.configuration || {}).assetModel)) &&
      (!candidate.output ||
        isCompatibleModule((candidate.output || {}).model) ||
        isCompatibleModule((candidate.output || {}).assetModel)) &&
      nodeIndex > -1 &&
      !(candidate.output || {}).noOutput &&
      // Single-resource action (e.g. update): exclude array-output source nodes (Get Records)
      matchesSourceArrayRule(candidate)
    )
  })

  const combinedOptions = [...loopInternalOptions, ...allFilteredOptions]

  const uniqueOptions = combinedOptions.filter(
    (option, index, self) => index === self.findIndex((o) => o.key === option.key)
  )

  return filterToAncestry(uniqueOptions, { selectedNode, connections }, parentAndSiblings)
}
