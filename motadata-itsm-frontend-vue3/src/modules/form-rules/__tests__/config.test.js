import { describe, it, expect } from 'vitest'
import config from '../config'

describe('form-rules config', () => {
  it('has required fields', () => {
    expect(config).toHaveProperty('name')
    expect(config).toHaveProperty('translationKey')
    expect(config).toHaveProperty('routePrefix')
    expect(config).toHaveProperty('routeNamePrefix')
    expect(config).toHaveProperty('directRoutesAvailable')
  })

  it('name is form-rules', () => {
    expect(config.name).toBe('form-rules')
  })

  it('translationKey is form-rules-module', () => {
    expect(config.translationKey).toBe('form-rules-module')
  })

  it('routePrefix is form-rules', () => {
    expect(config.routePrefix).toBe('form-rules')
  })

  it('routeNamePrefix is admin.form-rules', () => {
    expect(config.routeNamePrefix).toBe('admin.form-rules')
  })

  it('directRoutesAvailable is false (admin child module)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})
