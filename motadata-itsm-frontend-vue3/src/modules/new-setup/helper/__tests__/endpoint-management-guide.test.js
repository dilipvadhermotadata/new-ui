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

import { pageText, availableSections } from '../endpoint-management-guide'

describe('endpoint-management-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('endpoint_management')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('desktop')
    })

    it('returns title and description strings', () => {
      const meta = pageText()
      expect(typeof meta.title).toBe('string')
      expect(typeof meta.description).toBe('string')
    })
  })

  describe('availableSections', () => {
    it('returns 2 sections', () => {
      expect(availableSections().length).toBe(2)
    })

    it('sections have correct ids', () => {
      const ids = availableSections().map((s) => s.id)
      expect(ids).toContain('set_up_endpoint_scopes')
      expect(ids).toContain('configure_scope_policies')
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

    it('all rows have isModuleAvailable function', () => {
      availableSections().forEach((section) => {
        section.descriptionRows.forEach((row) => {
          expect(typeof row.isModuleAvailable).toBe('function')
        })
      })
    })

    it('isModuleAvailable returns true when vuln module is present', () => {
      const firstRow = availableSections()[0].descriptionRows[0]
      expect(firstRow.isModuleAvailable(['vuln'])).toBe(true)
    })

    it('isModuleAvailable returns true when patch module is present', () => {
      const firstRow = availableSections()[0].descriptionRows[0]
      expect(firstRow.isModuleAvailable(['patch'])).toBe(true)
    })

    it('isModuleAvailable returns false when neither vuln nor patch is present', () => {
      availableSections().forEach((section) => {
        section.descriptionRows.forEach((row) => {
          expect(row.isModuleAvailable([])).toBe(false)
          expect(row.isModuleAvailable(['asset'])).toBe(false)
        })
      })
    })

    it('description rows have routes containing admin', () => {
      availableSections().forEach((section) => {
        section.descriptionRows.forEach((row) => {
          expect(row.route).toContain('admin')
          expect(row.documentationLink).toContain('https://docs.motadata.com')
        })
      })
    })

    // Regression (TFS-43175): Setup buttons must target the correct tab of the
    // tabbed endpoint-management admin page, not fall back to the first tab.
    it('endpoint scopes row routes to the endpoint_scopes tab', () => {
      const section = availableSections().find((s) => s.id === 'set_up_endpoint_scopes')
      expect(section.descriptionRows[0].route).toBe(
        'admin/asset-management/endpoint-management?tab=endpoint_scopes'
      )
    })

    it('scope policies row routes to the scope_policies tab', () => {
      const section = availableSections().find((s) => s.id === 'configure_scope_policies')
      expect(section.descriptionRows[0].route).toBe(
        'admin/asset-management/endpoint-management?tab=scope_policies'
      )
    })
  })
})
