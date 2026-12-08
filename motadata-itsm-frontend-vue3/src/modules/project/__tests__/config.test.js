import { describe, it, expect } from 'vitest'
import config from '../config'

describe('project config', () => {
  it('has the expected shape', () => {
    expect(config).toEqual({
      name: 'project',
      translationKey: 'project-module',
      routePrefix: 'project',
      routeNamePrefix: 'project',
      directRoutesAvailable: true,
    })
  })
})
