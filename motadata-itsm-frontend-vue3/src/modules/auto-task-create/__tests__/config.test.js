import { describe, it, expect } from 'vitest'
import config from '../config'

describe('auto-task-create config', () => {
  it('declares the module name', () => {
    expect(config.name).toBe('auto-task-create')
  })

  it('declares a translation key', () => {
    expect(config.translationKey).toBe('auto-task-create-module')
  })

  it('declares the route prefix', () => {
    expect(config.routePrefix).toBe('auto-task-create')
  })

  it('declares the admin-scoped route name prefix', () => {
    expect(config.routeNamePrefix).toBe('admin.auto-task-create')
  })

  it('opts out of direct routes (admin-child registration)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})
