import { describe, it, expect } from 'vitest'
import config from '../config'

describe('chat-manager/config', () => {
  it('exports a config object with all required fields', () => {
    expect(config).toBeDefined()
    expect(config).toBeTypeOf('object')
  })

  it('has name set to "chat-manager"', () => {
    expect(config.name).toBe('chat-manager')
  })

  it('has translationKey set to "chat-manager-module"', () => {
    expect(config.translationKey).toBe('chat-manager-module')
  })

  it('has routePrefix set to "chat-manager"', () => {
    expect(config.routePrefix).toBe('chat-manager')
  })

  it('has routeNamePrefix set to "chat-manager"', () => {
    expect(config.routeNamePrefix).toBe('chat-manager')
  })

  it('has directRoutesAvailable set to true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('does not contain unexpected keys', () => {
    const expectedKeys = [
      'name',
      'translationKey',
      'routePrefix',
      'routeNamePrefix',
      'directRoutesAvailable',
    ]
    expect(Object.keys(config).sort()).toEqual(expectedKeys.sort())
  })
})
