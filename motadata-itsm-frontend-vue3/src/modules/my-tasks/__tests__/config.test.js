import { describe, it, expect } from 'vitest'

import config from '../config.js'

describe('my-tasks config', () => {
  it('name is my-tasks', () => {
    expect(config.name).toBe('my-tasks')
  })

  it('translationKey is my-tasks-module', () => {
    expect(config.translationKey).toBe('my-tasks-module')
  })

  it('routePrefix is my-tasks', () => {
    expect(config.routePrefix).toBe('my-tasks')
  })

  it('routeNamePrefix is my-tasks', () => {
    expect(config.routeNamePrefix).toBe('my-tasks')
  })

  it('directRoutesAvailable is true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('exports an object with all expected keys', () => {
    const keys = Object.keys(config)
    expect(keys).toContain('name')
    expect(keys).toContain('translationKey')
    expect(keys).toContain('routePrefix')
    expect(keys).toContain('routeNamePrefix')
    expect(keys).toContain('directRoutesAvailable')
  })
})
