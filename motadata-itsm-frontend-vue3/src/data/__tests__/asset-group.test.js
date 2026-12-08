import { describe, it, expect } from 'vitest'
import { transformAssetGroup, transformAssetGroupForServer } from '@data/asset-group'

describe('asset-group.js', () => {
  describe('transformAssetGroup', () => {
    it('maps all fields correctly', () => {
      expect(transformAssetGroup({
        id: 1,
        name: 'Servers',
        description: 'Server group',
        owner: 10,
        deleteableOob: true,
        updatebleOob: false,
        assetGroupEmails: ['admin@test.com'],
        model: 'hardware',
        removed: false,
      })).toEqual({
        id: 1,
        name: 'Servers',
        description: 'Server group',
        owner: 10,
        canDelete: true,
        canEdit: false,
        assetGroupEmails: ['admin@test.com'],
        moduleName: 'hardware',
        archived: false,
      })
    })
  })

  describe('transformAssetGroupForServer', () => {
    it('maps fields and uses moduleName parameter', () => {
      expect(transformAssetGroupForServer({
        name: 'Servers',
        description: 'Desc',
        owner: 10,
        assetGroupEmails: ['a@b.com'],
      }, 'hardware')).toEqual({
        name: 'Servers',
        description: 'Desc',
        owner: 10,
        assetGroupEmails: ['a@b.com'],
        model: 'hardware',
      })
    })
  })
})
