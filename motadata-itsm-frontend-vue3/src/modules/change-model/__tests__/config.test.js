import { describe, it, expect } from 'vitest'
import config from '../config'

describe('change-model config', () => {
  it('declares the module name', () => {
    expect(config.name).toBe('change-model')
  })

  it('declares a translation key', () => {
    expect(config.translationKey).toBe('change-model-module')
  })

  it('declares the route prefix', () => {
    expect(config.routePrefix).toBe('change-model')
  })

  it('declares the route name prefix', () => {
    expect(config.routeNamePrefix).toBe('change-model')
  })

  it('opts out of direct routes', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})
