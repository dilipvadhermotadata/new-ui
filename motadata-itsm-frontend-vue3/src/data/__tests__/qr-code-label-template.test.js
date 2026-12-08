import { describe, it, expect } from 'vitest'
import {
  transformQRCodeLabelTemplate,
  transformQRCodeLabelTemplateForServer,
} from '../qr-code-label-template'

describe('qr-code-label-template', () => {
  describe('transformQRCodeLabelTemplate', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'Asset QR Label',
        description: 'QR code for assets',
        printFormat: 'A4',
        assetTypeId: 10,
        isDefault: true,
        enabled: true,
        labelWidth: 50,
        labelHeight: 30,
        noOfLabelsPerRow: 3,
        gapBetweenLabels: 5,
        attribute: ['name', 'serial'],
        deleteableOob: true,
        updatebleOob: false,
      }
      const result = transformQRCodeLabelTemplate(input)
      expect(result).toEqual({
        id: 1,
        name: 'Asset QR Label',
        description: 'QR code for assets',
        printFormat: 'A4',
        assetTypeId: 10,
        default: true,
        enabled: true,
        labelWidth: 50,
        labelHeight: 30,
        noOfLabelsPerRow: 3,
        gapBetweenLabels: 5,
        attribute: ['name', 'serial'],
        canDelete: true,
        canEdit: false,
      })
    })

    it('maps isDefault to default', () => {
      const input = { isDefault: false, deleteableOob: false, updatebleOob: false }
      const result = transformQRCodeLabelTemplate(input)
      expect(result.default).toBe(false)
    })
  })

  describe('transformQRCodeLabelTemplateForServer', () => {
    it('transforms all fields for server format', () => {
      const input = {
        name: 'Asset QR Label',
        description: 'QR code for assets',
        printFormat: 'A4',
        assetTypeId: 10,
        default: true,
        enabled: true,
        labelWidth: 50,
        labelHeight: 30,
        noOfLabelsPerRow: 3,
        gapBetweenLabels: 5,
        attribute: ['name', 'serial'],
      }
      const result = transformQRCodeLabelTemplateForServer(input)
      expect(result).toEqual({
        name: 'Asset QR Label',
        description: 'QR code for assets',
        printFormat: 'A4',
        assetTypeId: 10,
        isDefault: true,
        enabled: true,
        labelWidth: 50,
        labelHeight: 30,
        noOfLabelsPerRow: 3,
        gapBetweenLabels: 5,
        attribute: ['name', 'serial'],
      })
    })

    it('maps default back to isDefault', () => {
      const input = { default: false }
      const result = transformQRCodeLabelTemplateForServer(input)
      expect(result.isDefault).toBe(false)
      expect(result).not.toHaveProperty('default')
    })

    it('does not include id or canDelete/canEdit', () => {
      const input = { id: 1, default: true, canDelete: true, canEdit: true }
      const result = transformQRCodeLabelTemplateForServer(input)
      expect(result).not.toHaveProperty('id')
      expect(result).not.toHaveProperty('canDelete')
      expect(result).not.toHaveProperty('canEdit')
    })
  })

  describe('transformQRCodeLabelTemplate - additional coverage', () => {
    it('maps enabled field', () => {
      const result = transformQRCodeLabelTemplate({
        id: 2,
        enabled: false,
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.enabled).toBe(false)
    })

    it('maps printFormat', () => {
      const result = transformQRCodeLabelTemplate({ printFormat: 'letter', deleteableOob: false, updatebleOob: false })
      expect(result.printFormat).toBe('letter')
    })

    it('maps label dimensions', () => {
      const result = transformQRCodeLabelTemplate({
        labelWidth: 100,
        labelHeight: 50,
        noOfLabelsPerRow: 4,
        gapBetweenLabels: 10,
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.labelWidth).toBe(100)
      expect(result.labelHeight).toBe(50)
      expect(result.noOfLabelsPerRow).toBe(4)
      expect(result.gapBetweenLabels).toBe(10)
    })
  })

  describe('transformQRCodeLabelTemplateForServer - additional coverage', () => {
    it('maps label dimensions for server', () => {
      const result = transformQRCodeLabelTemplateForServer({
        labelWidth: 80,
        labelHeight: 40,
        noOfLabelsPerRow: 2,
        gapBetweenLabels: 8,
        default: true,
      })
      expect(result.labelWidth).toBe(80)
      expect(result.labelHeight).toBe(40)
      expect(result.noOfLabelsPerRow).toBe(2)
      expect(result.gapBetweenLabels).toBe(8)
    })
  })
})
