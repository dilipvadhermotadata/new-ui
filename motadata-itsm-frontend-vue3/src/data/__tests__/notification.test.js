import { describe, it, expect } from 'vitest'
import {
  transformNotification,
  transformNotificationForServer,
} from '../notification'

describe('notification', () => {
  describe('transformNotification', () => {
    it('transforms regular notification', () => {
      const input = {
        id: 1,
        performerId: 5,
        performerType: 'user',
        createdTime: 1704067200000,
        title: 'Ticket updated',
        read: false,
        metadata: {
          objectData: { id: 10, name: 'Ticket #10' },
        },
        refModel: 'request',
        eventType: 'update',
        webNotificationType: 'ticket_updated',
      }
      const result = transformNotification(input)
      expect(result.id).toBe(1)
      expect(result.type).toBe('regular')
      expect(result.linkText).toBe('Ticket #10')
      expect(result.linkId).toBe(10)
      expect(result.links).toHaveLength(1)
      expect(result.links[0].type).toBe('regular')
      expect(result.links[0].model).toBe('request')
    })

    it('transforms approval notification', () => {
      const input = {
        id: 2,
        performerId: 3,
        performerType: 'user',
        createdTime: 1704067200000,
        title: 'Approval requested',
        read: false,
        metadata: {
          objectData: { id: 10, name: 'Approval for change' },
          approverData: { id: 20 },
        },
        refModel: 'change',
        eventType: 'approval',
        webNotificationType: 'my_approval_is_requested',
      }
      const result = transformNotification(input)
      expect(result.type).toBe('approval')
      expect(result.linkId).toBe(20)
      expect(result.links[0].type).toBe('approval')
    })

    it('handles approval_reminder type', () => {
      const input = {
        id: 3,
        webNotificationType: 'approval_reminder',
        metadata: { objectData: { id: 5, name: 'Test' }, approverData: { id: 15 } },
        refModel: 'request',
      }
      const result = transformNotification(input)
      expect(result.type).toBe('approval')
    })

    it('handles my_approval_is_ignored type', () => {
      const input = {
        id: 4,
        webNotificationType: 'my_approval_is_ignored',
        metadata: { objectData: { id: 5, name: 'Test' }, approverData: { id: 15 } },
        refModel: 'request',
      }
      const result = transformNotification(input)
      expect(result.type).toBe('approval')
    })

    it('handles missing metadata', () => {
      const input = {
        id: 5,
        webNotificationType: 'ticket_created',
        metadata: null,
      }
      const result = transformNotification(input)
      expect(result.linkText).toBeUndefined()
      expect(result.linkId).toBeUndefined()
      expect(result).not.toHaveProperty('links')
    })

    it('does not include links when objectData has no id', () => {
      const input = {
        id: 6,
        webNotificationType: 'ticket_updated',
        metadata: { objectData: {} },
        refModel: 'request',
      }
      const result = transformNotification(input)
      expect(result).not.toHaveProperty('links')
    })
  })

  describe('transformNotificationForServer', () => {
    it('transforms for server and inverts read', () => {
      const input = {
        performerId: 5,
        performerType: 'user',
        createdTime: 1704067200000,
        title: 'Ticket updated',
        read: false,
        metadata: {},
        refModel: 'request',
      }
      const result = transformNotificationForServer(input)
      expect(result).toEqual({
        performerId: 5,
        performerType: 'user',
        createdTime: 1704067200000,
        title: 'Ticket updated',
        read: true,
        metadata: {},
        refModel: 'request',
      })
    })

    it('inverts read from true to false', () => {
      const input = { read: true }
      const result = transformNotificationForServer(input)
      expect(result.read).toBe(false)
    })
  })
})
