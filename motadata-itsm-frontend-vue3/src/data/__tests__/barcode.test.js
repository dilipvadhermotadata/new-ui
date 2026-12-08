import { describe, it, expect } from 'vitest'
import {
  transformBarcode,
  transformBarcodeForServer,
  transformBarcodeConfigurationForServer,
  transformBarcodeConfiguration,
  toInchDimensions,
} from '../barcode'

describe('barcode', () => {
  describe('transformBarcode', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        autoGenerationStrategy: 'sequential',
        startedFrom: 1000,
        prefix: 'ASSET-',
        currentValue: 1050,
        printFrom: 1,
        printTo: 100,
        barcodeData: 'barcode123',
      }
      const result = transformBarcode(input)
      expect(result).toEqual({
        id: 1,
        autoGenerationStrategy: 'sequential',
        startedFrom: 1000,
        prefix: 'ASSET-',
        currentValue: 1050,
        printFrom: 1,
        printTo: 100,
        barcodeData: 'barcode123',
      })
    })
  })

  describe('transformBarcodeForServer', () => {
    it('transforms with Number() cast on printFrom and printTo', () => {
      const input = {
        id: 1,
        autoGenerationStrategy: 'sequential',
        startedFrom: 1000,
        prefix: 'ASSET-',
        currentValue: 1050,
        printFrom: '1',
        printTo: '100',
        barcodeData: 'barcode123',
      }
      const result = transformBarcodeForServer(input)
      expect(result).toEqual({
        id: 1,
        autoGenerationStrategy: 'sequential',
        startedFrom: 1000,
        prefix: 'ASSET-',
        currentValue: 1050,
        printFrom: 1,
        printTo: 100,
        barcodeData: 'barcode123',
      })
    })

    it('casts string printFrom/printTo to numbers', () => {
      const input = { printFrom: '50', printTo: '200' }
      const result = transformBarcodeForServer(input)
      expect(result.printFrom).toBe(50)
      expect(result.printTo).toBe(200)
      expect(typeof result.printFrom).toBe('number')
      expect(typeof result.printTo).toBe('number')
    })

    it('handles already numeric values', () => {
      const input = { printFrom: 10, printTo: 20 }
      const result = transformBarcodeForServer(input)
      expect(result.printFrom).toBe(10)
      expect(result.printTo).toBe(20)
    })
  })

  describe('transformBarcodeConfigurationForServer', () => {
    it('transforms all fields for server', () => {
      const input = {
        id: 1,
        width: 200,
        height: 100,
        printerResolution: 300,
        labelsPerRow: 2,
        gap: 5,
        barcodeCustomfieldKeys: ['key1', 'key2'],
        barcodeMandatoryPropKeys: ['name', 'serial'],
      }
      const result = transformBarcodeConfigurationForServer(input)
      expect(result).toEqual({
        id: 1,
        width: 200,
        height: 100,
        measurementUnit: 'inch',
        printerResolution: 300,
        labelsPerRow: 2,
        gap: 5,
        barcodeCustomfieldKeys: ['key1', 'key2'],
        barcodeMandatoryPropKeys: ['name', 'serial'],
      })
    })

    it('passes through mm measurement unit', () => {
      const result = transformBarcodeConfigurationForServer({ measurementUnit: 'mm' })
      expect(result.measurementUnit).toBe('mm')
    })
  })

  describe('transformBarcodeConfiguration', () => {
    it('transforms basic configuration fields', () => {
      const input = {
        width: 200,
        height: 100,
        printerResolution: 300,
        labelsPerRow: 2,
        gap: 5,
      }
      const result = transformBarcodeConfiguration(input)
      expect(result).toEqual({
        width: 200,
        height: 100,
        measurementUnit: 'inch',
        printerResolution: 300,
        labelsPerRow: 2,
        gap: 5,
      })
    })

    it('defaults measurement unit to inch for legacy configs', () => {
      expect(transformBarcodeConfiguration({}).measurementUnit).toBe('inch')
    })

    it('does not include id or barcode key fields', () => {
      const input = {
        id: 1,
        width: 200,
        height: 100,
        printerResolution: 300,
        labelsPerRow: 2,
        gap: 5,
        barcodeCustomfieldKeys: ['k1'],
        barcodeMandatoryPropKeys: ['k2'],
      }
      const result = transformBarcodeConfiguration(input)
      expect(result).not.toHaveProperty('id')
      expect(result).not.toHaveProperty('barcodeCustomfieldKeys')
      expect(result).not.toHaveProperty('barcodeMandatoryPropKeys')
    })
  })

  describe('toInchDimensions', () => {
    it('converts a mm label to inches', () => {
      const result = toInchDimensions({ measurementUnit: 'mm', width: 152.4, height: 25.4 })
      expect(result.width).toBeCloseTo(6, 10)
      expect(result.height).toBeCloseTo(1, 10)
    })

    it('keeps the remaining configuration untouched', () => {
      const result = toInchDimensions({
        measurementUnit: 'mm',
        width: 25.4,
        height: 25.4,
        gap: 5,
        labelsPerRow: 2,
      })
      expect(result).toMatchObject({ measurementUnit: 'mm', gap: 5, labelsPerRow: 2 })
    })

    it('returns inch configurations unchanged', () => {
      const input = { measurementUnit: 'inch', width: 6, height: 1 }
      expect(toInchDimensions(input)).toBe(input)
    })

    it('returns legacy configurations without a unit unchanged', () => {
      const input = { width: 6, height: 1 }
      expect(toInchDimensions(input)).toBe(input)
    })
  })
})
