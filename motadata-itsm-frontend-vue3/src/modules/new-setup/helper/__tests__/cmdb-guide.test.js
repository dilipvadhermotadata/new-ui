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

import { pageText, availableSections } from '../cmdb-guide'

describe('cmdb-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('cmdb')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('ci')
    })
  })

  describe('availableSections', () => {
    it('returns 2 sections', () => {
      expect(availableSections().length).toBe(2)
    })

    it('has correct section ids', () => {
      const ids = availableSections().map((s) => s.id)
      expect(ids).toEqual(['define_ci_structure', 'custom_ci_management'])
    })

    it('all rows have isModuleAvailable checking for cmdb', () => {
      availableSections().forEach((section) => {
        section.descriptionRows.forEach((row) => {
          expect(typeof row.isModuleAvailable).toBe('function')
          expect(row.isModuleAvailable(['cmdb'])).toBe(true)
          expect(row.isModuleAvailable([])).toBe(false)
        })
      })
    })

    it('description rows have routes and documentation links', () => {
      availableSections().forEach((section) => {
        section.descriptionRows.forEach((row) => {
          expect(row.route).toContain('admin')
          expect(row.documentationLink).toContain('https://docs.motadata.com')
        })
      })
    })
  })
})
