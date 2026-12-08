import { describe, it, expect } from 'vitest'
import {
  transformAnnouncementForReadOnly,
  transformAnnouncement,
  transformAnnouncementForServer,
} from '@data/announcement'

describe('announcement.js', () => {
  describe('transformAnnouncementForReadOnly', () => {
    it('maps all fields correctly', () => {
      const result = transformAnnouncementForReadOnly({
        id: 1,
        name: 'Maintenance',
        detail: 'Server maintenance tonight',
        createdById: 10,
        startTime: 1700000000,
      })
      expect(result).toEqual({
        id: 1,
        name: 'Maintenance',
        announcementDescription: 'Server maintenance tonight',
        createdBy: 10,
        updatedAt: 1700000000,
      })
    })
  })

  describe('transformAnnouncement', () => {
    it('maps basic fields', () => {
      const result = transformAnnouncement({
        id: 1,
        name: 'Test',
        detail: 'Details',
        startTime: 100,
        endTime: 200,
        duration: 60,
        durationUnit: 'minutes',
        sPortalCompanyIds: [1],
        status: 'active',
        enableCportal: false,
        deleteableOob: true,
        disabled: false,
        updatebleOob: true,
        enableTechnicianPortal: false,
      })
      expect(result.id).toBe(1)
      expect(result.announcementDescription).toBe('Details')
      expect(result.showOnSupportPortal).toBe(false)
      expect(result.canDelete).toBe(true)
      expect(result.enabled).toBe(true)
      expect(result.canEdit).toBe(true)
      expect(result.showOnTechnicianPortal).toBe(false)
    })

    it('includes portal fields when enableCportal is true', () => {
      const result = transformAnnouncement({
        enableCportal: true,
        cportalPermission: 'all',
        requesterGroupIds: [1, 2],
        enableTechnicianPortal: false,
      })
      expect(result.supportPortalPermission).toBe('all')
      expect(result.requesterGroups).toEqual([1, 2])
    })

    it('defaults requesterGroups to empty array when requesterGroupIds is undefined', () => {
      const result = transformAnnouncement({
        enableCportal: true,
        enableTechnicianPortal: false,
      })
      expect(result.requesterGroups).toEqual([])
    })

    it('excludes portal fields when enableCportal is false', () => {
      const result = transformAnnouncement({
        enableCportal: false,
        enableTechnicianPortal: false,
      })
      expect(result).not.toHaveProperty('supportPortalPermission')
      expect(result).not.toHaveProperty('requesterGroups')
    })

    it('includes technician portal fields when enableTechnicianPortal is true', () => {
      const result = transformAnnouncement({
        enableCportal: false,
        enableTechnicianPortal: true,
        technicianPortalPermission: 'specific',
        technicianGroupIds: [3, 4],
      })
      expect(result.technicianPortalPermission).toBe('specific')
      expect(result.technicianGroups).toEqual([3, 4])
    })

    it('excludes technician portal fields when enableTechnicianPortal is false', () => {
      const result = transformAnnouncement({
        enableCportal: false,
        enableTechnicianPortal: false,
      })
      expect(result).not.toHaveProperty('technicianPortalPermission')
      expect(result).not.toHaveProperty('technicianGroups')
    })
  })

  describe('transformAnnouncementForServer', () => {
    it('maps basic fields', () => {
      const result = transformAnnouncementForServer({
        name: 'Test',
        announcementDescription: 'Desc',
        startTime: 100,
        endTime: 200,
        duration: 60,
        durationUnit: 'minutes',
        sPortalCompanyIds: [1],
        showOnSupportPortal: false,
        showOnTechnicianPortal: false,
      })
      expect(result.name).toBe('Test')
      expect(result.detail).toBe('Desc')
      expect(result.enableCportal).toBe(false)
      expect(result.disabled).toBe(false)
      expect(result.enableTechnicianPortal).toBe(false)
    })

    it('maps sendAsEmail to sendAsEmailAlso both ways', () => {
      expect(transformAnnouncement({ sendAsEmailAlso: true }).sendAsEmail).toBe(true)
      expect(transformAnnouncementForServer({ sendAsEmail: true }).sendAsEmailAlso).toBe(true)
      expect(transformAnnouncementForServer({ sendAsEmail: false }).sendAsEmailAlso).toBe(false)
      // Workflow actions saved before this field existed never set sendAsEmail.
      expect(transformAnnouncementForServer({}).sendAsEmailAlso).toBe(false)
    })

    it('includes portal fields when showOnSupportPortal is true', () => {
      const result = transformAnnouncementForServer({
        showOnSupportPortal: true,
        supportPortalPermission: 'all',
        requesterGroups: [1],
        showOnTechnicianPortal: false,
      })
      expect(result.cportalPermission).toBe('all')
      expect(result.requesterGroupIds).toEqual([1])
    })

    it('nulls portal fields when showOnSupportPortal is false', () => {
      const result = transformAnnouncementForServer({
        showOnSupportPortal: false,
        showOnTechnicianPortal: false,
      })
      expect(result.cportalPermission).toBeNull()
      expect(result.requesterGroupIds).toBeNull()
    })

    it('includes technician portal fields when showOnTechnicianPortal is true', () => {
      const result = transformAnnouncementForServer({
        showOnTechnicianPortal: true,
        technicianPortalPermission: 'specific',
        technicianGroups: [3],
        showOnSupportPortal: false,
      })
      expect(result.technicianPortalPermission).toBe('specific')
      expect(result.technicianGroupIds).toEqual([3])
    })

    it('nulls technician portal fields when showOnTechnicianPortal is false', () => {
      const result = transformAnnouncementForServer({
        showOnSupportPortal: false,
        showOnTechnicianPortal: false,
      })
      expect(result.technicianPortalPermission).toBeNull()
      expect(result.technicianGroupIds).toBeNull()
    })

    it('defaults disabled to false when not provided', () => {
      const result = transformAnnouncementForServer({
        showOnSupportPortal: false,
        showOnTechnicianPortal: false,
      })
      expect(result.disabled).toBe(false)
    })

    it('preserves disabled=true when provided', () => {
      const result = transformAnnouncementForServer({
        disabled: true,
        showOnSupportPortal: false,
        showOnTechnicianPortal: false,
      })
      expect(result.disabled).toBe(true)
    })

    it('defaults technicianGroups to empty array when technicianGroups is undefined', () => {
      const result = transformAnnouncementForServer({
        showOnSupportPortal: false,
        showOnTechnicianPortal: true,
        technicianPortalPermission: 'all',
      })
      expect(result.technicianGroupIds).toEqual([])
    })

    it('maps duration and durationUnit fields', () => {
      const result = transformAnnouncementForServer({
        duration: 60,
        durationUnit: 'minutes',
        showOnSupportPortal: false,
        showOnTechnicianPortal: false,
      })
      expect(result.duration).toBe(60)
      expect(result.durationUnit).toBe('minutes')
    })
  })
})
