import { describe, it, expect, vi } from 'vitest'

// ticket-routes.test.js asserts the route shape but never calls the lazy
// component loaders, so a broken import path there fails only at runtime.

vi.mock('../../views/main.vue', () => ({ default: { name: 'Main' } }))
vi.mock('../../views/list-view.vue', () => ({ default: { name: 'ListView' } }))
vi.mock('../../views/create.vue', () => ({ default: { name: 'Create' } }))
vi.mock('../../views/feedback-page.vue', () => ({ default: { name: 'FeedbackPage' } }))
vi.mock('../../views/view.vue', () => ({ default: { name: 'View' } }))
vi.mock('../../components/change-schedule-conflict/change-list-page.vue', () => ({
  default: { name: 'ChangeListPage' },
}))

import routes from '../../ticket-routes'

const [shell] = routes
const child = (name) => shell.children.find((c) => c.name.endsWith(name))

describe('ticket-routes — lazy component loaders', () => {
  it('resolves the shell view', async () => {
    await expect(shell.component()).resolves.toMatchObject({ default: { name: 'Main' } })
  })

  it.each([
    ['list', 'ListView'],
    ['create', 'Create'],
    ['feedback', 'FeedbackPage'],
    ['change-schedule-conflict', 'ChangeListPage'],
    ['view', 'View'],
  ])('resolves the %s route component', async (routeSuffix, componentName) => {
    const route =
      routeSuffix === 'list' ? shell.children.find((c) => c.path === '') : child(routeSuffix)
    await expect(route.component()).resolves.toMatchObject({
      default: { name: componentName },
    })
  })

  it('gives every route a loader rather than an eagerly imported component', () => {
    const all = [shell, ...shell.children]
    all.forEach((r) => expect(typeof r.component).toBe('function'))
  })
})

describe('ticket-routes — shape', () => {
  it('nests every ticket screen under the ticket-type path', () => {
    expect(shell.path).toBe('/t/:ticketType')
    expect(shell.children).toHaveLength(5)
  })

  it('tags the shell with the module name so the layout can resolve it', () => {
    expect(shell.meta).toEqual({ moduleName: 'ticket' })
  })

  it('opens the feedback page to anonymous visitors on the login layout', () => {
    // the only public ticket route: customers follow it from a survey mail
    expect(child('feedback').meta).toEqual({ public: true, layout: 'LoginLayout' })
  })

  it('keeps every other route private', () => {
    shell.children
      .filter((c) => !c.name.endsWith('feedback'))
      .forEach((c) => expect(c.meta?.public).toBeUndefined())
  })

  it('names each route off the module prefix', () => {
    expect(shell.children.map((c) => c.name)).toEqual([
      'ticket',
      'ticket.create',
      'ticket.feedback',
      'ticket.change-schedule-conflict',
      'ticket.view',
    ])
  })

  it('orders the id route last so it cannot shadow the static paths', () => {
    const paths = shell.children.map((c) => c.path)
    expect(paths.indexOf(':id')).toBe(paths.length - 1)
  })
})
