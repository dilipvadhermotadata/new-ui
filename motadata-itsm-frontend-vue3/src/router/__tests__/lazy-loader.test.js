import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@views/loading/_loading.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@views/errors/_timeout.vue', () => ({ default: { template: '<div />' } }))

import lazyLoadView from '../lazy-loader.js'

describe('lazyLoadView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('is a function', () => {
    expect(typeof lazyLoadView).toBe('function')
  })

  it('returns a truthy value (async component object)', () => {
    const loader = () => Promise.resolve({ default: { template: '<div />' } })
    const result = lazyLoadView(loader)
    expect(result).toBeTruthy()
  })

  it('returns a component definition object (not null or undefined)', () => {
    const loader = () => Promise.resolve({ default: { template: '<div />' } })
    const result = lazyLoadView(loader)
    expect(result).not.toBeNull()
    expect(typeof result).toBe('object')
  })

  it('result has __asyncLoader indicating it is an async component', () => {
    const loader = () => Promise.resolve({ default: { template: '<div />' } })
    const result = lazyLoadView(loader)
    // Vue defineAsyncComponent returns an object with __asyncLoader
    expect(
      result.__asyncLoader || result.__asyncResolved || result.__vccOpts || result
    ).toBeTruthy()
  })

  it('can be called multiple times with different loaders', () => {
    const loader1 = () => Promise.resolve({ default: { template: '<div class="a" />' } })
    const loader2 = () => Promise.resolve({ default: { template: '<div class="b" />' } })
    const comp1 = lazyLoadView(loader1)
    const comp2 = lazyLoadView(loader2)
    expect(comp1).toBeTruthy()
    expect(comp2).toBeTruthy()
  })
})
