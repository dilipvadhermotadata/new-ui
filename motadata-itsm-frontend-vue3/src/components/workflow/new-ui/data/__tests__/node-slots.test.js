import { describe, it, expect } from 'vitest'
import { getNodeOutputSlots } from '../node-slots'
import { NODE_TYPES } from '@constants/workflowTypes'

const node = (type, configuration = {}) => ({ id: 'n1', type, configuration })

describe('getNodeOutputSlots', () => {
  it('returns nothing for a missing node', () => {
    expect(getNodeOutputSlots(null)).toEqual([])
  })

  it('trigger / action: a single next-step slot with empty label', () => {
    expect(getNodeOutputSlots(node(NODE_TYPES.trigger)).map((s) => s.label)).toEqual([''])
    expect(getNodeOutputSlots(node(NODE_TYPES.action)).map((s) => s.label)).toEqual([''])
  })

  it('if_else: true + false slots', () => {
    const slots = getNodeOutputSlots(node(NODE_TYPES.if_else))
    expect(slots.map((s) => s.label)).toEqual(['true', 'false'])
    expect(slots.map((s) => s.labelKey)).toEqual(['if', 'else'])
  })

  it('merge: success + timeout slots', () => {
    expect(getNodeOutputSlots(node(NODE_TYPES.merge)).map((s) => s.label)).toEqual([
      'success',
      'timeout',
    ])
  })

  it('branch: one slot per branch, plus the always-present Default slot', () => {
    const cfg = {
      branches: [{ description: 'B1' }, { description: 'B2' }],
      defaultBranch: { description: 'Catch all' },
    }
    const slots = getNodeOutputSlots(node(NODE_TYPES.branch, cfg))
    expect(slots.map((s) => s.label)).toEqual(['B1', 'B2', 'Default'])
    expect(slots[0].labelText).toBe('B1')
    // Default slot reflects the configured defaultBranch description.
    expect(slots[2].labelText).toBe('Catch all')
    expect(slots[2].labelFallbackKey).toBe('default')
  })

  // Redesign: the Default ("no conditions met") path always exists on a branch
  // node, so a Default slot is appended even when cfg.defaultBranch is not set yet.
  it('branch: Default slot is always present, even without defaultBranch', () => {
    const cfg = { branches: [{ description: 'B1' }] }
    const slots = getNodeOutputSlots(node(NODE_TYPES.branch, cfg))
    expect(slots.map((s) => s.label)).toEqual(['B1', 'Default'])
    // No defaultBranch configured → labelText is empty, falls back to 'default' key.
    expect(slots[1].labelText).toBe('')
    expect(slots[1].labelFallbackKey).toBe('default')
  })

  it('loop: a single "when loop completes" slot', () => {
    const slots = getNodeOutputSlots(node(NODE_TYPES.loop))
    expect(slots).toHaveLength(1)
    expect(slots[0].labelKey).toBe('when_loop_completes')
  })

  it('wait_node (wait_for_time): single empty-label slot', () => {
    const slots = getNodeOutputSlots(node(NODE_TYPES.wait_node, { waitType: 'wait_for_time' }))
    expect(slots.map((s) => s.label)).toEqual([''])
  })

  it('wait_node (condition met, no maxWaitTime): success only', () => {
    const slots = getNodeOutputSlots(
      node(NODE_TYPES.wait_node, { waitType: 'wait_until_condition_met' })
    )
    expect(slots.map((s) => s.label)).toEqual(['success'])
  })

  it('wait_node (condition met + maxWaitTime): success + timeout', () => {
    const slots = getNodeOutputSlots(
      node(NODE_TYPES.wait_node, { waitType: 'wait_until_condition_met', maxWaitTime: 30 })
    )
    expect(slots.map((s) => s.label)).toEqual(['success', 'timeout'])
  })
})
