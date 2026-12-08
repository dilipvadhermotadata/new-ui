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

import { pageText, availableSections } from '../patch-management-guide'

describe('patch-management-guide', () => {
  describe('pageText', () => {
    it('returns correct id', () => {
      expect(pageText().id).toBe('patch_management')
    })

    it('returns correct icon', () => {
      expect(pageText().icon).toBe('shield-alt')
    })
  })

  describe('availableSections', () => {
    it('returns 4 sections', () => {
      expect(availableSections().length).toBe(4)
    })

    it('some rows have isModuleAvailable function', () => {
      const rowsWithCheck = availableSections().flatMap((s) =>
        s.descriptionRows.filter((r) => typeof r.isModuleAvailable === 'function')
      )
      expect(rowsWithCheck.length).toBeGreaterThan(0)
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

    it('description rows have routes and documentation links', () => {
      availableSections().forEach((section) => {
        section.descriptionRows.forEach((row) => {
          expect(row.route).toContain('admin')
          expect(row.documentationLink).toContain('https://docs.motadata.com')
        })
      })
    })

    // Regression (TFS-43175): Setup buttons for the tabbed deployment-management
    // page must target the correct tab, not fall back to the first (deployment_policy).
    it('remote offices row routes to the remote_office tab', () => {
      const section = availableSections().find((s) => s.id === 'configure_patch_scope')
      expect(section.descriptionRows[0].route).toBe(
        'admin/patch-management/deployment-management?tab=remote_office'
      )
    })

    it('set patch policies rows route to deployment_policy and computer_groups tabs', () => {
      const section = availableSections().find((s) => s.id === 'set_patch_policies')
      const routes = section.descriptionRows.map((r) => r.route)
      expect(routes).toContain('admin/patch-management/deployment-management?tab=deployment_policy')
      expect(routes).toContain('admin/patch-management/deployment-management?tab=computer_groups')
    })
  })
})
