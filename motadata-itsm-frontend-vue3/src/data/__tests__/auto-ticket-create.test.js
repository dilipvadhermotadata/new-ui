import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({
    ...s,
    scheduleForServer: true,
  })),
  transformFlotoSchedule: vi.fn((t) => ({ scheduleType: 'daily' })),
}))

vi.mock('../ticket', () => ({
  transformTicketForServer: vi.fn((t) => ({ ...t, ticketForServer: true })),
  transformTicketForDetail: vi.fn((t) => ({ ...t, ticketForDetail: true })),
}))

import {
  transformAutoTicketCreateForList,
  transformAutoTicketCreateForServer,
  transformAutoTicketCreate,
} from '../auto-ticket-create'

describe('auto-ticket-create', () => {
  describe('transformAutoTicketCreateForList', () => {
    it('transforms list fields with schedule', () => {
      const input = {
        id: 1,
        name: 'Auto Ticket 1',
        subject: 'Monthly Report',
        categoryId: 5,
        nextFireTime: 1704067200000,
        lastFiredTime: 1704000000000,
        disabled: false,
      }
      const result = transformAutoTicketCreateForList(input)
      expect(result.id).toBe(1)
      expect(result.name).toBe('Auto Ticket 1')
      expect(result.subject).toBe('Monthly Report')
      expect(result.categoryId).toBe(5)
      expect(result.nextFireTime).toBe(1704067200000)
      expect(result.lastFiredTime).toBe(1704000000000)
      expect(result.enabled).toBe(true)
      expect(result.scheduleType).toBe('daily')
    })

    it('inverts disabled to enabled', () => {
      const input = { disabled: true }
      const result = transformAutoTicketCreateForList(input)
      expect(result.enabled).toBe(false)
    })
  })

  describe('transformAutoTicketCreateForServer', () => {
    it('combines ticket transform with schedule', () => {
      const input = {
        name: 'Auto Ticket',
        enabled: true,
        flotoSchedule: { type: 'daily' },
        notifyBefore: 24,
        notifyBeforeHoursTimeUnit: 'hours',
      }
      const result = transformAutoTicketCreateForServer(input)
      expect(result.ticketForServer).toBe(true)
      expect(result.flotoSchedule.scheduleForServer).toBe(true)
      expect(result.disabled).toBe(false)
      expect(result.notifyBefore).toBe(24)
      expect(result.notifyBeforeHoursTimeUnit).toBe('hours')
    })

    it('inverts enabled to disabled', () => {
      const input = { enabled: false, flotoSchedule: {} }
      const result = transformAutoTicketCreateForServer(input)
      expect(result.disabled).toBe(true)
    })
  })

  describe('transformAutoTicketCreate', () => {
    it('combines ticket detail transform with schedule', () => {
      const input = {
        disabled: false,
        notifyBefore: 24,
        notifyBeforeHoursTimeUnit: 'hours',
        fieldValueDetails: { 1001: 'custom' },
      }
      const result = transformAutoTicketCreate(input)
      expect(result.ticketForDetail).toBe(true)
      expect(result.enabled).toBe(true)
      expect(result.notifyBefore).toBe(24)
      expect(result[1001]).toBe('custom')
    })

    it('handles missing fieldValueDetails', () => {
      const input = { disabled: true }
      const result = transformAutoTicketCreate(input)
      expect(result.enabled).toBe(false)
    })
  })
})
