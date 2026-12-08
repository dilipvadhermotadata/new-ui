import { describe, it, expect, vi } from 'vitest'

const flotoPopupScroll = vi.hoisted(() => ({ mounted: vi.fn(), unmounted: vi.fn() }))
vi.mock('../floto-popup-scroll', () => ({ flotoPopupScroll }))

import { registerDirectives } from '../index'

describe('registerDirectives', () => {
  const fakeApp = () => ({ directive: vi.fn() })

  it('registers the popup-scroll directive', () => {
    const app = fakeApp()
    registerDirectives(app)
    expect(app.directive).toHaveBeenCalledWith('floto-popup-scroll', flotoPopupScroll)
  })

  it('registers it under the kebab-case name templates use', () => {
    const app = fakeApp()
    registerDirectives(app)
    // templates write v-floto-popup-scroll, which Vue resolves to this name
    expect(app.directive.mock.calls[0][0]).toBe('floto-popup-scroll')
  })

  it('registers exactly one directive', () => {
    const app = fakeApp()
    registerDirectives(app)
    expect(app.directive).toHaveBeenCalledTimes(1)
  })

  it('passes the directive object through untouched', () => {
    const app = fakeApp()
    registerDirectives(app)
    expect(app.directive.mock.calls[0][1]).toBe(flotoPopupScroll)
  })

  it('can register onto more than one app instance', () => {
    const a = fakeApp()
    const b = fakeApp()
    registerDirectives(a)
    registerDirectives(b)
    expect(a.directive).toHaveBeenCalledTimes(1)
    expect(b.directive).toHaveBeenCalledTimes(1)
  })
})
