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
import WorkflowProvider from '../WorkflowProvider.vue'

const getSetup = (w) => w.vm.$.setupState

// Loop containing A -> B -> C. Dragging C back to A must be rejected: a loop repeats
// through the engine, not through a user-drawn edge.
const loopGraph = () => ({
  nodes: [
    { id: 'trigger', nodeIdentifier: 'trigger', type: 'trigger', title: 'Trigger' },
    {
      id: 'loop-1',
      nodeIdentifier: 'loop-1',
      type: 'loop',
      title: 'Loop',
      configuration: {
        nodes: [
          { id: 'a', nodeIdentifier: 'a', type: 'action', title: 'A' },
          { id: 'b', nodeIdentifier: 'b', type: 'action', title: 'B' },
          { id: 'c', nodeIdentifier: 'c', type: 'action', title: 'C' },
        ],
        connections: [
          { id: 'ab', from: 'a', to: 'b' },
          { id: 'bc', from: 'b', to: 'c' },
        ],
      },
    },
  ],
  connections: [{ id: 't-l', from: 'trigger', to: 'loop-1' }],
})

const mountProvider = () => shallowMountWithPlugins(WorkflowProvider, {})

describe('WorkflowProvider: manual connections cannot create a loop', () => {
  it('rejects dragging the last inner node back to the first', () => {
    const s = getSetup(mountProvider())
    s.setWorkflow(loopGraph())

    expect(s.isValidConnection({ source: 'c', target: 'a' })).toBe(false)
  })

  // C has no outgoing edge yet, so the single-output rule cannot mask this — it is
  // rejected purely because B already reaches C.
  it('rejects a shorter inner cycle too', () => {
    const s = getSetup(mountProvider())
    s.setWorkflow(loopGraph())

    expect(s.isValidConnection({ source: 'c', target: 'b' })).toBe(false)
  })

  it('still allows a forward connection inside the loop', () => {
    const s = getSetup(mountProvider())
    const graph = loopGraph()
    // Drop the b -> c edge so c is a free target for a forward drag.
    graph.nodes[1].configuration.connections = [{ id: 'ab', from: 'a', to: 'b' }]
    s.setWorkflow(graph)

    expect(s.isValidConnection({ source: 'b', target: 'c' })).toBe(true)
  })
})
