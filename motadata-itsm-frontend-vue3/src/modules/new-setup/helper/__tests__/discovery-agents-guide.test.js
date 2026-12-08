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

import { pageText, availableSections } from '../discovery-agents-guide'

describe('discovery-agents-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('discovery_agents')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('agent')
    })
  })

  describe('availableSections', () => {
    it('returns 2 sections', () => {
      expect(availableSections().length).toBe(2)
    })

    it('all rows have isModuleAvailable function', () => {
      availableSections().forEach((section) => {
        section.descriptionRows.forEach((row) => {
          expect(typeof row.isModuleAvailable).toBe('function')
        })
      })
    })

    it('isModuleAvailable returns true for asset or cmdb module', () => {
      const firstRow = availableSections()[0].descriptionRows[0]
      expect(firstRow.isModuleAvailable(['asset'])).toBe(true)
    })

    it('isModuleAvailable returns false when no relevant module present', () => {
      const firstRow = availableSections()[0].descriptionRows[0]
      expect(firstRow.isModuleAvailable([])).toBe(false)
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
