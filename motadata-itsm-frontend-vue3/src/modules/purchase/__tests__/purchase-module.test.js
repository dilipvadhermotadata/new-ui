import { describe, it, expect } from 'vitest'
import PurchaseModule from '../purchase'

describe('PurchaseModule', () => {
  const module = new PurchaseModule()

  it('has correct name', () => {
    expect(module.name).toBe('purchase')
  })

  it('has routes defined', () => {
    expect(module.routes).toBeDefined()
    expect(Array.isArray(module.routes)).toBe(true)
    expect(module.routes.length).toBeGreaterThan(0)
  })

  it('has config defined', () => {
    expect(module.config).toBeDefined()
    expect(module.config.name).toBe('purchase')
  })
})
