/**
 * Test type: Unit (constants + pure mapper)
 * Covers: the workflow constant tables, and nodeTypeFromAction — shared by
 * NodeEditDrawer and LoopNode when the picker hands back a chosen action.
 */
import { describe, it, expect } from 'vitest'
import {
  NODE_TYPES,
  nodeTypeFromAction,
  CONNECTION_TYPES,
  NODE_ACTIONS,
  NODE_TYPES_DEFAULT_CONFIGURATION,
  IF_ELSE_OPTIONS,
  MERGE_OPTIONS,
} from '../workflowTypes'

describe('nodeTypeFromAction', () => {
  it.each([
    ['if_else', NODE_TYPES.if_else],
    ['loop', NODE_TYPES.loop],
    ['branch', NODE_TYPES.branch],
    ['merge', NODE_TYPES.merge],
  ])('maps the %s control-flow action to its own node type', (action, expected) => {
    expect(nodeTypeFromAction(action)).toBe(expected)
  })

  it.each(['wait_for', 'wait_until'])(
    'collapses %s onto wait_node — the distinction lives in configuration.waitType',
    (action) => {
      expect(nodeTypeFromAction(action)).toBe(NODE_TYPES.wait_node)
    }
  )

  it.each(['create_entry', 'send_an_email', 'get_records', undefined])(
    'treats %s as a plain action node',
    (action) => {
      expect(nodeTypeFromAction(action)).toBe(NODE_TYPES.action)
    }
  )
})

describe('NODE_TYPES', () => {
  it('exposes the node type keys', () => {
    expect(Object.keys(NODE_TYPES).sort()).toEqual([
      'action',
      'branch',
      'if_else',
      'loop',
      'merge',
      'trigger',
      'wait_for',
      'wait_node',
      'wait_until',
    ])
  })

  it('maps each distinct node type to its own string', () => {
    expect(NODE_TYPES.trigger).toBe('trigger')
    expect(NODE_TYPES.if_else).toBe('if_else')
    expect(NODE_TYPES.action).toBe('action')
    expect(NODE_TYPES.branch).toBe('branch')
    expect(NODE_TYPES.merge).toBe('merge')
    expect(NODE_TYPES.loop).toBe('loop')
  })

  // wait_for and wait_until are aliases, not separate node types -- all three
  // collapse onto the single persisted 'wait_node' value.
  it('aliases every wait variant onto wait_node', () => {
    expect(NODE_TYPES.wait_node).toBe('wait_node')
    expect(NODE_TYPES.wait_for).toBe('wait_node')
    expect(NODE_TYPES.wait_until).toBe('wait_node')
  })

  it('has seven distinct values across its nine keys', () => {
    expect(new Set(Object.values(NODE_TYPES)).size).toBe(7)
  })

  it('gives every entry a non-empty string value', () => {
    Object.values(NODE_TYPES).forEach((v) => {
      expect(typeof v).toBe('string')
      expect(v.length).toBeGreaterThan(0)
    })
  })
})

describe('CONNECTION_TYPES', () => {
  it('lists the four connection kinds', () => {
    expect(CONNECTION_TYPES).toEqual({
      SUCCESS: 'success',
      FAILURE: 'failure',
      CONDITION: 'condition',
      DEFAULT: 'default',
    })
  })

  it('keys in upper case and values in lower case', () => {
    Object.entries(CONNECTION_TYPES).forEach(([k, v]) => {
      expect(k).toBe(k.toUpperCase())
      expect(v).toBe(v.toLowerCase())
    })
  })

  it('has no duplicate values', () => {
    const values = Object.values(CONNECTION_TYPES)
    expect(new Set(values).size).toBe(values.length)
  })
})

describe('NODE_ACTIONS', () => {
  it('lists the four node actions', () => {
    expect(NODE_ACTIONS).toEqual({
      EDIT: 'edit',
      CLONE: 'clone',
      REPLACE: 'replace',
      SWAP: 'swap',
    })
  })

  it('has no duplicate values', () => {
    const values = Object.values(NODE_ACTIONS)
    expect(new Set(values).size).toBe(values.length)
  })
})

describe('NODE_TYPES_DEFAULT_CONFIGURATION', () => {
  it('is keyed by node type', () => {
    Object.keys(NODE_TYPES_DEFAULT_CONFIGURATION).forEach((key) => {
      expect(Object.values(NODE_TYPES)).toContain(key)
    })
  })

  it('wraps every default in a configuration object', () => {
    Object.entries(NODE_TYPES_DEFAULT_CONFIGURATION).forEach(([key, value]) => {
      expect(value, key).toHaveProperty('configuration')
      expect(value.configuration, key).toBeInstanceOf(Object)
    })
  })

  it('gives the trigger an empty condition scaffold', () => {
    expect(NODE_TYPES_DEFAULT_CONFIGURATION.trigger.configuration.condition).toEqual({
      groups: [],
      operators: [],
    })
  })

  it('gives if_else its own condition scaffold', () => {
    expect(NODE_TYPES_DEFAULT_CONFIGURATION.if_else.configuration).toHaveProperty('condition')
  })

  it('does not share one configuration object between two node types', () => {
    const configs = Object.values(NODE_TYPES_DEFAULT_CONFIGURATION).map((v) => v.configuration)
    expect(new Set(configs).size).toBe(configs.length)
  })
})

describe('IF_ELSE_OPTIONS and MERGE_OPTIONS', () => {
  // Both are plain string arrays, not option objects -- the branch labels are
  // resolved for display elsewhere.
  it.each([
    ['IF_ELSE_OPTIONS', IF_ELSE_OPTIONS],
    ['MERGE_OPTIONS', MERGE_OPTIONS],
  ])('%s is a non-empty array of strings', (label, options) => {
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBeGreaterThan(0)
    options.forEach((o) => expect(typeof o).toBe('string'))
  })

  it.each([
    ['IF_ELSE_OPTIONS', IF_ELSE_OPTIONS],
    ['MERGE_OPTIONS', MERGE_OPTIONS],
  ])('%s has no duplicate entries', (label, options) => {
    expect(new Set(options).size).toBe(options.length)
  })

  it('offers the two if/else branch outcomes', () => {
    expect(IF_ELSE_OPTIONS).toEqual(['true', 'false'])
  })

  it('offers the two merge outcomes', () => {
    expect(MERGE_OPTIONS).toEqual(['timeout', 'success'])
  })

  it('keeps the if/else outcomes as strings, not booleans', () => {
    IF_ELSE_OPTIONS.forEach((o) => expect(typeof o).toBe('string'))
    expect(IF_ELSE_OPTIONS).not.toContain(true)
  })
})
