import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../../views/main.vue', () => ({ default: { name: 'TicketMain', template: '<div />' } }))
vi.mock('../../views/list-view.vue', () => ({ default: { name: 'TicketListView', template: '<div />' } }))
vi.mock('../../views/create.vue', () => ({ default: { name: 'TicketCreate', template: '<div />' } }))
vi.mock('../../views/feedback-page.vue', () => ({ default: { name: 'FeedbackPage', template: '<div />' } }))
vi.mock('../../components/change-schedule-conflict/change-list-page.vue', () => ({ default: { name: 'ChangeListPage', template: '<div />' } }))
vi.mock('../../views/view.vue', () => ({ default: { name: 'TicketView', template: '<div />' } }))

import routes from '../../ticket-routes.js'

describe('ticket-routes', () => {
  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('has path /t/:ticketType', () => {
      expect(parent.path).toBe('/t/:ticketType')
    })

    it('has lazy-loaded component', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('has moduleName "ticket" in meta', () => {
      expect(parent.meta).toEqual({ moduleName: 'ticket' })
    })

    it('has 5 child routes', () => {
      expect(parent.children).toHaveLength(5)
    })
  })

  describe('child routes', () => {
    const children = routes[0].children

    it('list route has empty path and name "ticket"', () => {
      const list = children[0]
      expect(list.path).toBe('')
      expect(list.name).toBe('ticket')
      expect(typeof list.component).toBe('function')
    })

    it('create route has path "create" and name "ticket.create"', () => {
      const create = children[1]
      expect(create.path).toBe('create')
      expect(create.name).toBe('ticket.create')
      expect(typeof create.component).toBe('function')
    })

    it('feedback route has path "feedback" and public meta', () => {
      const feedback = children[2]
      expect(feedback.path).toBe('feedback')
      expect(feedback.name).toBe('ticket.feedback')
      expect(feedback.meta.public).toBe(true)
      expect(feedback.meta.layout).toBe('LoginLayout')
    })

    it('change-schedule-conflict route has correct path and name', () => {
      const conflict = children[3]
      expect(conflict.path).toBe('change-schedule-conflict')
      expect(conflict.name).toBe('ticket.change-schedule-conflict')
      expect(typeof conflict.component).toBe('function')
    })

    it('view route has path ":id" and name "ticket.view"', () => {
      const view = children[4]
      expect(view.path).toBe(':id')
      expect(view.name).toBe('ticket.view')
      expect(typeof view.component).toBe('function')
    })

    it('all child routes have lazy-loaded components', () => {
      children.forEach((child) => {
        expect(typeof child.component).toBe('function')
      })
    })
  })
})
