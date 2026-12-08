import { describe, it, expect, vi } from 'vitest'

vi.mock('../attachment', () => ({
  transformAttachment: vi.fn((a) => ({ ...a, transformed: true })),
  transformAttachmentForServer: vi.fn((a) => ({ ...a, forServer: true })),
}))

import { transformEmailNotification, transformEmailNotificationForServer } from '@data/email-notification'

describe('email-notification.js', () => {
  describe('transformEmailNotification', () => {
    it('maps all fields correctly', () => {
      const result = transformEmailNotification({
        id: 1,
        createdTime: 1000,
        createdById: 10,
        emailIds: ['a@b.com'],
        technicianGroupIds: [1],
        requesterGroupIds: [2],
        subject: 'Alert',
        emailContent: '<p>Body</p>',
        fileAttachments: [{ id: 1 }],
        resourceAsAttachment: true,
        emailSendConfigId: 5,
      })
      expect(result.id).toBe(1)
      expect(result.createdAt).toBe(1000)
      expect(result.owner).toBe(10)
      expect(result.emails).toEqual(['a@b.com'])
      expect(result.content).toBe('<p>Body</p>')
      expect(result.attachments).toHaveLength(1)
    })

    it('defaults arrays to empty when undefined', () => {
      const result = transformEmailNotification({})
      expect(result.emails).toEqual([])
      expect(result.technicianGroups).toEqual([])
      expect(result.requesterGroups).toEqual([])
      expect(result.attachments).toEqual([])
    })
  })

  describe('transformEmailNotificationForServer', () => {
    it('maps fields back to server format', () => {
      const result = transformEmailNotificationForServer({
        emails: ['a@b.com'],
        technicianGroups: [1],
        requesterGroups: [2],
        subject: 'Alert',
        content: '<p>Body</p>',
        attachments: [{ id: 1 }],
        resourceAsAttachment: true,
        emailSendConfigId: 5,
      })
      expect(result.emailIds).toEqual(['a@b.com'])
      expect(result.emailContent).toBe('<p>Body</p>')
      expect(result.fileAttachments).toHaveLength(1)
    })

    it('defaults to empty fileAttachments when attachments is undefined', () => {
      const result = transformEmailNotificationForServer({
        emails: [],
        attachments: undefined,
      })
      expect(result.fileAttachments).toEqual([])
    })

    it('defaults to empty fileAttachments when attachments is null', () => {
      const result = transformEmailNotificationForServer({
        emails: [],
        attachments: null,
      })
      expect(result.fileAttachments).toEqual([])
    })

    it('maps resourceAsAttachment and emailSendConfigId', () => {
      const result = transformEmailNotificationForServer({
        attachments: [],
        resourceAsAttachment: false,
        emailSendConfigId: 99,
      })
      expect(result.resourceAsAttachment).toBe(false)
      expect(result.emailSendConfigId).toBe(99)
    })
  })

  describe('transformEmailNotification - additional coverage', () => {
    it('calls transformAttachment for each attachment', () => {
      const result = transformEmailNotification({
        fileAttachments: [{ refFileName: 'f1.pdf' }, { refFileName: 'f2.pdf' }],
      })
      expect(result.attachments).toHaveLength(2)
      expect(result.attachments[0].transformed).toBe(true)
    })

    it('maps emailSendConfigId', () => {
      const result = transformEmailNotification({ emailSendConfigId: 77 })
      expect(result.emailSendConfigId).toBe(77)
    })
  })
})
