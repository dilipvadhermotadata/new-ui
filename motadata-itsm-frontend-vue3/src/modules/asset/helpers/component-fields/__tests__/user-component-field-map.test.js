import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => Math.random().toString(36).slice(2)),
}))

vi.mock('../../config', () => ({
  default: { translationKey: 'asset' },
}))

import { userComponentFieldMap } from '../user-component-field-map'

describe('userComponentFieldMap', () => {
  it('returns an object with user_component key', () => {
    expect(userComponentFieldMap()).toHaveProperty('user_component')
  })

  it('has canCreate set to true', () => {
    const { user_component } = userComponentFieldMap()
    expect(user_component.canCreate).toBe(true)
  })

  it('each field has key, paramName, name, inputType', () => {
    const { user_component } = userComponentFieldMap()
    expect(user_component.fields.length).toBeGreaterThan(0)
    user_component.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes lastLoginDate as a dateTime field with its own label', () => {
    const { user_component } = userComponentFieldMap()
    const field = user_component.fields.find((f) => f.paramName === 'lastLoginDate')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dateTime')
    expect(field.name).toBe('last_login_date')
  })

  it('places lastLoginDate after sId and before description', () => {
    const { user_component } = userComponentFieldMap()
    const names = user_component.fields.map((f) => f.paramName)
    expect(names.indexOf('lastLoginDate')).toBe(names.indexOf('sId') + 1)
    expect(names.indexOf('description')).toBe(names.indexOf('lastLoginDate') + 1)
  })

  it('has no duplicate paramNames', () => {
    const { user_component } = userComponentFieldMap()
    const names = user_component.fields.map((f) => f.paramName)
    expect(new Set(names).size).toBe(names.length)
  })

  it('returns new objects on each call (each key is unique)', () => {
    const r1 = userComponentFieldMap()
    const r2 = userComponentFieldMap()
    expect(r1.user_component.fields[0].key).not.toBe(r2.user_component.fields[0].key)
  })
})
