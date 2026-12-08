import { describe, it, expect } from 'vitest'
import {
  transformAdminAudit,
  transformScheduledOperationAudit,
  transformScheduledOperationAuditHistory,
  transformDownloadAuditForServer,
} from '../admin-audit'

describe('admin-audit', () => {
  describe('transformAdminAudit', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        auditString: 'User updated settings',
        displayName: 'Settings Update',
        links: [{ id: 1, name: 'link' }],
        refModel: 'settings',
        model: 'admin',
        createdTime: 1704067200000,
        createdById: 5,
        ipAddress: '192.168.1.1',
        auditEvent: 'update',
        performerId: 5,
        userName: 'admin',
        objName: 'General Settings',
        refId: 10,
        emailServerName: 'mail.test.com',
        emails: 'a@test.com,b@test.com',
        emailSubject: 'Audit alert',
        emailStatus: 'sent',
        emailMessageId: 'msg-001',
        showDetails: true,
        oldValue: 'old',
        newValue: 'new',
        fieldType: 'text',
      }
      const result = transformAdminAudit(input)
      expect(result.text).toBe('User updated settings')
      expect(result.eventName).toBe('Settings Update')
      expect(result.moduleName).toBe('settings')
      expect(result.owner).toBe(5)
      expect(result.emails).toEqual(['a@test.com', 'b@test.com'])
      expect(result.resourceName).toBe('General Settings')
      expect(result.resourceId).toBe(10)
    })

    it('splits empty email string', () => {
      const input = { emails: '' }
      const result = transformAdminAudit(input)
      expect(result.emails).toEqual([''])
    })

    it('handles missing emails', () => {
      const input = { emails: undefined }
      const result = transformAdminAudit(input)
      expect(result.emails).toEqual([''])
    })

    it('defaults optional fields', () => {
      const input = {}
      const result = transformAdminAudit(input)
      expect(result.links).toEqual([])
      expect(result.showDetails).toBe(false)
      expect(result.oldValue).toBe('')
      expect(result.newValue).toBe('')
      expect(result.fieldType).toBe('')
    })
  })

  describe('transformScheduledOperationAudit', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        operation: 'auto_ticket_create',
        childModel: 'request',
        startDate: '2025-01-01',
        endDate: '2025-01-02',
        successRecords: 10,
        successName: 'success.csv',
        failureRecords: 2,
        failureName: 'failure.csv',
      }
      expect(transformScheduledOperationAudit(input)).toEqual(input)
    })
  })

  describe('transformScheduledOperationAuditHistory', () => {
    it('transforms all fields', () => {
      const input = { id: 1, refId: 10, name: 'Ticket', subject: 'Test', success: true }
      expect(transformScheduledOperationAuditHistory(input)).toEqual(input)
    })
  })

  describe('transformDownloadAuditForServer', () => {
    it('transforms for server with type', () => {
      const input = {
        startDate: '2025-01-01',
        endDate: '2025-01-02',
        technicianIds: [1, 2],
        ipAddress: '192.168.1.1',
        refModel: 'settings',
        refId: 10,
        event: 'update',
        displayName: 'Update',
        emailServerName: 'mail',
        emailStatus: 'sent',
        emailMessageId: 'msg',
        auditString: 'audit',
        emailSubject: 'subject',
        emails: 'a@test.com',
        excludedModels: ['model1'],
      }
      const result = transformDownloadAuditForServer(input)
      expect(result.type).toBe('ConfigurationActivityRest')
      expect(result.startDate).toBe('2025-01-01')
    })

    it('maps all filter fields correctly', () => {
      const input = {
        startDate: '2025-02-01',
        endDate: '2025-02-28',
        technicianIds: [3],
        ipAddress: '10.0.0.1',
        refModel: 'ticket',
        refId: 5,
        event: 'create',
        displayName: 'Create Ticket',
        emailServerName: 'smtp.mail.com',
        emailStatus: 'pending',
        emailMessageId: 'msg-002',
        auditString: 'Ticket created',
        emailSubject: 'New Ticket',
        emails: 'b@test.com',
        excludedModels: [],
      }
      const result = transformDownloadAuditForServer(input)
      expect(result.endDate).toBe('2025-02-28')
      expect(result.technicianIds).toEqual([3])
      expect(result.refModel).toBe('ticket')
      expect(result.emails).toBe('b@test.com')
      expect(result.excludedModels).toEqual([])
    })
  })

  describe('transformAdminAudit - additional coverage', () => {
    it('maps links array', () => {
      const result = transformAdminAudit({ links: [{ url: 'http://test.com', label: 'Test' }] })
      expect(result.links).toHaveLength(1)
      expect(result.links[0].url).toBe('http://test.com')
    })

    it('maps emailMessageId and emailStatus', () => {
      const result = transformAdminAudit({ emailMessageId: 'msg-001', emailStatus: 'sent' })
      expect(result.emailMessageId).toBe('msg-001')
      expect(result.emailStatus).toBe('sent')
    })

    it('maps technicianId from performerId', () => {
      const result = transformAdminAudit({ performerId: 42 })
      expect(result.technicianId).toBe(42)
    })
  })
})
