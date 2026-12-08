import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

const errorSpy = vi.fn()
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: (...a) => errorSpy(...a),
    successNotification: vi.fn(),
    warningNotification: vi.fn(),
    infoNotification: vi.fn(),
  }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WorkflowProvider from '../WorkflowProvider.vue'

const getSetup = (w) => w.vm.$.setupState

// Trigger -> A. A second edge into A is invalid (a node may have one input).
const graph = () => ({
  nodes: [
    { id: 'trigger', nodeIdentifier: 'trigger', type: 'trigger', title: 'Trigger' },
    { id: 'a', nodeIdentifier: 'a', type: 'action', title: 'A' },
    { id: 'b', nodeIdentifier: 'b', type: 'action', title: 'B' },
  ],
  connections: [
    { id: 't-a', from: 'trigger', to: 'a' },
    { id: 'a-b', from: 'a', to: 'b' },
  ],
})

describe('WorkflowProvider: invalid drag reports a reason at drag end', () => {
  beforeEach(() => errorSpy.mockClear())

  it('says nothing while the drag is still in progress', () => {
    const s = getSetup(shallowMountWithPlugins(WorkflowProvider, {}))
    s.setWorkflow(graph())

    // Vue Flow probes this on every frame — it must stay silent.
    s.isValidConnection({ source: 'b', target: 'a' })

    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('reports the reason once the drag ends', () => {
    const s = getSetup(shallowMountWithPlugins(WorkflowProvider, {}))
    s.setWorkflow(graph())

    s.isValidConnection({ source: 'b', target: 'a' })
    s.flushConnectionRejection()

    expect(errorSpy).toHaveBeenCalledTimes(1)
  })

  it('reports a rejected drag INSIDE a loop too', () => {
    const s = getSetup(shallowMountWithPlugins(WorkflowProvider, {}))
    s.setWorkflow({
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
            ],
            connections: [{ id: 'ab', from: 'a', to: 'b' }],
          },
        },
      ],
      connections: [{ id: 't-l', from: 'trigger', to: 'loop-1' }],
    })

    expect(s.isValidConnection({ source: 'b', target: 'a' })).toBe(false)
    s.flushConnectionRejection()

    expect(errorSpy).toHaveBeenCalledTimes(1)
  })

  it('stays silent when the drag ended on a valid target', () => {
    const s = getSetup(shallowMountWithPlugins(WorkflowProvider, {}))
    s.setWorkflow({
      nodes: graph().nodes,
      connections: [{ id: 't-a', from: 'trigger', to: 'a' }],
    })

    s.isValidConnection({ source: 'a', target: 'b' })
    s.flushConnectionRejection()

    expect(errorSpy).not.toHaveBeenCalled()
  })
})
