/**
 * Test type: Unit (pure helpers)
 * Covers: normalising the graph as it arrives from the API, and pruning the
 * references a deleted node leaves behind.
 */
import { describe, it, expect, vi } from 'vitest'
import { NODE_TYPES } from '@constants/workflowTypes'
import {
  transformNodesFromApi,
  transformConnectionsFromApi,
  cleanupDanglingExecutionReferences,
} from '../api-graph'
import { transformNode } from '@data/advanced-workflow'

// Identity so these tests pin api-graph's own normalisation, not the action transform.
vi.mock('@data/advanced-workflow', () => ({
  transformNode: vi.fn((node) => ({ ...node })),
}))

describe('transformNodesFromApi', () => {
  it('returns an empty list for nothing', () => {
    expect(transformNodesFromApi(null)).toEqual([])
    expect(transformNodesFromApi([])).toEqual([])
  })

  it('backfills id from nodeIdentifier and vice versa', () => {
    const [a] = transformNodesFromApi([{ nodeIdentifier: 'n-1', type: 'action' }])
    expect(a.id).toBe('n-1')
    const [b] = transformNodesFromApi([{ id: 'n-2', type: 'action' }])
    expect(b.nodeIdentifier).toBe('n-2')
  })

  it('defaults configuration and isConfigured', () => {
    const [n] = transformNodesFromApi([{ id: 'x', type: 'action' }])
    expect(n.configuration).toEqual({})
    expect(n.isConfigured).toBe(true)
  })

  it('leaves an explicit isConfigured: false alone', () => {
    const [n] = transformNodesFromApi([{ id: 'x', type: 'action', isConfigured: false }])
    expect(n.isConfigured).toBe(false)
  })

  it('derives a title from config, then description, then the type', () => {
    const [a] = transformNodesFromApi([{ id: 'a', type: 'action', config: { title: 'From cfg' } }])
    expect(a.title).toBe('From cfg')
    const [b] = transformNodesFromApi([
      { id: 'b', type: 'action', description: 'Desc', config: {} },
    ])
    expect(b.title).toBe('Desc')
    const [c] = transformNodesFromApi([{ id: 'c', type: 'loop', config: {} }])
    expect(c.title).toBe('loop Node')
  })

  it('falls back to the normalised node when the action transform throws', () => {
    transformNode.mockImplementationOnce(() => {
      throw new Error('bad action payload')
    })
    const [n] = transformNodesFromApi([{ id: 'boom', type: 'action' }])
    expect(n.id).toBe('boom')
    expect(n.isConfigured).toBe(true)
  })
})

describe('transformConnectionsFromApi', () => {
  it('returns an empty list for nothing', () => {
    expect(transformConnectionsFromApi(null)).toEqual([])
    expect(transformConnectionsFromApi([])).toEqual([])
  })

  it('maps the wire names sourceNode/targetNode onto from/to', () => {
    const [c] = transformConnectionsFromApi([{ sourceNode: 'a', targetNode: 'b', id: 'e1' }])
    expect(c.from).toBe('a')
    expect(c.to).toBe('b')
  })

  it('does not clobber from/to when already present', () => {
    const [c] = transformConnectionsFromApi([
      { sourceNode: 'a', targetNode: 'b', from: 'keep-a', to: 'keep-b', id: 'e1' },
    ])
    expect(c.from).toBe('keep-a')
    expect(c.to).toBe('keep-b')
  })

  it('generates an id and a default type when missing', () => {
    const [c] = transformConnectionsFromApi([{ sourceNode: 'a', targetNode: 'b' }])
    expect(c.id).toMatch(/^conn-a-b-\d+$/)
    expect(c.type).toBe('ALWAYS')
  })
})

describe('cleanupDanglingExecutionReferences', () => {
  const node = (id, extra = {}) => ({ id, nodeIdentifier: id, type: 'action', ...extra })

  it('clears a reference to a node that no longer exists', () => {
    const nodes = [node('a'), node('b', { executionNodeIdentifier: 'GONE', isConfigured: true })]
    cleanupDanglingExecutionReferences(nodes)
    expect(nodes[1].executionNodeIdentifier).toBe('')
    expect(nodes[1].isConfigured).toBe(false)
  })

  it('keeps a reference that still resolves', () => {
    const nodes = [node('a'), node('b', { executionNodeIdentifier: 'a', isConfigured: true })]
    cleanupDanglingExecutionReferences(nodes)
    expect(nodes[1].executionNodeIdentifier).toBe('a')
    expect(nodes[1].isConfigured).toBe(true)
  })

  it('prunes a merge selectedBranch down to ids that exist', () => {
    const nodes = [
      node('a'),
      node('m', {
        type: NODE_TYPES.merge,
        configuration: { selectedBranch: ['a', 'GONE'] },
        isConfigured: true,
      }),
    ]
    cleanupDanglingExecutionReferences(nodes)
    expect(nodes[1].configuration.selectedBranch).toEqual(['a'])
    expect(nodes[1].isConfigured).toBe(true)
  })

  it('marks a merge unconfigured when every branch is gone', () => {
    const nodes = [
      node('m', {
        type: NODE_TYPES.merge,
        configuration: { selectedBranch: ['X', 'Y'] },
        isConfigured: true,
      }),
    ]
    cleanupDanglingExecutionReferences(nodes)
    expect(nodes[0].configuration.selectedBranch).toEqual([])
    expect(nodes[0].isConfigured).toBe(false)
  })

  it('sees nodes nested in a loop, both as targets and as references', () => {
    const inner = [node('i1', { executionNodeIdentifier: 'GONE' }), node('i2')]
    const nodes = [
      node('outer', { executionNodeIdentifier: 'i2' }), // resolves to a node inside the loop
      node('l', { type: 'loop', configuration: { nodes: inner } }),
    ]
    cleanupDanglingExecutionReferences(nodes)
    expect(inner[0].executionNodeIdentifier).toBe('') // inner dangling ref cleared
    expect(nodes[0].executionNodeIdentifier).toBe('i2') // inner id counts as existing
  })

  it('tolerates empty, null and non-array input', () => {
    expect(() => cleanupDanglingExecutionReferences([])).not.toThrow()
    expect(() => cleanupDanglingExecutionReferences([null, undefined])).not.toThrow()
    expect(() => cleanupDanglingExecutionReferences(undefined)).not.toThrow()
  })
})
