import { describe, it, expect } from 'vitest'
import { transformAudit, transformTransition } from '@data/audit'

describe('audit.js', () => {
  describe('transformAudit', () => {
    it('maps all fields correctly', () => {
      const result = transformAudit({
        id: 1,
        auditString: 'Status changed',
        links: [{ href: '/link' }],
        createdTime: 1700000000,
        createdById: 10,
        oldValue: 'Open',
        newValue: 'Closed',
        showDetails: true,
        fieldType: 'status',
      })
      expect(result).toEqual({
        id: 1,
        text: 'Status changed',
        links: [{ href: '/link' }],
        createdAt: 1700000000,
        owner: 10,
        oldValue: 'Open',
        newValue: 'Closed',
        showDetails: true,
        fieldType: 'status',
        auditEvent: '',
        fieldLabel: '',
        oldValueLabel: '',
        newValueLabel: '',
      })
    })

    it('maps the server-localized display labels', () => {
      const result = transformAudit({
        fieldLabel: 'Status',
        oldValueLabel: 'Open',
        newValueLabel: 'In Progress',
      })
      expect(result).toMatchObject({
        fieldLabel: 'Status',
        oldValueLabel: 'Open',
        newValueLabel: 'In Progress',
      })
    })

    it('defaults the display labels to empty strings', () => {
      expect(transformAudit({})).toMatchObject({
        fieldLabel: '',
        oldValueLabel: '',
        newValueLabel: '',
      })
    })

    it('defaults links to empty array', () => {
      expect(transformAudit({}).links).toEqual([])
    })

    it('defaults oldValue to empty string', () => {
      expect(transformAudit({}).oldValue).toBe('')
    })

    it('defaults newValue to empty string', () => {
      expect(transformAudit({}).newValue).toBe('')
    })

    it('defaults showDetails to false', () => {
      expect(transformAudit({}).showDetails).toBe(false)
    })

    it('defaults fieldType to empty string', () => {
      expect(transformAudit({}).fieldType).toBe('')
    })

    it('defaults auditEvent to empty string', () => {
      expect(transformAudit({}).auditEvent).toBe('')
    })
  })

  describe('transformTransition', () => {
    it('maps all fields correctly', () => {
      const result = transformTransition({
        id: 1,
        transitionType: 'status',
        transitionFieldId: 2,
        performerId: 10,
        oldTransitionFieldId: 3,
        duration: 3600,
        createdTime: 1700000000,
        newTransitionFieldName: 'Closed',
        oldTransitionFieldName: 'Open',
        performerName: 'Admin',
      })
      expect(result).toEqual({
        id: 1,
        transitionType: 'status',
        transitionFieldId: 2,
        performerId: 10,
        oldTransitionFieldId: 3,
        duration: 3600,
        createdAt: 1700000000,
        newTransitionFieldName: 'Closed',
        oldTransitionFieldName: 'Open',
        performerName: 'Admin',
      })
    })
  })
})
