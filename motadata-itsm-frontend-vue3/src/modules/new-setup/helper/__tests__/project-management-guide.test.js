import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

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

const mockHasProjectRequesterLicense = ref(false)
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    hasProjectRequesterLicense: mockHasProjectRequesterLicense,
    availableModules: ref([]),
  })),
}))

import { pageText, availableSections } from '../project-management-guide'

describe('project-management-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('project_management')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('project-diagram')
    })
  })

  describe('availableSections', () => {
    it('returns 2 sections', () => {
      expect(availableSections().length).toBe(2)
    })

    it('first section has 1 row when hasProjectRequesterLicense is false', () => {
      mockHasProjectRequesterLicense.value = false
      const sections = availableSections()
      expect(sections[0].descriptionRows.length).toBe(1)
    })

    it('first section has 2 rows when hasProjectRequesterLicense is true', () => {
      mockHasProjectRequesterLicense.value = true
      const sections = availableSections()
      expect(sections[0].descriptionRows.length).toBe(2)
    })

    it('second section always has 1 row for custom rules', () => {
      const sections = availableSections()
      expect(sections[1].descriptionRows.length).toBe(1)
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
