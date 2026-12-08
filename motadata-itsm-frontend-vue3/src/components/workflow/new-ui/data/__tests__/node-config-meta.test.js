import { describe, it, expect } from 'vitest'
import { getNodeConfigMeta, NODE_CONFIG_META } from '../node-config-meta'
import { NODE_TYPES } from '@constants/workflowTypes'

describe('getNodeConfigMeta', () => {
  it('returns label key + subtitle key for each known node type', () => {
    Object.values(NODE_TYPES).forEach((type) => {
      if (!NODE_CONFIG_META[type]) return
      const meta = getNodeConfigMeta(type)
      expect(meta.labelKey).toBeTruthy()
      expect(typeof meta.subtitleKey).toBe('string')
    })
  })

  it('maps trigger correctly', () => {
    const meta = getNodeConfigMeta(NODE_TYPES.trigger)
    expect(meta.labelKey).toBe('trigger')
    expect(meta.subtitleKey.length).toBeGreaterThan(0)
  })

  it('falls back to the raw type for unknown node types', () => {
    expect(getNodeConfigMeta('mystery')).toEqual({ labelKey: 'mystery', subtitleKey: '' })
    expect(getNodeConfigMeta(undefined)).toEqual({ labelKey: '', subtitleKey: '' })
  })
})
