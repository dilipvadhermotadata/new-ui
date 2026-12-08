import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vee-validate', () => ({
  Form: { name: 'VeeForm' },
  Field: { name: 'VeeField' },
  ErrorMessage: { name: 'VeeErrorMessage' },
}))
vi.mock('vue-virtual-scroller', () => ({
  RecycleScroller: { name: 'RecycleScroller' },
  DynamicScroller: { name: 'DynamicScroller' },
  DynamicScrollerItem: { name: 'DynamicScrollerItem' },
}))
vi.mock('vue-virtual-scroller/dist/vue-virtual-scroller.css', () => ({}))

import plugins, { registerPluginComponents } from '../plugins'

describe('plugins.js', () => {
  let app

  beforeEach(() => {
    app = { component: vi.fn() }
  })

  it('registers every plugin component on the app', () => {
    registerPluginComponents(app)
    expect(app.component.mock.calls.map(([name]) => name)).toEqual([
      'VForm',
      'VField',
      'VErrorMessage',
      'RecycleScroller',
      'DynamicScroller',
      'DynamicScrollerItem',
    ])
  })

  it('registers the vee-validate form primitives under their V-prefixed names', () => {
    registerPluginComponents(app)
    const registered = Object.fromEntries(app.component.mock.calls)
    expect(registered.VForm).toEqual({ name: 'VeeForm' })
    expect(registered.VField).toEqual({ name: 'VeeField' })
    expect(registered.VErrorMessage).toEqual({ name: 'VeeErrorMessage' })
  })

  it('registers the virtual scrollers under their own names', () => {
    registerPluginComponents(app)
    const registered = Object.fromEntries(app.component.mock.calls)
    expect(registered.RecycleScroller).toEqual({ name: 'RecycleScroller' })
    expect(registered.DynamicScroller).toEqual({ name: 'DynamicScroller' })
    expect(registered.DynamicScrollerItem).toEqual({ name: 'DynamicScrollerItem' })
  })

  it('registers each name exactly once', () => {
    registerPluginComponents(app)
    const names = app.component.mock.calls.map(([name]) => name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('registers a component, never undefined', () => {
    registerPluginComponents(app)
    app.component.mock.calls.forEach(([, component]) => expect(component).toBeTruthy())
  })

  it('can register onto a second app without carrying state over', () => {
    const other = { component: vi.fn() }
    registerPluginComponents(app)
    registerPluginComponents(other)
    expect(other.component).toHaveBeenCalledTimes(6)
  })

  it('also offers the registrar on the default export', () => {
    expect(plugins.registerPluginComponents).toBe(registerPluginComponents)
  })
})
