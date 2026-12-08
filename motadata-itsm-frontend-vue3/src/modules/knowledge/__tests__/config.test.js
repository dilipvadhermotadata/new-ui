import { describe, it, expect } from 'vitest'
import config from '../config'

describe('knowledge config', () => {
  it('exposes the expected static fields', () => {
    expect(config).toEqual({
      name: 'knowledge',
      translationKey: 'knowledge-module',
      routePrefix: 'knowledge',
      routeNamePrefix: 'knowledge',
      directRoutesAvailable: true,
    })
  })
})
