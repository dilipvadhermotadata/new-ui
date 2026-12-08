import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

import {
  transformConfigurableKeywords,
  transformConfigurableKeywordsForServer,
  transformPrintTemplate,
  transformPrintTemplateForServer,
} from '../print-template'

describe('print-template', () => {
  describe('transformConfigurableKeywords', () => {
    it('creates keyword object with generated guid', () => {
      const result = transformConfigurableKeywords('hostname', ['field1', 'field2'])
      expect(result).toEqual({
        guid: 'gen-id',
        keyword: 'hostname',
        fields: ['field1', 'field2'],
      })
    })
  })

  describe('transformConfigurableKeywordsForServer', () => {
    it('converts keywords list to object', () => {
      const input = [
        { keyword: 'hostname', fields: ['f1'] },
        { keyword: 'serial', fields: ['f2', 'f3'] },
      ]
      const result = transformConfigurableKeywordsForServer(input)
      expect(result).toEqual({
        hostname: ['f1'],
        serial: ['f2', 'f3'],
      })
    })

    it('returns empty object for empty list', () => {
      expect(transformConfigurableKeywordsForServer([])).toEqual({})
    })

    it('defaults fields to empty array', () => {
      const input = [{ keyword: 'test' }]
      const result = transformConfigurableKeywordsForServer(input)
      expect(result.test).toEqual([])
    })
  })

  describe('transformPrintTemplate', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'Asset Label',
        printFormat: '<html>template</html>',
        isDefault: true,
        enabled: true,
        model: 'asset',
        description: 'Print label',
        deleteableOob: true,
        updatebleOob: false,
        refId: 5,
        refModel: 'asset_hardware',
        assetCiTypeId: 10,
        movementType: 'checkin',
        configurableKeyword: {
          hostname: ['f1'],
          serial: ['f2'],
        },
      }
      const result = transformPrintTemplate(input)
      expect(result.id).toBe(1)
      expect(result.name).toBe('Asset Label')
      expect(result.content).toBe('<html>template</html>')
      expect(result.primary).toBe(true)
      expect(result.enabled).toBe(true)
      expect(result.moduleName).toBe('asset')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.parentId).toBe(5)
      expect(result.assetTypeId).toBe(10)
      expect(result.movementType).toBe('checkin')
      expect(result.configurableKeywordList).toHaveLength(2)
      expect(result.configurableKeywordList[0].guid).toBe('gen-id')
    })

    // The server stores one assetCiTypeId; refModel decides which picker it belongs to.
    describe('assetCiTypeId mapping', () => {
      it('maps assetCiTypeId to ciTypeId on a CMDB template', () => {
        const result = transformPrintTemplate({ refModel: 'cmdb', assetCiTypeId: 7 })
        expect(result.ciTypeId).toBe(7)
        expect(result).not.toHaveProperty('assetTypeId')
      })

      it('maps assetCiTypeId to assetTypeId on an asset template', () => {
        const result = transformPrintTemplate({ refModel: 'asset_software', assetCiTypeId: 62 })
        expect(result.assetTypeId).toBe(62)
        expect(result).not.toHaveProperty('ciTypeId')
      })

      it('maps assetCiTypeId to assetTypeId on an asset movement template', () => {
        const result = transformPrintTemplate({ refModel: 'asset_movement', assetCiTypeId: 1 })
        expect(result.assetTypeId).toBe(1)
      })

      it('ignores the legacy assetTypeId/ciTypeId response fields', () => {
        const result = transformPrintTemplate({ refModel: 'cmdb', assetTypeId: 3, ciTypeId: 7 })
        expect(result.ciTypeId).toBeUndefined()
        expect(result).not.toHaveProperty('assetTypeId')
      })

      it('leaves the type undefined when the server sends none', () => {
        expect(transformPrintTemplate({ refModel: 'cmdb' }).ciTypeId).toBeUndefined()
        expect(transformPrintTemplate({ refModel: 'request' }).assetTypeId).toBeUndefined()
      })
    })

    // refModel is what tells an incident template apart from a service catalog one.
    it('carries refModel through', () => {
      expect(transformPrintTemplate({ refModel: 'service_catalog' }).refModel).toBe(
        'service_catalog'
      )
      expect(transformPrintTemplate({ refModel: 'request' }).refModel).toBe('request')
      expect(transformPrintTemplate({}).refModel).toBeUndefined()
    })

    it('defaults content to empty string when no printFormat', () => {
      const input = { id: 1, configurableKeyword: {} }
      const result = transformPrintTemplate(input)
      expect(result.content).toBe('')
    })

    it('handles missing configurableKeyword', () => {
      const input = { id: 1 }
      const result = transformPrintTemplate(input)
      expect(result.configurableKeywordList).toEqual([])
    })

    it('maps visibility from server templateVisibility field', () => {
      const input = { id: 1, templateVisibility: 'support_portal', configurableKeyword: {} }
      const result = transformPrintTemplate(input)
      expect(result.visibility).toBe('support_portal')
    })

    it('visibility is undefined when templateVisibility absent from server response', () => {
      const input = { id: 1, configurableKeyword: {} }
      const result = transformPrintTemplate(input)
      expect(result.visibility).toBeUndefined()
    })
  })

  describe('transformPrintTemplateForServer', () => {
    it('transforms for server', () => {
      const input = {
        name: 'Asset Label',
        content: '<html>template</html>',
        primary: true,
        enabled: true,
        description: 'Print label',
        assetTypeId: 10,
        movementType: 'checkin',
        configurableKeywordList: [{ keyword: 'hostname', fields: ['f1'] }],
      }
      const result = transformPrintTemplateForServer(input)
      expect(result).toEqual({
        name: 'Asset Label',
        printFormat: '<html>template</html>',
        isDefault: true,
        enabled: true,
        description: 'Print label',
        assetCiTypeId: 10,
        movementType: 'checkin',
        configurableKeyword: { hostname: ['f1'] },
      })
    })

    it('omits assetCiTypeId when neither type is set', () => {
      const input = {
        name: 'Test',
        configurableKeywordList: [],
      }
      const result = transformPrintTemplateForServer(input)
      expect(result).not.toHaveProperty('assetCiTypeId')
    })

    it('sends a CI type as assetCiTypeId', () => {
      const result = transformPrintTemplateForServer({
        name: 'Test',
        ciTypeId: 7,
        configurableKeywordList: [],
      })
      expect(result.assetCiTypeId).toBe(7)
    })

    it('never sends the legacy assetTypeId/ciTypeId fields', () => {
      const result = transformPrintTemplateForServer({
        name: 'Test',
        assetTypeId: 3,
        ciTypeId: 7,
        configurableKeywordList: [],
      })
      expect(result).not.toHaveProperty('assetTypeId')
      expect(result).not.toHaveProperty('ciTypeId')
    })

    // A CMDB form can still carry a stray assetTypeId; the CI type is the one that scopes it.
    it('prefers the CI type when both are set', () => {
      const result = transformPrintTemplateForServer({
        name: 'Test',
        assetTypeId: 3,
        ciTypeId: 7,
        configurableKeywordList: [],
      })
      expect(result.assetCiTypeId).toBe(7)
    })

    it('omits assetCiTypeId when the type is 0', () => {
      const result = transformPrintTemplateForServer({
        name: 'Test',
        ciTypeId: 0,
        configurableKeywordList: [],
      })
      expect(result).not.toHaveProperty('assetCiTypeId')
    })

    it('omits movementType when falsy', () => {
      const input = {
        name: 'Test',
        configurableKeywordList: [],
      }
      const result = transformPrintTemplateForServer(input)
      expect(result).not.toHaveProperty('movementType')
    })

    it('defaults content to empty string', () => {
      const input = { name: 'Test', configurableKeywordList: [] }
      const result = transformPrintTemplateForServer(input)
      expect(result.printFormat).toBe('')
    })

    it('includes visibility when templateVisibility guard is truthy', () => {
      const input = {
        name: 'Test',
        visibility: 'support_portal',
        configurableKeywordList: [],
      }
      const result = transformPrintTemplateForServer(input)
      expect(result.templateVisibility).toBe('support_portal')
    })

    it('omits visibility when falsy', () => {
      const input = { name: 'Test', configurableKeywordList: [] }
      const result = transformPrintTemplateForServer(input)
      expect(result).not.toHaveProperty('visibility')
    })
  })
})
