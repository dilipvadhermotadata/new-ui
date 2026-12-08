import { describe, it, expect, vi } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))
vi.mock('../translators', () => ({ __rootTc: (k) => k }))

import { ITEM_META, SUBMODULE_META } from '../meta'

const securityChildren = ITEM_META.security.children
const sslChild = securityChildren.find((c) => c.key === 'ssl-certificate')

// Mirrors childCtx in use-admin-modules.js
const ctx = (overrides = {}) => ({
  modules: [],
  allowed: [],
  hasModule: () => false,
  hasPermission: () => false,
  multiTenant: false,
  msp: false,
  enableMsp: false,
  aiEnabled: false,
  gdpr: false,
  isSaas: false,
  defaultTenant: false,
  qrCodeSupport: false,
  ...overrides,
})

describe('admin hub meta — ssl-certificate entry', () => {
  it('is registered under the security category', () => {
    expect(sslChild).toBeDefined()
  })

  it('deep-links to the security page ssl_certificate tab', () => {
    expect(sslChild.query).toEqual({ tab: 'ssl_certificate' })
  })

  it('uses the ssl_certificate title key', () => {
    expect(sslChild.titleKey).toBe('ssl_certificate')
  })

  it('has a submodule description key so the hub card renders a subtitle', () => {
    expect(SUBMODULE_META['ssl-certificate']).toBe('admin_hub_submodule_ssl_certificate')
  })

  it('sits alongside ip-address-restriction, matching the tab order on the page', () => {
    const keys = securityChildren.map((c) => c.key)
    expect(keys.indexOf('ssl-certificate')).toBe(keys.indexOf('ip-address-restriction') + 1)
  })

  describe('SaaS gating', () => {
    it('is visible on an on-prem deployment', () => {
      expect(sslChild.isVisible(ctx({ isSaas: false }))).toBe(true)
    })

    it('is hidden on SaaS, where there is no Application Service to secure', () => {
      expect(sslChild.isVisible(ctx({ isSaas: true }))).toBe(false)
    })

    it('gates only on isSaas, not on licensed modules or permissions', () => {
      expect(sslChild.isVisible(ctx({ isSaas: false, modules: [], allowed: [] }))).toBe(true)
    })

    it('uses the same predicate shape as its sibling gated entries', () => {
      const gated = securityChildren.filter((c) => typeof c.isVisible === 'function')
      expect(gated.length).toBeGreaterThan(1)
      gated.forEach((child) => {
        expect(() => child.isVisible(ctx())).not.toThrow()
      })
    })
  })
})

describe('admin hub meta — visibility predicates', () => {
  const gatedEntries = []
  Object.entries(ITEM_META).forEach(([itemKey, item]) => {
    ;(item.children || []).forEach((child) => {
      if (typeof child.isVisible === 'function') {
        gatedEntries.push({ id: `${itemKey}/${child.key}`, child })
      }
    })
  })

  const open = () =>
    ctx({
      hasModule: () => true,
      hasPermission: () => true,
      multiTenant: true,
      enableMsp: true,
      gdpr: true,
      defaultTenant: true,
      qrCodeSupport: true,
    })
  const closed = () => ctx({ isSaas: true })

  it('has gated child entries to evaluate', () => {
    expect(gatedEntries.length).toBeGreaterThan(20)
  })

  it('every gated child is visible when licences, permissions and flags are all on', () => {
    const hidden = gatedEntries.filter((e) => !e.child.isVisible(open())).map((e) => e.id)
    expect(hidden).toEqual([])
  })

  it('every gated child is hidden when nothing is licensed or enabled and the host is SaaS', () => {
    const shown = gatedEntries.filter((e) => e.child.isVisible(closed())).map((e) => e.id)
    expect(shown).toEqual([])
  })

  it('module-gated children check the licensed modules via hasModule', () => {
    const asked = []
    const probe = ctx({
      hasModule: (...mods) => {
        asked.push(mods)
        return false
      },
    })
    gatedEntries.forEach((e) => e.child.isVisible(probe))
    expect(asked.length).toBeGreaterThan(10)
    expect(asked.every((mods) => mods.length > 0)).toBe(true)
  })

  it.each([['multiTenant'], ['gdpr'], ['enableMsp'], ['qrCodeSupport']])(
    '%s alone makes at least one child visible',
    (flag) => {
      const shown = gatedEntries.filter((e) => e.child.isVisible(ctx({ [flag]: true })))
      expect(shown.length).toBeGreaterThan(0)
    }
  )

  it('default-tenant children also need a non-SaaS host', () => {
    const only = (overrides) =>
      gatedEntries.filter((e) => e.child.isVisible(ctx({ defaultTenant: true, ...overrides })))
    expect(only({ isSaas: false }).length).toBeGreaterThan(0)
    expect(only({ isSaas: true }).length).toBe(0)
  })

  it('digital-signature children are gated by their manage permissions', () => {
    const asked = []
    const probe = ctx({
      isSaas: true,
      hasPermission: (p) => {
        asked.push(p)
        return p === 'digital-signature.provider.manage'
      },
    })
    const shown = gatedEntries.filter((e) => e.child.isVisible(probe)).map((e) => e.id)
    expect(asked).toEqual(
      expect.arrayContaining([
        'digital-signature.provider.manage',
        'digital-signature.template.manage',
      ])
    )
    expect(shown.length).toBe(1)
  })

  describe('asset-preference title', () => {
    const entry = Object.values(ITEM_META)
      .flatMap((item) => item.children || [])
      .find((c) => c.key === 'asset-preference')
    const withModules = (...mods) =>
      ctx({ hasModule: (...asked) => asked.some((m) => mods.includes(m)) })

    it('names both asset and cmdb when both are licensed', () => {
      expect(entry.title(withModules('asset', 'cmdb'))).toBe('asset / cmdb preference')
    })

    it('names only asset when cmdb is not licensed', () => {
      expect(entry.title(withModules('asset'))).toBe('asset preference')
    })

    it('names only cmdb when asset is not licensed', () => {
      expect(entry.title(withModules('cmdb'))).toBe('cmdb preference')
    })

    it('falls back to the bare preference label when neither is licensed', () => {
      expect(entry.title(withModules())).toBe('preference')
    })

    it('is visible when either module is licensed', () => {
      expect(entry.isVisible(withModules('cmdb'))).toBe(true)
      expect(entry.isVisible(withModules())).toBe(false)
    })
  })
})
