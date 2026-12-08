import { describe, it, expect, vi, beforeAll } from 'vitest'

const loaded = vi.hoisted(() => [])

vi.mock('@assets/icons', () => {
  loaded.push('icons')
  return {}
})
vi.mock('@views/layouts/register', () => {
  loaded.push('layouts-register')
  return {}
})
vi.mock('../filters', () => {
  loaded.push('filters')
  return {}
})

describe('_init.js', () => {
  let mod

  // Each dependency's mock factory runs once, so the module is imported once and the
  // recorded order inspected afterwards.
  beforeAll(async () => {
    mod = await import('../_init.js')
  })

  it('pulls in the icon registrations, the layout registrar and the filters, in that order', () => {
    expect(loaded).toEqual(['icons', 'layouts-register', 'filters'])
  })

  it('loads each of them exactly once', () => {
    expect(new Set(loaded).size).toBe(loaded.length)
  })

  it('exports nothing — it exists purely for its side effects', () => {
    expect(Object.keys(mod).filter((k) => k !== 'default')).toEqual([])
    expect(mod.default).toBeUndefined()
  })
})
