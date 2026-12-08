import { describe, it, expect, vi } from 'vitest'

vi.mock('@constants/workflowTypes', () => ({
  NODE_TYPES: {
    trigger: 'trigger',
    if_else: 'if_else',
    action: 'action',
    wait_node: 'wait_node',
    branch: 'branch',
    merge: 'merge',
    loop: 'loop',
  },
}))

import {
  getNodesInsideLoops,
  getAncestorNodeIds,
  getFilteredReferenceNodes,
} from '../node-filter-utils'

describe('node-filter-utils', () => {
  describe('getNodesInsideLoops', () => {
    it('returns empty sets for no loop nodes', () => {
      const nodes = [
        { id: 'n1', type: 'action' },
        { id: 'n2', type: 'trigger' },
      ]
      const { nodesInsideLoops, nodeToLoopMap } = getNodesInsideLoops(nodes)
      expect(nodesInsideLoops.size).toBe(0)
      expect(nodeToLoopMap.size).toBe(0)
    })

    it('identifies nodes inside loops', () => {
      const nodes = [
        {
          id: 'loop-1',
          type: 'loop',
          configuration: {
            nodes: [{ id: 'inner-1' }, { id: 'inner-2' }],
          },
        },
      ]
      const { nodesInsideLoops, nodeToLoopMap } = getNodesInsideLoops(nodes)
      expect(nodesInsideLoops.has('inner-1')).toBe(true)
      expect(nodesInsideLoops.has('inner-2')).toBe(true)
      expect(nodeToLoopMap.get('inner-1')).toBe('loop-1')
    })

    it('handles loop nodes without configuration.nodes', () => {
      const nodes = [{ id: 'loop-1', type: 'loop', configuration: {} }]
      const { nodesInsideLoops } = getNodesInsideLoops(nodes)
      expect(nodesInsideLoops.size).toBe(0)
    })
  })

  describe('getAncestorNodeIds', () => {
    it('finds direct ancestors', () => {
      const connections = [{ from: 'n1', to: 'n2' }]
      const ancestors = getAncestorNodeIds('n2', connections)
      expect(ancestors.has('n1')).toBe(true)
    })

    it('finds transitive ancestors', () => {
      const connections = [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n3' },
      ]
      const ancestors = getAncestorNodeIds('n3', connections)
      expect(ancestors.has('n1')).toBe(true)
      expect(ancestors.has('n2')).toBe(true)
    })

    it('handles cycles without infinite loop', () => {
      const connections = [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n1' },
      ]
      const ancestors = getAncestorNodeIds('n2', connections)
      expect(ancestors.has('n1')).toBe(true)
    })

    it('returns empty set for root node', () => {
      const connections = [{ from: 'n1', to: 'n2' }]
      const ancestors = getAncestorNodeIds('n1', connections)
      expect(ancestors.size).toBe(0)
    })
  })

  describe('getFilteredReferenceNodes', () => {
    it('returns empty array when selectedNode is null', () => {
      const result = getFilteredReferenceNodes({
        allNodes: [],
        selectedNode: null,
        allConnections: [],
      })
      expect(result).toEqual([])
    })

    it('returns only ancestor nodes', () => {
      const allNodes = [
        { id: 'n1', type: 'action' },
        { id: 'n2', type: 'action' },
        { id: 'n3', type: 'action' },
      ]
      const allConnections = [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n3' },
      ]
      const result = getFilteredReferenceNodes({
        allNodes,
        selectedNode: { id: 'n3' },
        allConnections,
      })
      expect(result.map((n) => n.id)).toContain('n1')
      expect(result.map((n) => n.id)).toContain('n2')
      expect(result.map((n) => n.id)).not.toContain('n3')
    })

    it('excludes if_else nodes', () => {
      const allNodes = [
        { id: 'n1', type: 'if_else' },
        { id: 'n2', type: 'action' },
      ]
      const allConnections = [{ from: 'n1', to: 'n2' }]
      const result = getFilteredReferenceNodes({
        allNodes,
        selectedNode: { id: 'n2' },
        allConnections,
      })
      expect(result.map((n) => n.id)).not.toContain('n1')
    })

    it('excludes trigger nodes for periodic workflows', () => {
      const allNodes = [
        { id: 'n1', type: 'trigger' },
        { id: 'n2', type: 'action' },
      ]
      const allConnections = [{ from: 'n1', to: 'n2' }]
      const result = getFilteredReferenceNodes({
        allNodes,
        selectedNode: { id: 'n2' },
        allConnections,
        workflowType: 'periodic',
      })
      expect(result.map((n) => n.id)).not.toContain('n1')
    })

    it('filters for output.model when requireOutputModel is true', () => {
      const allNodes = [
        { id: 'n1', type: 'action', output: { model: 'request' } },
        { id: 'n2', type: 'action', output: {} },
        { id: 'n3', type: 'action' },
      ]
      const allConnections = [
        { from: 'n1', to: 'n3' },
        { from: 'n2', to: 'n3' },
      ]
      const result = getFilteredReferenceNodes({
        allNodes,
        selectedNode: { id: 'n3' },
        allConnections,
        requireOutputModel: true,
      })
      expect(result.length).toBe(1)
      expect(result[0].id).toBe('n1')
    })

    it('includes loop ancestors for nodes inside loops', () => {
      const allNodes = [
        { id: 'outer-1', type: 'action' },
        {
          id: 'loop-1',
          type: 'loop',
          configuration: {
            nodes: [{ id: 'inner-1' }],
          },
        },
        { id: 'inner-1', type: 'action' },
      ]
      const allConnections = [
        { from: 'outer-1', to: 'loop-1' },
      ]
      const result = getFilteredReferenceNodes({
        allNodes,
        selectedNode: { id: 'inner-1' },
        allConnections,
      })
      expect(result.map((n) => n.id)).toContain('loop-1')
      expect(result.map((n) => n.id)).toContain('outer-1')
    })
  })
})
