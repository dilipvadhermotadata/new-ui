import { describe, it, expect } from 'vitest'
import config from '../config'

describe('scenario/config', () => {
  it('has name scenario', () => {
    expect(config.name).toBe('scenario')
  })

  it('has translationKey scenario-module', () => {
    expect(config.translationKey).toBe('scenario-module')
  })

  it('has routePrefix scenario', () => {
    expect(config.routePrefix).toBe('scenario')
  })

  it('has routeNamePrefix admin.scenario', () => {
    expect(config.routeNamePrefix).toBe('admin.scenario')
  })

  it('has directRoutesAvailable false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})
