import { describe, it, expect } from 'vitest'
import {
  getNodeColor,
  getPortColor,
  DEFAULT_NODE_COLOR,
  NODE_TYPE_COLOR,
  PORT_COLOR_BY_LABEL,
} from '../tokens'
import { colors } from '@utils/color'
import { NODE_TYPES } from '@constants/workflowTypes'

describe('new-ui/tokens', () => {
  it('maps each node type to an accent colour', () => {
    expect(getNodeColor(NODE_TYPES.trigger)).toBe(colors.primary)
    expect(getNodeColor(NODE_TYPES.action)).toBe(colors.success)
    expect(getNodeColor(NODE_TYPES.if_else)).toBe(colors.orange)
    expect(getNodeColor(NODE_TYPES.branch)).toBe(NODE_TYPE_COLOR[NODE_TYPES.branch])
  })

  it('falls back to the default colour for unknown types', () => {
    expect(getNodeColor('does-not-exist')).toBe(DEFAULT_NODE_COLOR)
    expect(getNodeColor(undefined)).toBe(DEFAULT_NODE_COLOR)
  })

  it('derives port colour from the connection label', () => {
    expect(getPortColor('true')).toBe(colors.success)
    expect(getPortColor('success')).toBe(colors.success)
    expect(getPortColor('false')).toBe(colors.error)
    expect(getPortColor('timeout')).toBe(colors.warning)
  })

  it('is case-insensitive and defaults unknown/empty labels to primary', () => {
    expect(getPortColor('TRUE')).toBe(PORT_COLOR_BY_LABEL.true)
    expect(getPortColor('Branch A')).toBe(colors.primary)
    expect(getPortColor('')).toBe(colors.primary)
    expect(getPortColor(undefined)).toBe(colors.primary)
  })
})
