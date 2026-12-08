import { describe, it, expect, vi } from 'vitest'

vi.mock('@/modules/ai-management/views/main.vue', () => ({
  default: { name: 'ContainerStub', template: '<div/>' },
}))

import routes from '../ai-studio-routes.js'
import ContainerView from '@/modules/ai-management/views/main.vue'
import config from '../config'

describe('ai-studio-routes', () => {
  // ── Top-level shape ──────────────────────────────────────────────────────
  it('exports an array with exactly one container entry', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('mounts the container at the route prefix from config', () => {
    expect(routes[0].path).toBe('ai-studio')
    expect(routes[0].path).toBe(config.routePrefix)
  })

  it('attaches the container component lazily', async () => {
    expect(typeof routes[0].component).toBe('function')
    expect((await routes[0].component()).default).toBe(ContainerView)
  })

  it('attaches the expected meta on the container', () => {
    expect(routes[0].meta).toEqual({ moduleName: 'ai-studio', breadcrumbKey: 'ai' })
  })

  // ── Child route inventory ───────────────────────────────────────────────
  it('declares exactly the documented child routes (path order)', () => {
    const childPaths = routes[0].children.map((c) => c.path)
    expect(childPaths).toEqual(['', 'edit/:id', 'edit-team/:id', 'view/:id', 'view-team/:id'])
  })

  it('all 5 children have a name', () => {
    routes[0].children.forEach((c) => {
      expect(typeof c.name).toBe('string')
      expect(c.name.length).toBeGreaterThan(0)
    })
  })

  // ── Per-child name composition (uses config.routeNamePrefix) ────────────
  const expectedNames = {
    '': 'admin.ai-studio',
    'edit/:id': 'admin.ai-studio.edit',
    'edit-team/:id': 'admin.ai-studio.edit-team',
    'view/:id': 'admin.ai-studio.view',
    'view-team/:id': 'admin.ai-studio.view-team',
  }

  Object.entries(expectedNames).forEach(([path, name]) => {
    it(`child route "${path}" has name "${name}"`, () => {
      const child = routes[0].children.find((c) => c.path === path)
      expect(child).toBeDefined()
      expect(child.name).toBe(name)
    })
  })

  // ── Per-child breadcrumbKey ─────────────────────────────────────────────
  const expectedBreadcrumbs = {
    '': 'ai_studio',
    'edit/:id': 'edit_agent',
    'edit-team/:id': 'edit_team',
    'view/:id': 'view_agent',
    'view-team/:id': 'view_team',
  }

  Object.entries(expectedBreadcrumbs).forEach(([path, key]) => {
    it(`child route "${path}" has meta.breadcrumbKey "${key}"`, () => {
      const child = routes[0].children.find((c) => c.path === path)
      expect(child.meta.breadcrumbKey).toBe(key)
    })
  })

  // ── Lazy loading ────────────────────────────────────────────────────────
  it('lazy-loads each child component (function for code-splitting)', () => {
    routes[0].children.forEach((c) => {
      expect(typeof c.component).toBe('function')
    })
  })

  it('child component thunks return Promises when invoked', () => {
    // Invoke each thunk to exercise the dynamic import() expression body for
    // coverage. We don't await — that would trigger vite resolving the .vue
    // file. Catch the rejection so it's not unhandled.
    routes[0].children.forEach((c) => {
      const result = c.component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {}) // silence — the .vue resolve may fail in test env
    })
  })

  it('namespaces every child route name under admin.ai-studio', () => {
    routes[0].children.forEach((c) => {
      expect(c.name.startsWith('admin.ai-studio')).toBe(true)
    })
  })

  // ── Route name uniqueness ───────────────────────────────────────────────
  it('all child route names are unique', () => {
    const names = routes[0].children.map((c) => c.name)
    const unique = new Set(names)
    expect(unique.size).toBe(names.length)
  })

  it('all child paths are unique', () => {
    const paths = routes[0].children.map((c) => c.path)
    const unique = new Set(paths)
    expect(unique.size).toBe(paths.length)
  })
})

/**
 * The thunk test above proves each child lazy-loads, but not *what* it loads —
 * a route repointed at the wrong view would still pass. These resolve each
 * loader against a mocked target and assert the component that comes back.
 */
vi.mock('@/modules/ai-management/views/ai-studio/ai-studio.vue', () => ({
  default: { name: 'AiStudioListStub', template: '<div/>' },
}))
vi.mock('@/modules/ai-management/views/ai-studio/edit.vue', () => ({
  default: { name: 'AiStudioEditStub', template: '<div/>' },
}))
vi.mock('@/modules/ai-management/views/ai-studio/edit-team.vue', () => ({
  default: { name: 'AiStudioEditTeamStub', template: '<div/>' },
}))
vi.mock('@/modules/ai-management/views/ai-studio/view.vue', () => ({
  default: { name: 'AiStudioViewStub', template: '<div/>' },
}))
vi.mock('@/modules/ai-management/views/ai-studio/view-team.vue', () => ({
  default: { name: 'AiStudioViewTeamStub', template: '<div/>' },
}))

describe('ai-studio-routes resolved targets', () => {
  const childByPath = (path) => routes[0].children.find((c) => c.path === path)

  it.each([
    ['', 'AiStudioListStub'],
    ['edit/:id', 'AiStudioEditStub'],
    ['edit-team/:id', 'AiStudioEditTeamStub'],
    ['view/:id', 'AiStudioViewStub'],
    ['view-team/:id', 'AiStudioViewTeamStub'],
  ])('route "%s" resolves to %s', async (path, componentName) => {
    const child = childByPath(path)
    expect(child).toBeTruthy()

    const mod = await child.component()

    expect(mod.default.name).toBe(componentName)
  })

  it('keeps the sidebar on the edit routes only', () => {
    expect(childByPath('edit/:id').meta.keepSidebar).toBe(true)
    expect(childByPath('edit-team/:id').meta.keepSidebar).toBe(true)
    expect(childByPath('view/:id').meta.keepSidebar).toBeUndefined()
    expect(childByPath('view-team/:id').meta.keepSidebar).toBeUndefined()
    expect(childByPath('').meta.keepSidebar).toBeUndefined()
  })

  it('exposes no create routes — they are disabled by requirement', () => {
    const names = routes[0].children.map((c) => c.name)
    expect(names).not.toContain('admin.ai-studio.create')
    expect(names).not.toContain('admin.ai-studio.create-team')
  })
})
