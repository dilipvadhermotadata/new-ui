import { describe, it, expect, vi } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

vi.mock('../ticket', () => ({
  transformTicketForServer: vi.fn((t) => ({ ...t, ticketTransformed: true })),
}))

import {
  transformTemplateForList,
  transformTemplateForServer,
  transformTemplate,
} from '../template'

describe('template', () => {
  describe('transformTemplateForList', () => {
    it('extracts list fields', () => {
      const input = {
        id: 1,
        name: 'Template A',
        templateDescription: 'Description',
        subject: 'Subject line',
        departmentId: 5,
        extra: 'ignored',
      }
      const result = transformTemplateForList(input)
      expect(result).toEqual({
        id: 1,
        name: 'Template A',
        templateDescription: 'Description',
        subject: 'Subject line',
        departmentId: 5,
        enabled: true,
      })
    })
  })

  describe('transformTemplateForServer', () => {
    it('uses transformTicketForServer for REQUEST module', () => {
      const template = { name: 'T1' }
      const result = transformTemplateForServer('request', template)
      expect(result).toEqual({ name: 'T1', ticketTransformed: true })
    })

    it('uses transformTicketForServer for PROBLEM module', () => {
      const template = { name: 'T2' }
      const result = transformTemplateForServer('problem', template)
      expect(result.ticketTransformed).toBe(true)
    })

    it('uses transformTicketForServer for CHANGE module', () => {
      const template = { name: 'T3' }
      const result = transformTemplateForServer('change', template)
      expect(result.ticketTransformed).toBe(true)
    })

    it('uses transformTicketForServer for RELEASE module', () => {
      const template = { name: 'T4' }
      const result = transformTemplateForServer('release', template)
      expect(result.ticketTransformed).toBe(true)
    })

    it('returns spread template for other modules', () => {
      const template = { name: 'T5', extra: 'data' }
      const result = transformTemplateForServer('other', template)
      expect(result).toEqual({ name: 'T5', extra: 'data' })
      expect(result).not.toHaveProperty('ticketTransformed')
    })
  })

  describe('transformTemplate', () => {
    it('spreads template and fieldValueDetails', () => {
      const input = {
        id: 1,
        name: 'Template',
        fieldValueDetails: { 1001: 'custom-value' },
        knownError: true,
        companyId: 5,
      }
      const result = transformTemplate(input)
      expect(result.id).toBe(1)
      expect(result.name).toBe('Template')
      expect(result[1001]).toBe('custom-value')
      expect(result.companyId).toBe(5)
    })

    it('converts knownError boolean to string', () => {
      expect(transformTemplate({ knownError: true }).knownError).toBe('true')
      expect(transformTemplate({ knownError: false }).knownError).toBe('false')
    })

    it('handles missing fieldValueDetails', () => {
      const result = transformTemplate({ knownError: false })
      expect(result.knownError).toBe('false')
    })

    it('preserves companyId', () => {
      const result = transformTemplate({ companyId: 10, knownError: false })
      expect(result.companyId).toBe(10)
    })
  })
})
