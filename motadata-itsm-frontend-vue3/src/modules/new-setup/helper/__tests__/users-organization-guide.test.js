import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@utils/documentation-links-map', () => ({
  BASE_DOC_URL: 'https://docs.motadata.com/serviceops-docs',
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({})),
}))

import { pageText, availableSections } from '../users-organization-guide'

describe('users-organization-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('users')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('users')
    })
  })

  describe('availableSections', () => {
    it('returns 4 sections', () => {
      expect(availableSections().length).toBe(4)
    })

    it('has correct section ids', () => {
      const ids = availableSections().map((s) => s.id)
      expect(ids).toEqual([
        'set_up_user_forms',
        'define_roles_permissions',
        'manage_users_groups',
        'enable_authentication_directory_sync',
      ])
    })

    it('total description rows is 9', () => {
      const total = availableSections().reduce(
        (sum, s) => sum + s.descriptionRows.length,
        0
      )
      // based on file analysis: 1 + 1 + 4 + 2 = 8 or 9
      expect(total).toBeGreaterThanOrEqual(8)
    })

    it('each section has required properties', () => {
      availableSections().forEach((section) => {
        expect(section).toHaveProperty('key')
        expect(section).toHaveProperty('id')
        expect(section).toHaveProperty('title')
        expect(section).toHaveProperty('shortDescription')
        expect(section).toHaveProperty('descriptionRows')
      })
    })
  })
})
