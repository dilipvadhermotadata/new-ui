import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'OsDeploymentMain', template: '<div />' } }))
vi.mock('../views/deployment/list.vue', () => ({
  default: { name: 'DeploymentList', template: '<div />' },
}))
vi.mock('../views/deployment/create.vue', () => ({
  default: { name: 'DeploymentCreate', template: '<div />' },
}))
vi.mock('../views/deployment/view.vue', () => ({
  default: { name: 'DeploymentView', template: '<div />' },
}))
vi.mock('../views/images/list.vue', () => ({
  default: { name: 'ImagesList', template: '<div />' },
}))
vi.mock('../views/images/add.vue', () => ({ default: { name: 'ImagesAdd', template: '<div />' } }))

import routes from '../os-deployment-routes.js'

describe('os-deployment-routes', () => {
  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('has the correct path', () => {
      expect(parent.path).toBe('os-deployment')
    })

    it('has a lazy-loaded component', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('has correct meta moduleName', () => {
      expect(parent.meta.moduleName).toBe('os-deployment')
    })

    it('has correct meta breadcrumbKey', () => {
      expect(parent.meta.breadcrumbKey).toBe('os_deployment')
    })

    it('is non-linked', () => {
      expect(parent.meta.nonLinked).toBe(true)
    })

    it('has 5 children', () => {
      expect(Array.isArray(parent.children)).toBe(true)
      expect(parent.children).toHaveLength(5)
    })
  })

  describe('child routes', () => {
    const children = routes[0].children
    const byName = (name) => children.find((c) => c.name === name)

    it('all child route names are unique', () => {
      const names = children.map((c) => c.name)
      expect(new Set(names).size).toBe(names.length)
    })

    it('every child has a lazy-loaded component', () => {
      children.forEach((child) => {
        expect(typeof child.component).toBe('function')
      })
    })

    it('deployment-list: path/name correct', () => {
      const child = byName('os-deployment.deployment-list')
      expect(child).toBeDefined()
      expect(child.path).toBe('deployment')
      expect(typeof child.component).toBe('function')
    })

    it('deployment-list: meta.titleFn returns translator("deployment")', () => {
      const child = byName('os-deployment.deployment-list')
      expect(typeof child.meta.titleFn).toBe('function')
      const translator = (k) => `T(${k})`
      expect(child.meta.titleFn(undefined, translator)).toBe('T(deployment)')
    })

    it('deployment-list: meta.descriptionFn returns translator("os_deployment_desc")', () => {
      const child = byName('os-deployment.deployment-list')
      expect(typeof child.meta.descriptionFn).toBe('function')
      const translator = (k) => `D(${k})`
      expect(child.meta.descriptionFn(undefined, translator)).toBe('D(os_deployment_desc)')
    })

    it('deployment-create: path/name/meta correct', () => {
      const child = byName('os-deployment.deployment-create')
      expect(child).toBeDefined()
      expect(child.path).toBe('deployment/create')
      expect(child.meta.breadcrumbKey).toBe('create_deployment')
    })

    it('deployment-detail: path/name correct', () => {
      const child = byName('os-deployment.deployment-detail')
      expect(child).toBeDefined()
      expect(child.path).toBe('deployment/:id')
    })

    it('image-list: path/name/meta correct', () => {
      const child = byName('os-deployment.image-list')
      expect(child).toBeDefined()
      expect(child.path).toBe('images')
      expect(child.meta.breadcrumbKey).toBe('images')
      expect(typeof child.meta.descriptionFn).toBe('function')
    })

    it('image-list: meta.descriptionFn returns translator("os_deployment_images_desc")', () => {
      const child = byName('os-deployment.image-list')
      const translator = (k) => `X(${k})`
      expect(child.meta.descriptionFn(undefined, translator)).toBe('X(os_deployment_images_desc)')
    })

    it('image-add: path/name/meta correct', () => {
      const child = byName('os-deployment.image-add')
      expect(child).toBeDefined()
      expect(child.path).toBe('images/add')
      expect(child.meta.breadcrumbKey).toBe('image')
    })
  })
})

describe('os-deployment-routes lazy component loaders', () => {
  const parent = routes[0]
  const childByName = (suffix) => parent.children.find((c) => c.name === `os-deployment.${suffix}`)

  it('resolves the parent route to the module shell', async () => {
    const mod = await parent.component()
    expect(mod.default.name).toBe('OsDeploymentMain')
  })

  it.each([
    ['deployment-list', 'DeploymentList'],
    ['deployment-create', 'DeploymentCreate'],
    ['deployment-detail', 'DeploymentView'],
    ['image-list', 'ImagesList'],
    ['image-add', 'ImagesAdd'],
  ])('resolves %s to %s', async (routeSuffix, componentName) => {
    const child = childByName(routeSuffix)
    expect(child).toBeTruthy()

    const mod = await child.component()

    expect(mod.default.name).toBe(componentName)
  })
})
