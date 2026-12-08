/**
 * Test type: Behaviour (provider graph lookup)
 *
 * findNodeByIdentifier is what six call sites migrated onto in 3992543. Its
 * whole point is that it searches the FLATTENED graph -- references are keyed
 * by nodeIdentifier and may point at a node nested inside a loop, which
 * `nodes` (top-level only) would miss.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, inject, h } from 'vue'
import WorkflowProvider from '../WorkflowProvider.vue'

vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve([])),
  getSupportValueReferenceDataApi: vi.fn(() => Promise.resolve({})),
}))

const TRIGGER = {
  id: 'node-1',
  nodeIdentifier: 'trigger-1',
  type: 'trigger',
  title: 'When a request is created',
  position: { x: 0, y: 0 },
  configuration: {},
}

const INNER = {
  id: 'node-3',
  nodeIdentifier: 'inner-1',
  type: 'action',
  title: 'Update the record',
  position: { x: 0, y: 0 },
  configuration: {},
}

const LOOP = {
  id: 'node-2',
  nodeIdentifier: 'loop-1',
  type: 'loop',
  title: 'For each record',
  position: { x: 200, y: 0 },
  configuration: { nodes: [INNER], connections: [] },
}

function withGraph() {
  let ctx
  const Probe = defineComponent({
    setup() {
      ctx = inject('canvasContext')
      return () => h('div')
    },
  })
  mount(WorkflowProvider, { slots: { default: () => h(Probe) } })
  ctx.setWorkflow({ nodes: [TRIGGER, LOOP], connections: [] })
  return ctx
}

describe('findNodeByIdentifier', () => {
  it('finds a top-level node by its identifier', () => {
    expect(withGraph().findNodeByIdentifier('trigger-1')?.title).toBe('When a request is created')
  })

  it('finds a node nested inside a loop — the reason it exists', () => {
    // `nodes` is top-level only, so a hand-rolled scan over it would miss this
    expect(withGraph().findNodeByIdentifier('inner-1')?.title).toBe('Update the record')
  })

  it('returns null for an identifier that no longer exists', () => {
    expect(withGraph().findNodeByIdentifier('deleted-node')).toBeNull()
  })

  it('returns null rather than a stray match for a missing identifier', () => {
    const ctx = withGraph()
    expect(ctx.findNodeByIdentifier(undefined)).toBeNull()
    expect(ctx.findNodeByIdentifier('')).toBeNull()
    expect(ctx.findNodeByIdentifier(null)).toBeNull()
  })

  it('matches on nodeIdentifier, not on canvas id', () => {
    // node-1 is the canvas id of the trigger; only its nodeIdentifier should hit
    expect(withGraph().findNodeByIdentifier('node-1')).toBeNull()
  })
})
