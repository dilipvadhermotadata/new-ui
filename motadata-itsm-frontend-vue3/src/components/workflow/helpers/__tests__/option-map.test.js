import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

import { NODE_TYPE_ICON_MAP } from '../option-map'

describe('workflow/helpers/option-map', () => {
  describe('NODE_TYPE_ICON_MAP', () => {
    it('exposes the canonical 7 node types', () => {
      expect(Object.keys(NODE_TYPE_ICON_MAP).sort()).toEqual(
        ['action', 'branch', 'if_else', 'loop', 'merge', 'trigger', 'wait_node'].sort()
      )
    })

    it('every value is a non-empty string (used as icon name)', () => {
      Object.values(NODE_TYPE_ICON_MAP).forEach((icon) => {
        expect(typeof icon).toBe('string')
        expect(icon.length).toBeGreaterThan(0)
      })
    })

    it('icon name matches the key (1:1 contract)', () => {
      Object.entries(NODE_TYPE_ICON_MAP).forEach(([key, value]) => {
        expect(value).toBe(key)
      })
    })

    it('contains every executable node type used by canvas', () => {
      expect(NODE_TYPE_ICON_MAP.trigger).toBe('trigger')
      expect(NODE_TYPE_ICON_MAP.action).toBe('action')
      expect(NODE_TYPE_ICON_MAP.if_else).toBe('if_else')
      expect(NODE_TYPE_ICON_MAP.loop).toBe('loop')
    })

    it('contains every flow-control node type', () => {
      expect(NODE_TYPE_ICON_MAP.branch).toBe('branch')
      expect(NODE_TYPE_ICON_MAP.merge).toBe('merge')
      expect(NODE_TYPE_ICON_MAP.wait_node).toBe('wait_node')
    })

    it('icon values are unique (no duplicate icons across types)', () => {
      const values = Object.values(NODE_TYPE_ICON_MAP)
      expect(new Set(values).size).toBe(values.length)
    })
  })
})
