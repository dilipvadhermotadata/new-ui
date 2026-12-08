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

import { pageText, availableSections } from '../request-guide'

describe('request-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('request_management')
    })

    it('returns title, description, and icon', () => {
      const result = pageText()
      expect(result.title).toBeDefined()
      expect(result.description).toBeDefined()
      expect(result.icon).toBe('ticket-alt')
    })
  })

  describe('availableSections', () => {
    it('returns an array of sections', () => {
      const sections = availableSections()
      expect(Array.isArray(sections)).toBe(true)
      expect(sections.length).toBe(4)
    })

    it('each section has required properties', () => {
      const sections = availableSections()
      sections.forEach((section) => {
        expect(section).toHaveProperty('key')
        expect(section).toHaveProperty('id')
        expect(section).toHaveProperty('title')
        expect(section).toHaveProperty('shortDescription')
        expect(section).toHaveProperty('descriptionRows')
        expect(Array.isArray(section.descriptionRows)).toBe(true)
      })
    })

    it('has correct section ids', () => {
      const ids = availableSections().map((s) => s.id)
      expect(ids).toEqual([
        'request_form',
        'ticket_taxonomy',
        'request_templates',
        'automation_priority',
      ])
    })

    it('description rows have required properties', () => {
      const sections = availableSections()
      sections.forEach((section) => {
        section.descriptionRows.forEach((row) => {
          expect(row).toHaveProperty('id')
          expect(row).toHaveProperty('description')
          expect(row).toHaveProperty('route')
          expect(row.route).toContain('admin')
        })
      })
    })

    it('description rows have documentation links', () => {
      const sections = availableSections()
      sections.forEach((section) => {
        section.descriptionRows.forEach((row) => {
          expect(row.documentationLink).toContain(
            'https://docs.motadata.com/serviceops-docs'
          )
        })
      })
    })
  })
})
