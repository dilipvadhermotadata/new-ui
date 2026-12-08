import { describe, it, expect } from 'vitest'
import config from '../config'

describe('it-infrastructure api config', () => {
  it('has name it-infrastructure', () => {
    expect(config.name).toBe('it-infrastructure')
  })

  it('has translationKey it-infrastructure-module', () => {
    expect(config.translationKey).toBe('it-infrastructure-module')
  })

  it('has routePrefix support-channels', () => {
    expect(config.routePrefix).toBe('support-channels')
  })

  it('has routeNamePrefix admin.it-infrastructure', () => {
    expect(config.routeNamePrefix).toBe('admin.it-infrastructure')
  })

  it('has directRoutesAvailable false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})
