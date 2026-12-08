import { describe, it, expect } from 'vitest'
import {
  RELATIONSHIP_ADD_RELATION,
  GRAPH_CONFIG_DEFAULTS,
  resolveGraphConfig,
} from '../graph-config.js'

describe('graph-config', () => {
  describe('RELATIONSHIP_ADD_RELATION', () => {
    it('is a symbol, so it cannot collide with a provide key from elsewhere', () => {
      expect(typeof RELATIONSHIP_ADD_RELATION).toBe('symbol')
    })
  })

  describe('GRAPH_CONFIG_DEFAULTS', () => {
    it('is frozen — callers spread it, they must not mutate the shared object', () => {
      expect(Object.isFrozen(GRAPH_CONFIG_DEFAULTS)).toBe(true)
    })

    it('starts locked, matching the graph opening in a non-draggable state', () => {
      expect(GRAPH_CONFIG_DEFAULTS.locked).toBe(true)
    })

    it("matches the server's default graphViewSetting, so Reset agrees with a fresh user", () => {
      expect({ ...GRAPH_CONFIG_DEFAULTS }).toEqual({
        locked: true,
        nodeDistance: 160,
        repulsion: 3.9,
        gravity: 0.82,
        minZoom: 0.45,
        maxZoom: 4.5,
        labelWidth: 260,
      })
    })

    it('carries every key the settings drawer edits', () => {
      expect(Object.keys(GRAPH_CONFIG_DEFAULTS).sort()).toEqual([
        'gravity',
        'labelWidth',
        'locked',
        'maxZoom',
        'minZoom',
        'nodeDistance',
        'repulsion',
      ])
    })
  })

  describe('resolveGraphConfig', () => {
    it('returns the defaults when nothing was ever saved', () => {
      expect(resolveGraphConfig(undefined)).toEqual({ ...GRAPH_CONFIG_DEFAULTS })
    })

    it('returns a copy, so mutating the result cannot corrupt the frozen defaults', () => {
      const config = resolveGraphConfig(undefined)
      config.gravity = 99
      expect(GRAPH_CONFIG_DEFAULTS.gravity).toBe(0.82)
    })

    it('overlays saved values on top of the defaults', () => {
      const config = resolveGraphConfig({ gravity: 0.5, locked: false })
      expect(config.gravity).toBe(0.5)
      expect(config.locked).toBe(false)
      expect(config.labelWidth).toBe(GRAPH_CONFIG_DEFAULTS.labelWidth)
    })

    it.each([
      ['null', null],
      ['a number', 3],
      ['a string', 'x'],
    ])('ignores %s and keeps the defaults', (_label, saved) => {
      expect(resolveGraphConfig(saved)).toEqual({ ...GRAPH_CONFIG_DEFAULTS })
    })
  })
})
