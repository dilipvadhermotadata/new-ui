import { describe, it, expect, vi } from 'vitest'

// Stub all lazy-loaded view imports so resolving the dynamic import promise
// does not pull in real Vue components (which import vue-router /
// @/composables/useModules and race with vitest environment teardown).
vi.mock('../views/main.vue', () => ({ default: { name: 'MainStub', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'ListStub', template: '<div />' } }))
vi.mock('../views/view.vue', () => ({ default: { name: 'ViewStub', template: '<div />' } }))
vi.mock('../components/schedule-survey/list.vue', () => ({
  default: { name: 'ScheduleListStub', template: '<div />' },
}))
vi.mock('../components/schedule-survey/survey-form-design.vue', () => ({
  default: { name: 'ScheduleFormDesignStub', template: '<div />' },
}))
vi.mock('../components/schedule-survey/create.vue', () => ({
  default: { name: 'ScheduleCreateStub', template: '<div />' },
}))
vi.mock('../components/schedule-survey/edit.vue', () => ({
  default: { name: 'ScheduleEditStub', template: '<div />' },
}))

import routes from '../user-survey-routes'

describe('user-survey routes', () => {
  const parent = routes[0]

  it('exports a single top-level route', () => {
    expect(routes).toHaveLength(1)
  })

  it('mounts on the routePrefix (user-survey)', () => {
    expect(parent.path).toBe('user-survey')
  })

  it('parent component is lazy-loaded (returns a Promise)', () => {
    expect(typeof parent.component).toBe('function')
    expect(parent.component()).toBeInstanceOf(Promise)
  })

  it('parent meta carries moduleName + breadcrumbKey + nonLinked flag', () => {
    expect(parent.meta.moduleName).toBe('user-survey')
    expect(parent.meta.breadcrumbKey).toBe('user-survey')
    expect(parent.meta.nonLinked).toBe(true)
  })

  it('parent meta titleFn returns translator("user_survey")', () => {
    const translator = (key) => `T:${key}`
    expect(parent.meta.titleFn({}, translator)).toBe('T:user_survey')
  })

  describe('children', () => {
    it('has 6 child routes', () => {
      expect(parent.children).toHaveLength(6)
    })

    it('list route is the empty-path default', () => {
      const list = parent.children.find((c) => c.name === 'user-survey')
      expect(list.path).toBe('')
      expect(typeof list.component).toBe('function')
    })

    it('schedule-survey list route exists with plural titleFn', () => {
      const sch = parent.children.find((c) => c.name === 'user-survey.schedule-survey')
      expect(sch.path).toBe('schedule-survey')
      const pluralT = (key) => `pl:${key}`
      expect(sch.meta.titleFn({}, () => '', pluralT)).toBe('pl:schedule_survey')
    })

    it('schedule-survey-form/:id route is named edit-form', () => {
      const sf = parent.children.find((c) => c.name === 'user-survey.schedule-survey-form')
      expect(sf.path).toBe('schedule-survey-form/:id')
    })

    it('create-schedule-survey is a flat path (no params)', () => {
      const create = parent.children.find((c) => c.name === 'user-survey.create-schedule-survey')
      expect(create.path).toBe('create-schedule-survey')
    })

    it('edit-schedule-survey takes an id param', () => {
      const edit = parent.children.find((c) => c.name === 'user-survey.edit-schedule-survey')
      expect(edit.path).toBe('schedule-survey/:id')
    })

    it('view route is the catch-all :id (last child)', () => {
      const view = parent.children.find((c) => c.name === 'user-survey.view')
      expect(view.path).toBe(':id')
    })

    it('every child uses lazy-loaded component', () => {
      parent.children.forEach((c) => {
        expect(typeof c.component).toBe('function')
        expect(c.component()).toBeInstanceOf(Promise)
      })
    })
  })
})
