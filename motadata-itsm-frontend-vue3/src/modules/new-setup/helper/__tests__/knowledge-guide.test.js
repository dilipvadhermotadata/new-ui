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

import { pageText, availableSections } from '../knowledge-guide'

describe('knowledge-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('knowledge_management')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('knowledge')
    })
  })

  describe('availableSections', () => {
    it('returns 1 section', () => {
      expect(availableSections().length).toBe(1)
    })

    it('has correct section id', () => {
      expect(availableSections()[0].id).toBe('custom_knowledge_rules')
    })

    it('section has 1 description row', () => {
      expect(availableSections()[0].descriptionRows.length).toBe(1)
    })

    it('description row has correct route', () => {
      expect(availableSections()[0].descriptionRows[0].route).toContain(
        'custom-rules/?type=knowledge'
      )
    })
  })
})
