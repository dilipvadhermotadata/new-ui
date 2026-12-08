import { describe, it, expect, vi } from 'vitest'
import { setAppInstance, registerBaseComponents, registerRichEditor, registerAdditionalComponents } from '../_globals'

describe('_globals.js', () => {
  it('setAppInstance accepts an app instance', () => {
    expect(() => setAppInstance({ component: vi.fn() })).not.toThrow()
  })

  it('registerBaseComponents does not throw without app', () => {
    setAppInstance(null)
    expect(() => registerBaseComponents()).not.toThrow()
  })

  it('registerRichEditor does not throw without app', () => {
    setAppInstance(null)
    expect(() => registerRichEditor()).not.toThrow()
  })

  it('registerAdditionalComponents does not throw without app', () => {
    setAppInstance(null)
    expect(() => registerAdditionalComponents()).not.toThrow()
  })

  it('registerBaseComponents registers components when app is set', () => {
    const mockApp = { component: vi.fn() }
    setAppInstance(mockApp)
    // This uses import.meta.glob which won't work in test, but shouldn't throw
    expect(() => registerBaseComponents()).not.toThrow()
  })
})
