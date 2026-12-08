import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NodeEditDrawer from '../NodeEditDrawer.vue'

// Get Hardware Assets -> Loop over it -> Update <module> node INSIDE the loop.
// The loop inherits the Get node's output, so its items are asset_hardware records.
const makeGraph = (innerNode) => {
  const loopNode = {
    id: 'loop-1',
    nodeIdentifier: 'loop-1',
    title: 'Loop',
    type: 'loop',
    moduleName: 'request', // loops carry the WORKFLOW module, not the item module
    // Exactly the output a loop over "Get Hardware Assets" carries: it describes the
    // CURRENT ITEM, so isArray is false even though the loop iterates a collection.
    output: { model: 'asset_hardware', isArray: false, assetTypeId: 1, type: 'record' },
    configuration: { nodes: [innerNode], connections: [] },
  }
  return [
    {
      id: 'get-1',
      nodeIdentifier: 'get-1',
      title: 'Get Hardware Assets',
      type: 'action',
      moduleName: 'asset_hardware',
      output: { model: 'asset_hardware', isArray: true },
    },
    loopNode,
  ]
}

const optionsFor = (innerNode) => {
  const nodes = makeGraph(innerNode)
  const w = shallowMountWithPlugins(NodeEditDrawer, {
    props: { open: true, node: innerNode },
    global: {
      provide: {
        canvasContext: {
          nodes,
          allNodes: nodes,
          connections: [],
          allConnections: [],
          selectedNode: innerNode,
          dynamicModels: {},
          getAllNodes: () => nodes,
          findNodeByIdentifier: (id) => nodes.find((n) => n.nodeIdentifier === id) || null,
          getAllConnections: () => [],
          executionNodeIdentifierOptions: [{ text: 'Loop', key: 'loop-1' }],
        },
        workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
      },
    },
  })
  return (w.vm.$.setupState.executionNodeIdentifierFilterOptions || []).map((o) => o.key)
}

describe('NodeEditDrawer: array-output nodes as a record source', () => {
  // A get-records node whose drawer was never opened+saved has no output at all,
  // so the persisted isArray flag cannot be trusted on its own.
  const getRecords = (output) => ({
    id: 'get-1',
    nodeIdentifier: 'get-1',
    title: 'Get Records',
    type: 'action',
    moduleName: 'request',
    attributes: { nodeActionPropKey: 'get_records' },
    ...(output ? { output } : {}),
  })

  const sourceOptionsFor = (currentNode, sourceNode) => {
    const nodes = [sourceNode, currentNode]
    // The source must be an ancestor or it is filtered out before any array check,
    // which would make the assertions below pass for the wrong reason.
    const connections = [{ from: sourceNode.id, to: currentNode.id }]
    const w = shallowMountWithPlugins(NodeEditDrawer, {
      props: { open: true, node: currentNode },
      global: {
        provide: {
          canvasContext: {
            nodes,
            allNodes: nodes,
            connections,
            allConnections: connections,
            selectedNode: currentNode,
            dynamicModels: {},
            getAllNodes: () => nodes,
            findNodeByIdentifier: (id) => nodes.find((n) => n.nodeIdentifier === id) || null,
            getAllConnections: () => connections,
            executionNodeIdentifierOptions: [{ text: 'Get Records', key: 'get-1' }],
          },
          workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
        },
      },
    })
    return (w.vm.$.setupState.executionNodeIdentifierFilterOptions || []).map((o) => o.key)
  }

  const updateRecord = {
    id: 'upd-1',
    nodeIdentifier: 'upd-1',
    title: 'Update Record',
    type: 'action',
    moduleName: 'request',
    configuration: {},
  }
  const loopNode = {
    id: 'loop-2',
    nodeIdentifier: 'loop-2',
    title: 'Loop',
    type: 'loop',
    moduleName: 'request',
    configuration: {},
  }

  it('hides a get-records node from a single-record node', () => {
    const withFlag = { model: 'request', isArray: true, type: 'record' }
    expect(sourceOptionsFor(updateRecord, getRecords(withFlag))).not.toContain('get-1')
  })

  it('hides it even when its output was never persisted', () => {
    expect(sourceOptionsFor(updateRecord, getRecords(null))).not.toContain('get-1')
  })

  it('still offers it to a loop, which needs an array source', () => {
    expect(sourceOptionsFor(loopNode, getRecords(null))).toContain('get-1')
  })
})

describe('NodeEditDrawer: parent loop as a record source', () => {
  // The loop yields asset_hardware records, so a request-module node must not
  // be able to point at it — the update could never execute correctly.
  it('hides the parent loop when its items are a different module', () => {
    const updateRequest = {
      id: 'upd-1',
      nodeIdentifier: 'upd-1',
      title: 'Update Request',
      type: 'action',
      moduleName: 'request',
      configuration: {},
    }
    expect(optionsFor(updateRequest)).not.toContain('loop-1')
  })

  it('offers the parent loop when the modules line up', () => {
    const updateAsset = {
      id: 'upd-2',
      nodeIdentifier: 'upd-2',
      title: 'Update Asset',
      type: 'action',
      moduleName: 'asset_hardware',
      configuration: {},
    }
    expect(optionsFor(updateAsset)).toContain('loop-1')
  })
})
