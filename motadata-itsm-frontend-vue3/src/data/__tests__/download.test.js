import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

import { downloadListColumns } from '../download'

describe('download', () => {
  describe('downloadListColumns', () => {
    it('returns an array of column definitions', () => {
      const columns = downloadListColumns()
      expect(Array.isArray(columns)).toBe(true)
      expect(columns.length).toBe(8)
    })

    it('has expected column keys', () => {
      const columns = downloadListColumns()
      const keys = columns.map((c) => c.key)
      expect(keys).toEqual([
        'trackingId',
        'name',
        'refModel',
        'downloadState',
        'createdById',
        'triggeredTime',
        'endTime',
        'action',
      ])
    })

    it('each column has name and key properties', () => {
      const columns = downloadListColumns()
      columns.forEach((col) => {
        expect(col).toHaveProperty('name')
        expect(col).toHaveProperty('key')
      })
    })

    it('specific columns have width set', () => {
      const columns = downloadListColumns()
      const userCol = columns.find((c) => c.key === 'createdById')
      const actionCol = columns.find((c) => c.key === 'action')
      expect(userCol.width).toBe('150px')
      expect(actionCol.width).toBe('120px')
    })
  })
})
