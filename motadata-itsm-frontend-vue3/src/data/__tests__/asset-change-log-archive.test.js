import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({
    ...q,
    qualForServer: true,
  })),
}))

import {
  transformAssetChangeLogArchive,
  transformAssetChangeLogArchiveForServer,
} from '../asset-change-log-archive'

describe('asset-change-log-archive', () => {
  describe('transformAssetChangeLogArchive', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        excludeAssetQualification: {
          groups: [{ id: 1 }],
          operators: ['and'],
        },
        archiveAssetChangeLogTime: 90,
        archiveAssetChangeLog: true,
        archiveAssetChangeLogTimeUnit: 'days',
      }
      const result = transformAssetChangeLogArchive(input)
      expect(result).toEqual({
        id: 1,
        qualifications: {
          groups: [{ id: 1 }],
          operators: ['and'],
          qualTransformed: true,
        },
        archiveAssetChangeLogTime: 90,
        archiveAssetChangeLog: true,
        archiveAssetChangeLogTimeUnit: 'days',
      })
    })

    it('uses default qualification when missing', () => {
      const input = {
        id: 2,
        excludeAssetQualification: null,
        archiveAssetChangeLogTime: 30,
        archiveAssetChangeLog: false,
      }
      const result = transformAssetChangeLogArchive(input)
      expect(result.qualifications.groups).toEqual([])
      expect(result.qualifications.operators).toEqual([])
    })

    it('defaults archiveAssetChangeLogTimeUnit to days', () => {
      const input = {
        id: 3,
        excludeAssetQualification: { groups: [], operators: [] },
      }
      const result = transformAssetChangeLogArchive(input)
      expect(result.archiveAssetChangeLogTimeUnit).toBe('days')
    })
  })

  describe('transformAssetChangeLogArchiveForServer', () => {
    it('transforms for server', () => {
      const input = {
        name: 'Archive Config',
        type: 'archive',
        qualifications: { groups: [{ id: 1 }] },
        archiveAssetChangeLogTime: 90,
        archiveAssetChangeLog: true,
        archiveAssetChangeLogTimeUnit: 'days',
      }
      const result = transformAssetChangeLogArchiveForServer(input)
      expect(result).toEqual({
        name: 'Archive Config',
        type: 'archive',
        excludeAssetQualification: {
          groups: [{ id: 1 }],
          qualForServer: true,
        },
        archiveAssetChangeLogTime: 90,
        archiveAssetChangeLog: true,
        archiveAssetChangeLogTimeUnit: 'days',
      })
    })
  })
})
