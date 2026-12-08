import { describe, it, expect } from 'vitest'
import {
  transformRiskType,
  transformRiskTypeForServer,
  transformChangeType,
  transformChangeTypeForServer,
  transformReasonType,
  transformReasonTypeForServer,
  transformTargetEnvironment,
  transformTargetEnvironmentForServer,
} from '@data/change-management'

const sampleInput = {
  id: 1,
  name: 'High',
  colourCode: '#ff0000',
  inActive: false,
  oob: true,
  removed: false,
  deleteableOob: true,
  updatebleOob: false,
  isDefault: true,
}

const expectedOutput = {
  id: 1,
  name: 'High',
  text: 'High',
  key: 1,
  color: '#ff0000',
  disabled: false,
  oob: true,
  archived: false,
  canDelete: true,
  canEdit: false,
  default: true,
}

describe('change-management.js', () => {
  describe('transformRiskType', () => {
    it('maps all fields correctly', () => {
      expect(transformRiskType(sampleInput)).toEqual(expectedOutput)
    })
  })

  describe('transformRiskTypeForServer', () => {
    it('maps name and colourCode', () => {
      expect(transformRiskTypeForServer({ name: 'High', color: '#ff0000' })).toEqual({
        name: 'High',
        colourCode: '#ff0000',
      })
    })
  })

  describe('transformChangeType', () => {
    it('maps all fields correctly', () => {
      expect(transformChangeType(sampleInput)).toEqual(expectedOutput)
    })
  })

  describe('transformChangeTypeForServer', () => {
    it('maps name and colourCode', () => {
      expect(transformChangeTypeForServer({ name: 'Normal', color: '#00ff00' })).toEqual({
        name: 'Normal',
        colourCode: '#00ff00',
      })
    })
  })

  describe('transformReasonType', () => {
    it('maps all fields correctly', () => {
      expect(transformReasonType(sampleInput)).toEqual(expectedOutput)
    })
  })

  describe('transformReasonTypeForServer', () => {
    it('maps name and colourCode', () => {
      expect(transformReasonTypeForServer({ name: 'Bug', color: '#0000ff' })).toEqual({
        name: 'Bug',
        colourCode: '#0000ff',
      })
    })
  })

  describe('transformTargetEnvironment', () => {
    it('maps all fields correctly', () => {
      expect(transformTargetEnvironment(sampleInput)).toEqual(expectedOutput)
    })
  })

  describe('transformTargetEnvironmentForServer', () => {
    it('maps only name', () => {
      expect(transformTargetEnvironmentForServer({ name: 'Production' })).toEqual({
        name: 'Production',
      })
    })
  })
})
