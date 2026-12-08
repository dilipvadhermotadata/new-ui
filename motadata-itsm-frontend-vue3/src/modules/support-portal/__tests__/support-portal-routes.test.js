import { describe, it, expect } from 'vitest'
import routes from '../support-portal-routes'

describe('support-portal-routes', () => {
  const parentRoute = routes[0]
  const children = parentRoute.children

  it('exports an array with one parent route', () => {
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('/support-portal')
  })

  it('parent route has correct meta', () => {
    expect(parentRoute.meta.moduleName).toBe('support-portal')
    expect(parentRoute.meta.layout).toBe('SupportPortalLayout')
  })

  it('parent route has a component', () => {
    expect(parentRoute.component).toBeDefined()
  })

  it('has children routes defined', () => {
    expect(children.length).toBeGreaterThan(0)
  })

  describe('landing route', () => {
    const landing = children.find((r) => r.name === 'support-portal')
    it('exists with empty path', () => {
      expect(landing).toBeDefined()
      expect(landing.path).toBe('')
    })
    it('is public', () => {
      expect(landing.meta.public).toBe(true)
    })
  })

  describe('home route', () => {
    const home = children.find((r) => r.path === 'home')
    it('exists with path home', () => {
      expect(home).toBeDefined()
      expect(home.path).toBe('home')
    })
    it('is public', () => {
      expect(home.meta.public).toBe(true)
    })
    it('has a component', () => {
      expect(home.component).toBeDefined()
    })
  })

  describe('request routes', () => {
    it('has my-requests route', () => {
      const route = children.find((r) => r.name === 'support-portal.my-requests')
      expect(route).toBeDefined()
      expect(route.path).toBe('request')
    })

    it('has create-request route (public)', () => {
      const route = children.find((r) => r.name === 'support-portal.create-request')
      expect(route).toBeDefined()
      expect(route.path).toBe('request/create')
      expect(route.meta.public).toBe(true)
    })

    it('has view-request route with :id param', () => {
      const route = children.find((r) => r.name === 'support-portal.view-request')
      expect(route).toBeDefined()
      expect(route.path).toBe('request/:id')
    })
  })

  describe('asset routes', () => {
    it('has my-assets route', () => {
      const route = children.find((r) => r.name === 'support-portal.my-assets')
      expect(route).toBeDefined()
      expect(route.path).toBe('asset')
    })

    it('has assets route with :assetType', () => {
      const route = children.find((r) => r.name === 'support-portal.assets')
      expect(route).toBeDefined()
      expect(route.path).toBe('asset/:assetType')
    })

    it('has my-ci route', () => {
      const route = children.find((r) => r.name === 'support-portal.my-ci')
      expect(route).toBeDefined()
      expect(route.path).toBe('ci')
    })
  })

  describe('knowledge routes', () => {
    it('has all-articles route (public)', () => {
      const route = children.find((r) => r.name === 'support-portal.all-articles')
      expect(route).toBeDefined()
      expect(route.meta.public).toBe(true)
    })

    it('has read article route (public)', () => {
      const route = children.find((r) => r.name === 'support-portal.read')
      expect(route).toBeDefined()
      expect(route.path).toBe('knowledge/:id')
      expect(route.meta.public).toBe(true)
    })
  })

  describe('service routes', () => {
    it('has service-list route (public)', () => {
      const route = children.find((r) => r.name === 'support-portal.service-list')
      expect(route).toBeDefined()
      expect(route.meta.public).toBe(true)
      expect(route.meta.breadcrumbKey).toBe('service')
    })

    it('has request-service route (public)', () => {
      const route = children.find((r) => r.name === 'support-portal.request-service')
      expect(route).toBeDefined()
      expect(route.path).toBe('request-service/:id')
    })
  })

  describe('approval routes', () => {
    it('has my-approvals route', () => {
      const route = children.find((r) => r.name === 'support-portal.my-approvals')
      expect(route).toBeDefined()
    })

    it('has view-approval route', () => {
      const route = children.find((r) => r.name === 'support-portal.view-approval')
      expect(route).toBeDefined()
      expect(route.path).toBe('my-approval/:id')
    })
  })

  describe('change routes', () => {
    it('has my-changes route', () => {
      const route = children.find((r) => r.name === 'support-portal.my-changes')
      expect(route).toBeDefined()
    })

    it('has view-change route', () => {
      const route = children.find((r) => r.name === 'support-portal.view-change')
      expect(route).toBeDefined()
      expect(route.path).toBe('change/:id')
    })

    it('view-change route lazily loads ChangeView', async () => {
      const route = children.find((r) => r.name === 'support-portal.view-change')
      const mod = await route.component()
      expect(mod.default.name || mod.default.__name).toBe('ChangeView')
    }, 30000)
  })

  describe('self-service routes', () => {
    it('has self-service route (public)', () => {
      const route = children.find((r) => r.name === 'support-portal.self-service')
      expect(route).toBeDefined()
      expect(route.meta.public).toBe(true)
    })

    it('has reset-password route (public)', () => {
      const route = children.find((r) => r.name === 'support-portal.reset-password')
      expect(route).toBeDefined()
      expect(route.meta.public).toBe(true)
    })

    it('has question-answer-portal route (public)', () => {
      const route = children.find((r) => r.name === 'support-portal.question-answer-portal')
      expect(route).toBeDefined()
      expect(route.meta.public).toBe(true)
    })
  })

  describe('other routes', () => {
    it('has announcements route (public)', () => {
      const route = children.find((r) => r.name === 'support-portal.announcements')
      expect(route).toBeDefined()
      expect(route.meta.public).toBe(true)
    })

    it('has my-team route', () => {
      const route = children.find((r) => r.name === 'support-portal.my-team')
      expect(route).toBeDefined()
    })

    it('has import-csv-list route', () => {
      const route = children.find((r) => r.name === 'support-portal.import-csv-list')
      expect(route).toBeDefined()
    })

    it('has chat-history route', () => {
      const route = children.find((r) => r.name === 'support-portal.chat-history')
      expect(route).toBeDefined()
      expect(route.component).toBeDefined()
    })
  })

  describe('task routes', () => {
    it('has my-tasks route', () => {
      const route = children.find((r) => r.name === 'support-portal.my-tasks')
      expect(route).toBeDefined()
    })

    it('has create-task route', () => {
      const route = children.find((r) => r.name === 'support-portal.create-task')
      expect(route).toBeDefined()
    })

    it('has edit-task route', () => {
      const route = children.find((r) => r.name === 'support-portal.edit-task')
      expect(route).toBeDefined()
      expect(route.path).toBe('my-tasks/edit/:id')
    })

    it('has view-task route', () => {
      const route = children.find((r) => r.name === 'support-portal.view-task')
      expect(route).toBeDefined()
      expect(route.path).toBe('my-tasks/:id')
    })
  })

  describe('project routes', () => {
    it('has project list route', () => {
      const route = children.find((r) => r.name === 'support-portal.project')
      expect(route).toBeDefined()
    })

    it('has create-project route', () => {
      const route = children.find((r) => r.name === 'support-portal.create-project')
      expect(route).toBeDefined()
    })

    it('has edit-project route', () => {
      const route = children.find((r) => r.name === 'support-portal.edit-project')
      expect(route).toBeDefined()
      expect(route.path).toBe('project/edit/:id')
    })

    it('has view-project route', () => {
      const route = children.find((r) => r.name === 'support-portal.view-project')
      expect(route).toBeDefined()
      expect(route.path).toBe('project/:id')
    })
  })

  describe('import-csv-batch route', () => {
    it('has import-csv-batch route with :moduleName', () => {
      const route = children.find((r) => r.name === 'support-portal.import-csv-batch')
      expect(route).toBeDefined()
      expect(route.path).toBe('import-csv-batch/:moduleName')
    })
  })
})
