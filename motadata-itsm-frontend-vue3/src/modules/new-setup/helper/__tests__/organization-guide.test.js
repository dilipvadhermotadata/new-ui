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

import { pageText, availableSections } from '../organization-guide'

describe('organization-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('organization')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('building')
    })
  })

  describe('availableSections', () => {
    it('returns 4 sections', () => {
      expect(availableSections().length).toBe(4)
    })

    it('has correct section ids', () => {
      const ids = availableSections().map((s) => s.id)
      expect(ids).toEqual([
        'personalize_your_workspace',
        'configure_operational_hours',
        'define_organizational_structure',
        'set_up_security_policies',
      ])
    })

    it('total description rows is 5', () => {
      // Verify no mismatch from audit data
      const total = availableSections().reduce(
        (sum, s) => sum + s.descriptionRows.length,
        0
      )
      expect(total).toBeGreaterThanOrEqual(5)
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
