import { describe, it, expect } from 'vitest'
import config from '../config'

describe('project-management config', () => {
  it('has name set to "project-management"', () => {
    expect(config.name).toBe('project-management')
  })

  it('has translationKey set to "project-management-module"', () => {
    expect(config.translationKey).toBe('project-management-module')
  })

  it('has routePrefix set to "project-management"', () => {
    expect(config.routePrefix).toBe('project-management')
  })

  it('has routeNamePrefix set to "admin.project-management"', () => {
    expect(config.routeNamePrefix).toBe('admin.project-management')
  })

  it('has directRoutesAvailable set to false (admin sub-module)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('exports exactly the expected properties', () => {
    expect(Object.keys(config).sort()).toEqual(
      ['directRoutesAvailable', 'name', 'routeNamePrefix', 'routePrefix', 'translationKey'].sort()
    )
    expect(Object.keys(config)).toHaveLength(5)
  })
})
