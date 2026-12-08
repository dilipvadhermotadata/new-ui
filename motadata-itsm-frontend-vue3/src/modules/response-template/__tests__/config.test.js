import { describe, it, expect } from 'vitest'
import config from '../config'

describe('response-template/config', () => {
  it('has name response-template', () => {
    expect(config.name).toBe('response-template')
  })

  it('has translationKey response-template-module', () => {
    expect(config.translationKey).toBe('response-template-module')
  })

  it('has routePrefix response-template', () => {
    expect(config.routePrefix).toBe('response-template')
  })

  it('has routeNamePrefix admin.response-template', () => {
    expect(config.routeNamePrefix).toBe('admin.response-template')
  })

  it('has directRoutesAvailable false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})
