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

import { pageText, availableSections } from '../asset-management-guide'

describe('asset-management-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('asset_management')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('laptop')
    })
  })

  describe('availableSections', () => {
    it('returns 5 sections', () => {
      expect(availableSections().length).toBe(5)
    })

    it('has correct section ids', () => {
      const ids = availableSections().map((s) => s.id)
      expect(ids).toEqual([
        'define_asset_structure',
        'organize_group_assets',
        'configure_asset_rules',
        'manage_software_inventory',
        'track_asset_lifecycle',
      ])
    })

    it('all description rows have isModuleAvailable function', () => {
      availableSections().forEach((section) => {
        section.descriptionRows.forEach((row) => {
          expect(typeof row.isModuleAvailable).toBe('function')
        })
      })
    })

    it('isModuleAvailable returns true for asset module', () => {
      const firstRow = availableSections()[0].descriptionRows[0]
      expect(firstRow.isModuleAvailable(['asset'])).toBe(true)
    })

    it('isModuleAvailable returns false when asset module missing', () => {
      const firstRow = availableSections()[0].descriptionRows[0]
      expect(firstRow.isModuleAvailable([])).toBe(false)
      expect(firstRow.isModuleAvailable(['request'])).toBe(false)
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
