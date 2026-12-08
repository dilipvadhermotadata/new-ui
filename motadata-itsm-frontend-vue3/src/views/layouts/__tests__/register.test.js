import { describe, it, expect } from 'vitest'

// register.js is entirely commented out - the Vue 2 global layout registration was
// dropped when layouts became direct imports. Pinned so that re-enabling it, or
// deleting it, shows up here rather than silently.
describe('register.js', () => {
  it('registers nothing — the module is inert', async () => {
    const mod = await import('../register.js')
    expect(mod.default).toBeUndefined()
  })

  it('exports nothing at all', async () => {
    const mod = await import('../register.js')
    expect(Object.keys(mod).filter((k) => k !== 'default')).toEqual([])
  })
})
