/**
 * Test type: Unit (pure functions)
 * Covers: admin/admin-module-map/helpers.js
 *   - buildChild inherits parent route name and merges query overrides
 *   - buildChild keeps a fully-qualified child.action.name as-is
 *   - buildChild recurses into grandchildren, each deriving from the child action
 *   - __printTemplateChildren generates one entry per type with the expected key pattern
 *   - __printTemplateChildren isVisible predicate checks both hasPermission and hasModule
 */
import { describe, it, expect, vi } from 'vitest'

// ── Mocks required by helpers.js ──────────────────────────────────────────────

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    CHANGE: 'change',
    PURCHASE: 'purchase',
    ASSET: 'asset',
    ASSET_MOVEMENT: 'asset_movement',
  },
}))

vi.mock('@modules', () => ({
  default: {
    getModuleRoute: vi.fn((mod, route, args) => ({
      name: route ? `${mod}.${route}` : mod,
      ...(args || {}),
    })),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
  getModuleTranslator: () => (key) => key,
  getModulePluaralTranslator: () => (key) => key,
}))

vi.mock('../translators', () => ({
  __rootTc: (key) => key,
  __rootT: (key) => key,
  __mt: (key) => key,
}))

vi.mock('../../config', () => ({
  default: {
    name: 'admin',
    translationKey: 'admin-module',
    routePrefix: 'admin',
    routeNamePrefix: 'admin',
  },
}))

import { buildChild, __printTemplateChildren } from '../helpers'

// ── buildChild ────────────────────────────────────────────────────────────────

describe('admin-module-map/helpers.js — buildChild', () => {
  const parentAction = { name: 'admin.request-management', query: { tab: 'general' } }

  it('produces child with the correct key', () => {
    const child = buildChild(parentAction, { key: 'child-a', titleKey: 'child_a' })
    expect(child.key).toBe('child-a')
  })

  it('derives route from parent when child has no own action.name', () => {
    const child = buildChild(parentAction, {
      key: 'child-a',
      titleKey: 'child_a',
      query: { tab: 'sla' },
    })
    expect(child.action.name).toBe(parentAction.name)
  })

  it('merges child query on top of parent query', () => {
    const child = buildChild(parentAction, { key: 'c', titleKey: 't', query: { tab: 'sla' } })
    expect(child.action.query).toEqual({ tab: 'sla' })
  })

  it('keeps parent query fields not overridden by child', () => {
    const parent = { name: 'admin.page', query: { mode: 'edit', tab: 'general' } }
    const child = buildChild(parent, { key: 'c', titleKey: 't', query: { tab: 'sla' } })
    expect(child.action.query).toEqual({ mode: 'edit', tab: 'sla' })
  })

  it('keeps a fully-qualified child action.name as-is (does not derive from parent)', () => {
    const child = buildChild(parentAction, {
      key: 'x',
      titleKey: 't',
      action: { name: 'some.other.route' },
    })
    expect(child.action.name).toBe('some.other.route')
  })

  it('sets isVisible to null when child has no isVisible', () => {
    const child = buildChild(parentAction, { key: 'k', titleKey: 't' })
    expect(child.isVisible).toBeNull()
  })

  it('preserves the isVisible predicate from the child descriptor', () => {
    const pred = () => true
    const child = buildChild(parentAction, { key: 'k', titleKey: 't', isVisible: pred })
    expect(child.isVisible).toBe(pred)
  })

  it('recursively builds grandchildren, each deriving from the child action', () => {
    const descriptor = {
      key: 'parent-child',
      titleKey: 'pc',
      query: { tab: 'overview' },
      children: [{ key: 'grandchild', titleKey: 'gc', query: { sub: 'x' } }],
    }
    const child = buildChild(parentAction, descriptor)
    expect(child.children).toHaveLength(1)
    expect(child.children[0].key).toBe('grandchild')
    // Grandchild merges on top of child's derived action
    expect(child.children[0].action.query).toMatchObject({ sub: 'x' })
  })

  it('produces no children property when child has no children', () => {
    const child = buildChild(parentAction, { key: 'leaf', titleKey: 't' })
    expect(child.children).toBeUndefined()
  })

  it('uses child title directly when titleKey is absent but title is given', () => {
    const child = buildChild(parentAction, { key: 'c', title: 'Direct Title' })
    expect(child.title).toBe('Direct Title')
  })
})

// ── __printTemplateChildren ───────────────────────────────────────────────────

describe('admin-module-map/helpers.js — __printTemplateChildren', () => {
  it('returns one entry per type passed', () => {
    const children = __printTemplateChildren('request', 'change')
    expect(children).toHaveLength(2)
  })

  it('generates key pattern "print-template-<type>"', () => {
    const [child] = __printTemplateChildren('request')
    expect(child.key).toBe('print-template-request')
  })

  it('isVisible returns true when the context has both permission and module', () => {
    const [child] = __printTemplateChildren('request')
    const ctx = {
      hasPermission: (p) => p === 'admin.request_management',
      hasModule: (m) => m === 'request',
    }
    expect(child.isVisible(ctx)).toBe(true)
  })

  it('isVisible returns false when hasPermission fails', () => {
    const [child] = __printTemplateChildren('request')
    const ctx = {
      hasPermission: () => false,
      hasModule: () => true,
    }
    expect(child.isVisible(ctx)).toBe(false)
  })

  it('isVisible returns false when hasModule fails', () => {
    const [child] = __printTemplateChildren('request')
    const ctx = {
      hasPermission: () => true,
      hasModule: () => false,
    }
    expect(child.isVisible(ctx)).toBe(false)
  })

  it('generates correct permission for each known type', () => {
    const types = ['request', 'change', 'purchase', 'asset', 'asset_movement']
    const expectedPermissions = {
      request: 'admin.request_management',
      change: 'admin.change_management',
      purchase: 'admin.purchase_management',
      asset: 'admin.asset_management',
      asset_movement: 'admin.asset_management',
    }
    types.forEach((type) => {
      const [child] = __printTemplateChildren(type)
      const receivedPermissions = []
      const ctx = {
        hasPermission: (p) => {
          receivedPermissions.push(p)
          return true
        },
        hasModule: () => true,
      }
      child.isVisible(ctx)
      expect(receivedPermissions).toContain(expectedPermissions[type])
    })
  })
})
