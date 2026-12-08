import { NODE_TYPES } from '@constants/workflowTypes'

/**
 * Get all node IDs that are inside loop nodes and map them to their parent loop
 * @param {Array} allNodes - All nodes in the workflow
 * @returns {Object} { nodesInsideLoops: Set, nodeToLoopMap: Map }
 */
export function getNodesInsideLoops(allNodes) {
  const nodesInsideLoops = new Set()
  const nodeToLoopMap = new Map() // Maps inner node ID to parent loop node ID

  allNodes.forEach((node) => {
    if (node.type === 'loop' && node.configuration?.nodes) {
      node.configuration.nodes.forEach((innerNode) => {
        nodesInsideLoops.add(innerNode.id)
        nodeToLoopMap.set(innerNode.id, node.id)
      })
    }
  })

  return { nodesInsideLoops, nodeToLoopMap }
}

/**
 * Get all ancestor node IDs by walking backwards through connections
 * @param {String} nodeId - ID of the node to find ancestors for
 * @param {Array} allConnections - All connections in the workflow
 * @param {Set} visited - Set of visited node IDs (for recursion)
 * @returns {Set} Set of ancestor node IDs
 */
export function getAncestorNodeIds(nodeId, allConnections, visited = new Set()) {
  const ancestors = new Set()
  if (visited.has(nodeId)) return ancestors
  visited.add(nodeId)

  const incomingConnections = allConnections.filter((conn) => conn.to === nodeId)

  for (const conn of incomingConnections) {
    const fromNodeId = conn.from
    if (fromNodeId && !visited.has(fromNodeId)) {
      ancestors.add(fromNodeId)
      const parentAncestors = getAncestorNodeIds(fromNodeId, allConnections, visited)
      parentAncestors.forEach((id) => ancestors.add(id))
    }
  }

  return ancestors
}

/**
 * Filter nodes that can be referenced from the selected node
 * @param {Object} options - Filter options
 * @param {Array} options.allNodes - All nodes in the workflow
 * @param {Object} options.selectedNode - The currently selected node
 * @param {Array} options.allConnections - All connections in the workflow
 * @param {String} options.workflowType - Type of workflow ('periodic', etc.)
 * @param {Boolean} options.requireOutputModel - Whether to filter for nodes with output.model
 * @returns {Array} Filtered nodes that can be referenced
 */
export function getFilteredReferenceNodes({
  allNodes,
  selectedNode,
  allConnections,
  workflowType,
  requireOutputModel = false,
}) {
  if (!selectedNode?.id) return []

  const { nodesInsideLoops, nodeToLoopMap } = getNodesInsideLoops(allNodes)
  const isSelectedNodeInsideLoop = nodesInsideLoops.has(selectedNode.id)

  // Get all ancestor node IDs by walking backwards through connections
  const ancestorIds = getAncestorNodeIds(selectedNode.id, allConnections)

  // If selected node is inside a loop, also include the loop node and its ancestors
  if (isSelectedNodeInsideLoop) {
    const parentLoopId = nodeToLoopMap.get(selectedNode.id)
    if (parentLoopId) {
      // Add the parent loop node itself
      ancestorIds.add(parentLoopId)
      // Add all ancestors of the parent loop node (outer nodes)
      const loopAncestors = getAncestorNodeIds(parentLoopId, allConnections)
      loopAncestors.forEach((id) => ancestorIds.add(id))
    }
  }

  // Filter nodes: must be an ancestor and pass type filters
  const filteredNodes = allNodes.filter((n) => {
    // Must be an ancestor of the selected node
    if (!ancestorIds.has(n.id)) return false

    // Filter out trigger nodes for periodic workflows
    if (n.type === NODE_TYPES.trigger && workflowType === 'periodic') {
      return false
    }

    // Exclude if_else nodes
    if (n.type === NODE_TYPES.if_else) return false

    // For nodes outside loops, exclude nodes inside loops
    if (!isSelectedNodeInsideLoop) {
      if (nodesInsideLoops.has(n.id)) return false
    }

    return true
  })

  // Optionally filter for nodes with output.model
  if (requireOutputModel) {
    return filteredNodes.filter((n) => n.output?.model)
  }

  return filteredNodes
}
