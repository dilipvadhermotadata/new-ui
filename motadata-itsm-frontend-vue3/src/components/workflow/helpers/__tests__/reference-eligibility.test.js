/**
 * Test type: Unit (pure rule)
 * Covers: which upstream nodes the Reference Node dropdown offers. Each case
 * is one rule from the invariants list, stated as what the user sees.
 */
import { describe, it, expect } from 'vitest'
import {
  referenceNodeOptions,
  isModuleAgnosticActionCategory,
  filterToAncestry,
} from '../reference-eligibility'

const n = (id, type, extra = {}) => ({ id, nodeIdentifier: id, type, title: id, ...extra })
const opts = (nodes) => nodes.map((x) => ({ text: x.title, key: x.nodeIdentifier }))
const edge = (from, to) => ({ id: `${from}-${to}`, from, to })

// trigger -> get -> update (all request), plus an unrelated problem node
const trigger = n('trigger', 'trigger', { moduleName: 'request' })
const getRec = n('get', 'action', {
  moduleName: 'request',
  output: { model: 'request' },
  attributes: { nodeActionPropKey: 'get_record', nodeActionCategory: { key: 'request' } },
})
const update = n('update', 'action', {
  moduleName: 'request',
  attributes: { nodeActionPropKey: 'update_entry', nodeActionCategory: { key: 'request' } },
})
const problemNode = n('prob', 'action', { moduleName: 'problem', output: { model: 'problem' } })

const run = (node, nodes, connections, over = {}) =>
  referenceNodeOptions({
    node,
    nodes,
    connections,
    selectedNode: node,
    baseOptions: opts(nodes.filter((x) => x.nodeIdentifier !== node.nodeIdentifier)),
    ...over,
  }).map((o) => o.key)

describe('referenceNodeOptions', () => {
  it('offers only ancestors on the path to the node', () => {
    const nodes = [trigger, getRec, update, problemNode]
    const conns = [edge('trigger', 'get'), edge('get', 'update'), edge('trigger', 'prob')]
    expect(run(update, nodes, conns)).toEqual(['trigger', 'get'])
  })

  it('never offers control-flow nodes as a record source', () => {
    const ifElse = n('if', 'if_else', { moduleName: 'request' })
    const nodes = [trigger, ifElse, update]
    const conns = [edge('trigger', 'if'), edge('if', 'update')]
    expect(run(update, nodes, conns)).toEqual(['trigger'])
  })

  it('drops the trigger for a periodic workflow — there is no triggering record', () => {
    const nodes = [trigger, getRec, update]
    const conns = [edge('trigger', 'get'), edge('get', 'update')]
    expect(run(update, nodes, conns, { workflowType: 'periodic' })).toEqual(['get'])
  })

  it('requires a compatible module, treating request and service catalog as one family', () => {
    const catalogNode = n('cat', 'action', {
      moduleName: 'service_catalog',
      output: { model: 'service_catalog' },
    })
    const nodes = [trigger, catalogNode, problemNode, update]
    const conns = [edge('trigger', 'cat'), edge('cat', 'prob'), edge('prob', 'update')]
    expect(run(update, nodes, conns)).toEqual(['trigger', 'cat'])
  })

  it('excludes array-output sources for a single-record node, but requires one for a loop', () => {
    const getRecords = n('many', 'action', {
      moduleName: 'request',
      output: { model: 'request', isArray: true },
      attributes: { nodeActionPropKey: 'get_records', nodeActionCategory: { key: 'request' } },
    })
    const loop = n('loop', 'loop', { moduleName: 'request', configuration: { nodes: [] } })
    const nodes = [trigger, getRecords, getRec, update, loop]
    const conns = [
      edge('trigger', 'many'),
      edge('many', 'get'),
      edge('get', 'update'),
      edge('update', 'loop'),
    ]
    expect(run(update, nodes, conns)).toEqual(['trigger', 'get'])
    expect(run(loop, nodes, conns)).toEqual(['many'])
  })

  it('lets a module-agnostic action (notification) read from any module', () => {
    const email = n('mail', 'action', {
      attributes: {
        nodeActionPropKey: 'send_an_email',
        nodeActionCategory: { key: 'notification' },
      },
    })
    const nodes = [trigger, problemNode, email]
    const conns = [edge('trigger', 'prob'), edge('prob', 'mail')]
    expect(run(email, nodes, conns)).toEqual(['trigger', 'prob'])
  })

  it('inside a loop, offers the parent loop and only earlier siblings on the same branch', () => {
    const innerA = n('a', 'action', { moduleName: 'request' })
    const innerB = n('b', 'action', { moduleName: 'request' })
    const current = n('cur', 'action', { moduleName: 'request' })
    const loop = n('loop', 'loop', {
      moduleName: 'request',
      output: { model: 'request' },
      configuration: {
        nodes: [innerA, innerB, current],
        // a -> cur, and b on its own branch: b must NOT be offered to cur
        connections: [edge('a', 'cur')],
      },
    })
    const nodes = [trigger, loop]
    const conns = [edge('trigger', 'loop')]
    const keys = referenceNodeOptions({
      node: current,
      nodes,
      connections: conns,
      selectedNode: current,
      baseOptions: opts([trigger, loop]),
    }).map((o) => o.key)
    expect(keys).toEqual(['loop', 'a', 'trigger'])
  })

  it('returns nothing without a selected node or connections', () => {
    expect(referenceNodeOptions({ node: update, nodes: [trigger], connections: [] })).toEqual([])
    expect(referenceNodeOptions({ node: update, nodes: [trigger], selectedNode: update })).toEqual(
      []
    )
  })
})

describe('isModuleAgnosticActionCategory', () => {
  it.each(['notification', 'plugin', 'api'])('treats %s as module-agnostic', (k) => {
    expect(isModuleAgnosticActionCategory(k)).toBe(true)
  })
  it('treats a record category as module-bound', () => {
    expect(isModuleAgnosticActionCategory('request')).toBe(false)
    expect(isModuleAgnosticActionCategory(undefined)).toBe(false)
  })
})

describe('filterToAncestry', () => {
  const keys = (list) => list.map((o) => o.key)

  it('keeps only options on the path to the selected node', () => {
    const ctx = {
      selectedNode: { id: 'a2' },
      connections: [edge('t1', 'a1'), edge('a1', 'a2')],
    }
    const list = [
      { text: 'Trigger', key: 't1' },
      { text: 'Action 1', key: 'a1' },
      { text: 'Action 3', key: 'a3' }, // not upstream
    ]
    expect(keys(filterToAncestry(list, ctx))).toEqual(['t1', 'a1'])
  })

  it('returns nothing for a missing list or selection', () => {
    expect(filterToAncestry(null, { selectedNode: { id: 'x' }, connections: [] })).toEqual([])
    expect(filterToAncestry([{ key: 'a' }], { selectedNode: null, connections: [] })).toEqual([])
  })

  it('includes every branch feeding a merge that sits upstream', () => {
    const ctx = {
      selectedNode: { id: 'a3' },
      connections: [
        edge('ie1', 'a1'),
        edge('ie1', 'a2'),
        edge('a1', 'm1'),
        edge('a2', 'm1'),
        edge('m1', 'a3'),
      ],
    }
    const list = [
      { text: 'If/Else', key: 'ie1' },
      { text: 'Action 1', key: 'a1' },
      { text: 'Action 2', key: 'a2' },
      { text: 'Merge', key: 'm1' },
    ]
    expect(keys(filterToAncestry(list, ctx))).toEqual(['ie1', 'a1', 'a2', 'm1'])
  })

  it('offers nothing when no connection leads to the selected node', () => {
    const ctx = { selectedNode: { id: 'standalone' }, connections: [] }
    const list = [
      { text: 'Node A', key: 'a1' },
      { text: 'Node B', key: 'b1' },
    ]
    expect(filterToAncestry(list, ctx)).toEqual([])
  })

  it('for a node inside a loop, adds the loop, its ancestors and earlier siblings', () => {
    const ctx = {
      selectedNode: { id: 'loop-internal-2' },
      connections: [edge('t1', 'loop-1')],
    }
    const parentAndSiblings = {
      parentLoopNode: { id: 'loop-1', nodeIdentifier: 'loop-1', type: 'loop', title: 'Loop' },
      siblings: [
        { id: 'loop-internal-1', nodeIdentifier: 'li-1', type: 'action' },
        { id: 'loop-internal-2', nodeIdentifier: 'li-2', type: 'action' },
      ],
      currentIndex: 1,
    }
    const list = [
      { text: 'Loop', key: 'loop-1' },
      { text: 'Sibling 1', key: 'li-1' },
      { text: 'Trigger', key: 't1' },
    ]
    expect(keys(filterToAncestry(list, ctx, parentAndSiblings))).toEqual(['loop-1', 'li-1', 't1'])
  })
})
