import { describe, it, expect } from 'vitest'
import { transformManufacturerCatalog, transformManufacturerCatalogForServer } from '@data/manufacturer-catalog'

describe('manufacturer-catalog.js', () => {
  describe('transformManufacturerCatalog', () => {
    it('maps all fields correctly', () => {
      expect(transformManufacturerCatalog({
        id: 1,
        name: 'Dell',
        displayName: 'Dell Inc.',
        description: 'Computer manufacturer',
        deleteableOob: true,
        updatebleOob: false,
      })).toEqual({
        id: 1,
        name: 'Dell',
        text: 'Dell Inc.',
        displayName: 'Dell Inc.',
        description: 'Computer manufacturer',
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformManufacturerCatalogForServer', () => {
    it('maps all fields including id', () => {
      expect(transformManufacturerCatalogForServer({
        id: 1,
        name: 'Dell',
        displayName: 'Dell Inc.',
        description: 'Desc',
        deleteableOob: true,
        updatebleOob: false,
      })).toEqual({
        id: 1,
        name: 'Dell',
        displayName: 'Dell Inc.',
        description: 'Desc',
        canDelete: true,
        canEdit: false,
      })
    })
  })
})
