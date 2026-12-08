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

import { pageText, availableSections } from '../automation-guide'

describe('automation-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('automation')
    })

    it('returns title, description, and icon', () => {
      const result = pageText()
      expect(result.title).toBeDefined()
      expect(result.description).toBeDefined()
      expect(result.icon).toBe('automation')
    })
  })

  describe('availableSections', () => {
    it('returns 4 sections', () => {
      expect(availableSections().length).toBe(4)
    })

    it('has correct section ids', () => {
      const ids = availableSections().map((s) => s.id)
      expect(ids).toEqual([
        'automate_workflows_approvals',
        'smart_ticket_routing',
        'define_service_level_goals',
        'keep_teams_notified',
      ])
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

    it('some rows have isModuleAvailable function', () => {
      const sections = availableSections()
      const rowsWithModuleCheck = sections.flatMap((s) =>
        s.descriptionRows.filter((r) => typeof r.isModuleAvailable === 'function')
      )
      expect(rowsWithModuleCheck.length).toBeGreaterThan(0)
    })

    it('isModuleAvailable returns true when required module is present', () => {
      const sections = availableSections()
      const approvalRow = sections[0].descriptionRows[1]
      expect(approvalRow.isModuleAvailable(['request'])).toBe(true)
    })

    it('isModuleAvailable returns false when module is missing', () => {
      const sections = availableSections()
      const autoAssignRow = sections[1].descriptionRows[0]
      expect(autoAssignRow.isModuleAvailable([])).toBe(false)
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
