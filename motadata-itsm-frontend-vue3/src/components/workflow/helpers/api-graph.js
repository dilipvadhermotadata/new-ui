import { NODE_TYPES } from '@constants/workflowTypes'
import { transformNode } from '@data/advanced-workflow'

// Normalising the graph as it arrives from the API, and pruning references a
// deleted node left behind. Pure: the caller owns the reactive state.

export function cleanupDanglingExecutionReferences(rootNodes) {
  const existingIdentifiers = new Set()

  const collectIdentifiers = (nodeList = []) => {
    if (!Array.isArray(nodeList)) return
    nodeList.forEach((node) => {
      if (!node || typeof node !== 'object') return
      const identifier = node.nodeIdentifier || node.id
      if (identifier) existingIdentifiers.add(identifier)
      if (node.type === 'loop' && node.configuration && Array.isArray(node.configuration.nodes)) {
        collectIdentifiers(node.configuration.nodes)
      }
    })
  }
  collectIdentifiers(rootNodes)

  const sanitizeNodes = (nodeList = []) => {
    if (!Array.isArray(nodeList)) return
    nodeList.forEach((node) => {
      if (!node || typeof node !== 'object') return
      const ref = node.executionNodeIdentifier
      if (typeof ref === 'string' && ref && !existingIdentifiers.has(ref)) {
        node.executionNodeIdentifier = ''
        node.isConfigured = false
      }
      if (
        node.type === NODE_TYPES.merge &&
        node.configuration &&
        Array.isArray(node.configuration.selectedBranch)
      ) {
        const filtered = node.configuration.selectedBranch.filter((id) =>
          existingIdentifiers.has(id)
        )
        node.configuration.selectedBranch = filtered
        if (filtered.length === 0) {
          node.isConfigured = false
        }
      }
      if (node.type === 'loop' && node.configuration && Array.isArray(node.configuration.nodes)) {
        sanitizeNodes(node.configuration.nodes)
      }
    })
  }
  sanitizeNodes(rootNodes)
}

export function transformNodesFromApi(rawNodes) {
  if (!rawNodes || rawNodes.length === 0) return []

  return rawNodes.map((node) => {
    const nodeData = { ...node }

    if (!nodeData.id && nodeData.nodeIdentifier) {
      nodeData.id = nodeData.nodeIdentifier
    }

    if (!nodeData.nodeIdentifier && nodeData.id) {
      nodeData.nodeIdentifier = nodeData.id
    }

    if (!nodeData.title && nodeData.config) {
      nodeData.title = nodeData.config.title || nodeData.description || `${nodeData.type} Node`
    }

    if (!nodeData.configuration) {
      nodeData.configuration = {}
    }

    if (nodeData.isConfigured === undefined) {
      nodeData.isConfigured = true
    }

    try {
      const transformedNode = transformNode(nodeData)
      if (transformedNode.isConfigured === undefined) {
        transformedNode.isConfigured = nodeData.isConfigured
      }
      return transformedNode
    } catch {
      if (nodeData.isConfigured === undefined) {
        nodeData.isConfigured = true
      }
      return nodeData
    }
  })
}

export function transformConnectionsFromApi(rawConnections) {
  if (!rawConnections || rawConnections.length === 0) return []

  return rawConnections.map((connection) => {
    const transformedConnection = { ...connection }

    if (transformedConnection.sourceNode && !transformedConnection.from) {
      transformedConnection.from = transformedConnection.sourceNode
    }
    if (transformedConnection.targetNode && !transformedConnection.to) {
      transformedConnection.to = transformedConnection.targetNode
    }

    if (!transformedConnection.id) {
      transformedConnection.id = `conn-${transformedConnection.from}-${
        transformedConnection.to
      }-${Date.now()}`
    }

    if (!transformedConnection.type) {
      transformedConnection.type = 'ALWAYS'
    }

    return transformedConnection
  })
}
