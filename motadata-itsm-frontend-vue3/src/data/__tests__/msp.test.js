import { describe, it, expect } from 'vitest'
import { transformCompaniesForList, transformCompaniesForServer } from '@data/msp'

describe('msp.js', () => {
  describe('transformCompaniesForList', () => {
    it('maps all fields correctly', () => {
      expect(transformCompaniesForList({
        id: 1,
        name: 'Acme Corp',
        domains: ['acme.com'],
        description: 'A company',
        fieldValueDetails: { 100: 'val' },
        removed: false,
      })).toEqual({
        id: 1,
        displayName: 'Acme Corp',
        name: 'Acme Corp',
        domains: ['acme.com'],
        description: 'A company',
        fieldValueDetails: { 100: 'val' },
        archived: false,
      })
    })
  })

  describe('transformCompaniesForServer', () => {
    it('maps displayName to name', () => {
      expect(transformCompaniesForServer({
        displayName: 'Acme Corp',
        description: 'Desc',
        domains: ['acme.com'],
        fieldValueDetails: { 100: 'val' },
      })).toEqual({
        name: 'Acme Corp',
        description: 'Desc',
        domains: ['acme.com'],
        fieldValueDetails: { 100: 'val' },
      })
    })
  })
})
