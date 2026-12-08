/**
 * Test type: Unit (pure rules)
 * Covers: the connection rulebook — what a user may drag where, and which
 * output label a new connection lands on.
 */
import { describe, it, expect } from 'vitest'
import {
  hasValidMaxWaitTime,
  wouldCreateCycle,
  availableLabelOptions,
  validateIfElse,
  validateWaitNode,
  validateBranch,
  checkConnection,
} from '../connection-rules'

const n = (id, type, extra = {}) => ({ id, nodeIdentifier: id, type, ...extra })
const edge = (from, to, extra = {}) => ({ id: `${from}-${to}`, from, to, ...extra })

describe('checkConnection — the ordered gate', () => {
  const trigger = n('t', 'trigger')
  const a = n('a', 'action')
  const b = n('b', 'action')

  const check = (sourceNode, targetNode, allConnections = [], outgoing = []) =>
    checkConnection({ sourceNode, targetNode, allConnections, outgoing })

  it('refuses silently when either end is missing', () => {
    expect(check(null, a)).toEqual({ isValid: false, silent: true })
    expect(check(a, undefined)).toEqual({ isValid: false, silent: true })
  })

  it('refuses a cross-scope drag (inside a loop to outside it)', () => {
    const inner = n('inner', 'action', { parentNodeId: 'loop-1' })
    expect(check(inner, a).errorKey).toBe('connection_same_loop_only')
    expect(check(a, inner).errorKey).toBe('connection_same_loop_only')
  })

  it('allows two nodes inside the SAME loop', () => {
    const i1 = n('i1', 'action', { parentNodeId: 'loop-1' })
    const i2 = n('i2', 'action', { parentNodeId: 'loop-1' })
    expect(check(i1, i2).isValid).toBe(true)
  })

  it('refuses an edge that would close a cycle', () => {
    const conns = [edge('a', 'b')]
    expect(check(b, a, conns).errorKey).toBe('connection_would_create_loop')
  })

  it('refuses the trigger as a target, silently', () => {
    expect(check(a, trigger)).toEqual({ isValid: false, silent: true })
  })

  it('refuses a second input unless the target is a merge', () => {
    const conns = [edge('x', 'b')]
    expect(check(a, b, conns).errorKey).toBe('node_already_has_input_connection')
    const merge = n('m', 'merge')
    expect(check(a, merge, [edge('x', 'm')]).isValid).toBe(true)
  })

  it('caps a single-output source at one outgoing connection', () => {
    expect(check(a, b, [], [edge('a', 'x')]).errorKey).toBe('node_already_has_output_connection')
  })

  it('lets a trigger fan out', () => {
    expect(check(trigger, b, [], [edge('t', 'x')]).isValid).toBe(true)
  })

  it('hands an if_else drag its first free label', () => {
    const ifElse = n('if', 'if_else')
    expect(check(ifElse, b)).toEqual({ isValid: true, label: 'true' })
    expect(check(ifElse, b, [], [edge('if', 'x', { label: 'true' })])).toEqual({
      isValid: true,
      label: 'false',
    })
  })

  it('routes a wait-until with maxWaitTime through the wait rules', () => {
    const wait = n('w', 'wait_node', {
      configuration: { waitType: 'wait_until_condition_met', maxWaitTime: 5 },
    })
    expect(check(wait, b)).toEqual({ isValid: true, label: 'success' })
  })

  it('routes a branch through the branch rules', () => {
    const branch = n('br', 'branch', {
      configuration: { branches: [{ branchId: 'b1', description: 'High' }] },
    })
    expect(check(branch, b)).toEqual({ isValid: true, label: 'High', branchId: 'b1' })
  })
})

describe('validateWaitNode', () => {
  const wait = (config, outgoing = []) =>
    validateWaitNode(n('w', 'wait_node', { configuration: config }), outgoing)

  it('allows only the success path without a maxWaitTime', () => {
    expect(wait({ waitType: 'wait_until_condition_met' })).toEqual({
      isValid: true,
      label: 'success',
    })
    expect(wait({ waitType: 'wait_until_condition_met' }, [edge('w', 'x')]).errorKey).toBe(
      'wait_node_max_connections'
    )
  })

  it('always notifies on the capacity refusal — the preserved legacy quirk', () => {
    const r = wait({ waitType: 'wait_until_condition_met' }, [edge('w', 'x')])
    expect(r.forceNotify).toBe(true)
  })

  it('opens the timeout path once maxWaitTime is valid', () => {
    const r = wait({ waitType: 'wait_until_condition_met', maxWaitTime: 10 }, [
      edge('w', 'x', { label: 'success' }),
    ])
    expect(r).toEqual({ isValid: true, label: 'timeout' })
  })
})

describe('validateBranch', () => {
  it('refuses until branches are configured', () => {
    expect(validateBranch(n('br', 'branch')).errorKey).toBe('configure_branches_before_connecting')
  })

  it('assigns branches in order, then Default, then refuses', () => {
    const branch = n('br', 'branch', {
      configuration: {
        branches: [{ branchId: 'b1', description: 'High' }],
        defaultBranch: { branchId: 'd1' },
      },
    })
    expect(validateBranch(branch)).toEqual({ isValid: true, label: 'High', branchId: 'b1' })
    const used1 = [edge('br', 'x', { label: 'High', branchId: 'b1' })]
    expect(validateBranch(branch, used1)).toEqual({
      isValid: true,
      label: 'Default',
      branchId: 'd1',
    })
    const used2 = [...used1, edge('br', 'y', { label: 'Default', branchId: 'd1' })]
    expect(validateBranch(branch, used2).errorKey).toBe('branch_all_branches_connected')
  })

  // Was AW-branch-blank: the validator matched used branches by description label,
  // so two blank-description branches collided and the second could never be
  // connected by drag. Fixed to match the picker path's branchId identity.
  it('matches used branches by branchId, so two blank descriptions do not collide', () => {
    const branch = n('br', 'branch', {
      configuration: {
        branches: [
          { branchId: 'b1', description: '' },
          { branchId: 'b2', description: '' },
        ],
      },
    })
    const used = [edge('br', 'x', { label: '', branchId: 'b1' })]
    expect(validateBranch(branch, used)).toEqual({ isValid: true, label: '', branchId: 'b2' })
  })
})

describe('availableLabelOptions', () => {
  it('lists the unused if_else labels', () => {
    const ifElse = n('if', 'if_else')
    expect(availableLabelOptions(ifElse, [edge('if', 'x', { label: 'true' })])).toEqual([
      { label: 'false' },
    ])
  })

  it('offers the merge both ports', () => {
    expect(availableLabelOptions(n('m', 'merge'))).toEqual([
      { label: 'success' },
      { label: 'timeout' },
    ])
  })

  it('offers the wait-until timeout port only with a valid maxWaitTime', () => {
    const cfg = { waitType: 'wait_until_condition_met' }
    expect(availableLabelOptions(n('w', 'wait_node', { configuration: cfg }))).toEqual([
      { label: 'success' },
    ])
    expect(
      availableLabelOptions(n('w', 'wait_node', { configuration: { ...cfg, maxWaitTime: 3 } }))
    ).toEqual([{ label: 'success' }, { label: 'timeout' }])
  })

  it('keys branch options on branchId, keeping unnamed branches distinct', () => {
    const branch = n('br', 'branch', {
      configuration: {
        branches: [
          { branchId: 'b1', description: '' },
          { branchId: 'b2', description: '' },
        ],
        defaultBranch: { branchId: 'd1' },
      },
    })
    const used = [edge('br', 'x', { label: '', branchId: 'b1' })]
    expect(availableLabelOptions(branch, used)).toEqual([
      { label: '', branchId: 'b2' },
      { label: 'Default', branchId: 'd1' },
    ])
  })

  it('returns nothing for a single-output node or no node', () => {
    expect(availableLabelOptions(n('a', 'action'))).toEqual([])
    expect(availableLabelOptions(null)).toEqual([])
  })
})

describe('wouldCreateCycle / hasValidMaxWaitTime', () => {
  it('detects a cycle through intermediate nodes', () => {
    const conns = [edge('a', 'b'), edge('b', 'c')]
    expect(wouldCreateCycle(conns, 'c', 'a')).toBe(true)
    expect(wouldCreateCycle(conns, 'a', 'c')).toBe(false)
  })

  it.each([
    [5, true],
    [0, false],
    ['3', true],
    ['', false],
    [null, false],
    [undefined, false],
    [{ value: 1 }, true],
  ])('maxWaitTime %p -> %p', (v, ok) => {
    expect(hasValidMaxWaitTime(v)).toBe(ok)
  })
})
