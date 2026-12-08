import { describe, it, expect, vi } from 'vitest'

vi.mock('@/modules/ai-management/views/main.vue', () => ({
  default: { name: 'ContainerStub', template: '<div/>' },
}))

import routes from '../ai-routes.js'
import ContainerView from '@/modules/ai-management/views/main.vue'

describe('ai-studio/ai-routes (top-level direct routes)', () => {
  // ── Top-level shape ──────────────────────────────────────────────────────
  it('exports two entries (ai-text-intelligence + governance)', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(2)
  })

  it('both parents use the shared ContainerView', async () => {
    // One shared thunk reference, so the container chunk is only fetched once.
    expect(routes[0].component).toBe(routes[1].component)
    expect(typeof routes[0].component).toBe('function')
    // Compare through the same dynamic-import path the routes module uses, so the
    // assertion holds whether or not vi.mock intercepts this specifier.
    const mod = await routes[0].component()
    const expected = await import('@/modules/ai-management/views/main.vue')
    expect(mod.default).toBe(expected.default)
  })

  it('both parents share the "ai" breadcrumbKey', () => {
    routes.forEach((r) => {
      expect(r.meta.breadcrumbKey).toBe('ai')
    })
  })

  // ── ai-text-intelligence route ──────────────────────────────────────────
  describe('ai-text-intelligence', () => {
    const r = routes.find((x) => x.path === 'ai-text-intelligence')

    it('exists', () => {
      expect(r).toBeDefined()
    })

    it('mounts at "ai-text-intelligence" path', () => {
      expect(r.path).toBe('ai-text-intelligence')
    })

    it('has meta.moduleName = "ai-text-intelligence"', () => {
      expect(r.meta.moduleName).toBe('ai-text-intelligence')
    })

    it('has exactly one child', () => {
      expect(r.children).toHaveLength(1)
    })

    it('child has empty path (mounts at parent)', () => {
      expect(r.children[0].path).toBe('')
    })

    it('child name is "admin.ai-text-intelligence"', () => {
      expect(r.children[0].name).toBe('admin.ai-text-intelligence')
    })

    it('child has meta.breadcrumbKey "ai_text_intelligence"', () => {
      expect(r.children[0].meta.breadcrumbKey).toBe('ai_text_intelligence')
    })

    it('child component is lazy-loaded', () => {
      expect(typeof r.children[0].component).toBe('function')
    })
  })

  // ── governance route ────────────────────────────────────────────────────
  describe('governance', () => {
    const r = routes.find((x) => x.path === 'governance')

    it('exists', () => {
      expect(r).toBeDefined()
    })

    it('mounts at "governance" path', () => {
      expect(r.path).toBe('governance')
    })

    it('has meta.moduleName = "governance"', () => {
      expect(r.meta.moduleName).toBe('governance')
    })

    it('has exactly one child', () => {
      expect(r.children).toHaveLength(1)
    })

    it('child has empty path', () => {
      expect(r.children[0].path).toBe('')
    })

    it('child name is "admin.governance"', () => {
      expect(r.children[0].name).toBe('admin.governance')
    })

    it('child has meta.breadcrumbKey "governance"', () => {
      expect(r.children[0].meta.breadcrumbKey).toBe('governance')
    })

    it('child component is lazy-loaded', () => {
      expect(typeof r.children[0].component).toBe('function')
    })
  })

  // ── Uniqueness ─────────────────────────────────────────────────────────
  it('parent paths are unique', () => {
    const paths = routes.map((r) => r.path)
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('child route names are unique across both parents', () => {
    const names = routes.flatMap((r) => r.children.map((c) => c.name))
    expect(new Set(names).size).toBe(names.length)
  })

  // ── Lazy loading contract ──────────────────────────────────────────────
  it('all child components are functions (code-split thunks)', () => {
    routes.forEach((r) => {
      r.children.forEach((c) => {
        expect(typeof c.component).toBe('function')
      })
    })
  })

  it('child component thunks return Promises when invoked', () => {
    // Invoke each thunk to exercise the dynamic import() body for coverage.
    routes.forEach((r) => {
      r.children.forEach((c) => {
        const result = c.component()
        expect(result).toBeInstanceOf(Promise)
        result.catch(() => {}) // silence — the .vue resolve may fail in test env
      })
    })
  })
})

/**
 * Same gap as the ai-studio routes: the thunks are proven lazy but not proven to
 * point anywhere in particular. These pin each direct route to its real view.
 */
vi.mock('@/modules/ai-management/views/ai-text-intelligence/text-intelligence.vue', () => ({
  default: { name: 'TextIntelligenceStub', template: '<div/>' },
}))
vi.mock('@/modules/ai-management/views/governance/governance.vue', () => ({
  default: { name: 'GovernanceStub', template: '<div/>' },
}))

describe('ai-routes resolved targets', () => {
  const parentByPath = (path) => routes.find((r) => r.path === path)

  it('resolves ai-text-intelligence to the text intelligence view', async () => {
    const mod = await parentByPath('ai-text-intelligence').children[0].component()
    expect(mod.default.name).toBe('TextIntelligenceStub')
  })

  it('resolves governance to the governance view', async () => {
    const mod = await parentByPath('governance').children[0].component()
    expect(mod.default.name).toBe('GovernanceStub')
  })

  it('registers both as direct routes with no shared parent module', () => {
    // these mount straight under setting, so neither carries a routePrefix segment
    expect(routes.map((r) => r.path)).toEqual(['ai-text-intelligence', 'governance'])
    routes.forEach((r) => expect(r.name).toBeUndefined())
  })

  it('names each child under the admin namespace', () => {
    expect(routes.map((r) => r.children[0].name)).toEqual([
      'admin.ai-text-intelligence',
      'admin.governance',
    ])
  })
})
