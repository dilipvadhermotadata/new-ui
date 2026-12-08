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

import { pageText, availableSections } from '../contract-management-guide'

describe('contract-management-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('contract_management')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('handshake')
    })
  })

  describe('availableSections', () => {
    it('returns 1 section', () => {
      expect(availableSections().length).toBe(1)
    })

    it('has 2 description rows', () => {
      expect(availableSections()[0].descriptionRows.length).toBe(2)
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
