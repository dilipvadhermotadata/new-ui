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

import { pageText, availableSections } from '../support-channels-guide'

describe('support-channels-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('support_channels')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('support-channels-admin')
    })
  })

  describe('availableSections', () => {
    it('returns 1 section', () => {
      expect(availableSections().length).toBe(1)
    })

    it('has correct section id', () => {
      expect(availableSections()[0].id).toBe('set_up_communication_platforms')
    })

    it('has 2 description rows', () => {
      expect(availableSections()[0].descriptionRows.length).toBe(2)
    })

    it('email row isModuleAvailable returns true for REQUEST module', () => {
      const emailRow = availableSections()[0].descriptionRows[0]
      expect(emailRow.isModuleAvailable(['request'])).toBe(true)
    })

    it('email row isModuleAvailable returns false when no modules', () => {
      const emailRow = availableSections()[0].descriptionRows[0]
      expect(emailRow.isModuleAvailable([])).toBe(false)
    })

    it('virtual agent row requires REQUEST AND CHAT AND CHATBOT', () => {
      const botRow = availableSections()[0].descriptionRows[1]
      expect(botRow.isModuleAvailable(['request', 'chat', 'chatbot'])).toBe(true)
      expect(botRow.isModuleAvailable(['request', 'chat'])).toBe(false)
      expect(botRow.isModuleAvailable([])).toBe(false)
    })
  })
})
