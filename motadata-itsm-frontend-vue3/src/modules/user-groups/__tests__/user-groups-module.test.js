import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))
vi.mock('../views/main.vue', () => ({ default: { name: 'Main', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'List', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'Create', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'Edit', template: '<div />' } }))

// .js extension is required by the missing-vue-extension semgrep rule for a
// hyphenated path bound to an uppercase name.
import UserGroupsModule from '../user-groups.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../user-groups-routes'

describe('UserGroupsModule', () => {
  it('extends BaseModule', () => {
    expect(new UserGroupsModule()).toBeInstanceOf(BaseModule)
  })

  it('exposes its module identity through the getters', () => {
    const m = new UserGroupsModule()
    expect(m.getName()).toBe('user-groups')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('user-groups-module')
    expect(m.getRoutePrefix()).toBe('user-groups')
    expect(m.getRouteNamePrefix()).toBe('admin.user-groups')
  })

  it('returns no top-level routes, being an admin child module', () => {
    expect(new UserGroupsModule().getRoutes()).toEqual([])
  })

  it('still holds the raw routes for the admin parent to nest', () => {
    expect(new UserGroupsModule().routes).toBe(routes)
  })

  it('builds a named route from the admin prefix', () => {
    expect(new UserGroupsModule().getRoute('create')).toEqual({ name: 'admin.user-groups.create' })
  })

  it('builds the bare prefix when no route name is given', () => {
    expect(new UserGroupsModule().getRoute()).toEqual({ name: 'admin.user-groups' })
  })

  it('merges extra route args into the built route', () => {
    expect(new UserGroupsModule().getRoute('edit', { params: { id: 4 } })).toEqual({
      name: 'admin.user-groups.edit',
      params: { id: 4 },
    })
  })
})

describe('user-groups config', () => {
  it('declares itself an admin child module', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('carries exactly the keys the module contract reads', () => {
    expect(Object.keys(config).sort()).toEqual(
      ['directRoutesAvailable', 'name', 'routeNamePrefix', 'routePrefix', 'translationKey'].sort()
    )
  })

  it('namespaces its route names under admin', () => {
    expect(config.routeNamePrefix.startsWith('admin.')).toBe(true)
  })
})

describe('user-groups routes', () => {
  const [shell] = routes
  const child = (suffix) => shell.children.find((c) => c.name.endsWith(suffix))

  it('mounts one shell holding every screen', () => {
    expect(routes).toHaveLength(1)
    expect(shell.path).toBe('user-groups')
    expect(shell.children).toHaveLength(3)
  })

  it('tags the shell for the breadcrumb without linking it', () => {
    expect(shell.meta).toMatchObject({
      moduleName: 'user-groups',
      breadcrumbKey: 'user',
      nonLinked: true,
    })
  })

  it('scopes every screen to a group type', () => {
    shell.children.forEach((c) => expect(c.path.startsWith(':groupType')).toBe(true))
  })

  it('names each route off the admin prefix', () => {
    expect(shell.children.map((c) => c.name)).toEqual([
      'admin.user-groups',
      'admin.user-groups.create',
      'admin.user-groups.edit',
    ])
  })

  it('orders the id route last so it cannot shadow create', () => {
    const paths = shell.children.map((c) => c.path)
    expect(paths.indexOf(':groupType/:id')).toBe(paths.length - 1)
  })

  it('titles the list from the group type and a pluralised group word', () => {
    const titleFn = child('user-groups').meta.titleFn
    const title = titleFn(
      { params: { groupType: 'technician' } },
      (k) => `t:${k}`,
      (k) => `p:${k}`
    )
    expect(title).toBe('t:technician p:group')
  })

  it('loads every screen lazily', () => {
    ;[shell, ...shell.children].forEach((r) => expect(typeof r.component).toBe('function'))
  })

  it.each([
    ['shell', 'Main'],
    ['list', 'List'],
    ['create', 'Create'],
    ['edit', 'Edit'],
  ])('resolves the %s component', async (which, name) => {
    const route = which === 'shell' ? shell : which === 'list' ? child('user-groups') : child(which)
    await expect(route.component()).resolves.toMatchObject({ default: { name } })
  })
})
