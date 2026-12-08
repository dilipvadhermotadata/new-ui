import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/report', () => ({
  transformFlotoSchedule: vi.fn((s) => ({ scheduleProp: s.id })),
  tranformFlotoScheduleForServer: vi.fn((s) => ({ serverScheduleProp: s.parentId })),
}))
vi.mock('../user', () => ({
  transformUserForVuex: vi.fn((u) => ({ id: u.id, name: u.name })),
}))

import {
  transformFolder,
  transformFolderForServer,
  transformKnowledgeForServer,
  transformKnowledgeForList,
  transformKnowledge,
  transformKbReviewSchedule,
  transformKbReviewScheduleForServer,
} from '@data/knowledge'

describe('knowledge.js', () => {
  describe('transformFolder', () => {
    it('maps all fields correctly', () => {
      const result = transformFolder({
        id: 1,
        name: 'General',
        description: 'General folder',
        readPermission: 'all',
        readPermissionUserIds: [1, 2],
        writePermission: 'specific',
        writePermissionUserIds: [3],
        knowledgeCount: 10,
        updatebleOob: true,
        deleteableOob: false,
        systemName: 'GENERAL',
        companyIds: [100],
        techReadPermission: 'all',
        readPermissionTechnicianIds: [4],
        ownerId: 5,
      })
      expect(result).toEqual({
        id: 1,
        name: 'General',
        description: 'General folder',
        readPermission: 'all',
        readUsers: [1, 2],
        writePermission: 'specific',
        writeUsers: [3],
        count: 10,
        canEdit: true,
        canDelete: false,
        isTrash: false,
        companyIds: [100],
        techReadPermission: 'all',
        readPermissionTechnicianIds: [4],
        ownerId: 5,
      })
    })

    it('identifies trash folder by systemName', () => {
      expect(transformFolder({ systemName: 'trash' }).isTrash).toBe(true)
      expect(transformFolder({ systemName: 'Trash' }).isTrash).toBe(true)
    })

    it('defaults systemName to empty string when null', () => {
      expect(transformFolder({}).isTrash).toBe(false)
    })
  })

  describe('transformFolderForServer', () => {
    it('maps all fields correctly', () => {
      const result = transformFolderForServer({
        id: 1,
        name: 'General',
        description: 'Desc',
        companyIds: [100],
        readPermission: 'all',
        readUsers: [1],
        writePermission: 'specific',
        techReadPermission: 'all',
        writeUsers: [2],
        readPermissionTechnicianIds: [3],
        ownerId: 5,
      })
      expect(result.readPermissionUserIds).toEqual([1])
      expect(result.writePermissionUserIds).toEqual([2])
    })
  })

  describe('transformKnowledgeForServer', () => {
    it('maps all fields correctly', () => {
      const result = transformKnowledgeForServer({
        subject: 'KB Article',
        folderId: 1,
        fileAttachments: [],
        status: 'published',
        tags: ['tag1'],
        content: '<p>Content</p>',
        expiryDate: 1700000000,
      })
      expect(result).toEqual({
        subject: 'KB Article',
        folderId: 1,
        fileAttachments: [],
        kbStatus: 'published',
        tags: ['tag1'],
        content: '<p>Content</p>',
        expiryDate: 1700000000,
      })
    })
  })

  describe('transformKnowledgeForList', () => {
    it('maps all fields correctly', () => {
      const result = transformKnowledgeForList({
        id: 1,
        name: 'KB-001',
        subject: 'How to reset password',
        folderId: 2,
        folderName: 'General',
        positiveFeedback: 10,
        negativeFeedBack: 2,
        createdTime: 1000,
        updatedTime: 2000,
        createdById: 5,
        kbStatus: 'published',
        content: '<p>Steps</p>',
        relationId: 99,
        fileAttachments: [],
        approvalStatus: 'approved',
        expiryDate: 3000,
        updatedById: 6,
        updatedByName: 'Admin',
      })
      expect(result.id).toBe(1)
      expect(result.negativeFeedback).toBe(2)
      expect(result.createdAt).toBe(1000)
      expect(result.updatedAt).toBe(2000)
      expect(result.owner).toBe(5)
      expect(result.status).toBe('published')
      expect(result.lastUpdatedByData).toEqual({ id: 6, name: 'Admin' })
    })
  })

  describe('transformKnowledge', () => {
    it('maps all fields correctly', () => {
      const result = transformKnowledge({
        id: 1,
        name: 'KB-001',
        subject: 'Title',
        folderId: 2,
        folderName: 'General',
        fileAttachments: [],
        kbStatus: 'draft',
        tags: ['tag1'],
        content: '<p>Content</p>',
        positiveFeedback: 5,
        negativeFeedBack: 1,
        feedback: { helpful: true },
        trashed: false,
        createdTime: 1000,
        updatedTime: 2000,
        updatebleOob: true,
        deleteableOob: false,
        createdById: 5,
        analytic: { totalRead: 100 },
        relationId: 99,
        approvalStatus: 'approved',
        expiryDate: 3000,
        canCreateReview: true,
        updatedById: 6,
        updatedByName: 'Admin',
      })
      expect(result.status).toBe('draft')
      expect(result.hasGivenFeedback).toBe(true)
      expect(result.isHelpfulFeedback).toBe(true)
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
      expect(result.totalRead).toBe(100)
      expect(result.ableToAddReview).toBe(true)
    })

    it('defaults totalRead to 0 when analytic is missing', () => {
      expect(transformKnowledge({}).totalRead).toBe(0)
    })

    it('defaults hasGivenFeedback to false when feedback is null', () => {
      expect(transformKnowledge({}).hasGivenFeedback).toBe(false)
    })

    it('defaults isHelpfulFeedback to false when feedback is null', () => {
      expect(transformKnowledge({}).isHelpfulFeedback).toBe(false)
    })
  })

  describe('transformKbReviewSchedule', () => {
    it('extends transformFlotoSchedule with review fields', () => {
      const result = transformKbReviewSchedule({
        id: 1,
        objectId: 10,
        gracePeriod: 30,
        recipientKeywords: ['author'],
        technicianGroupIds: [1],
        requesterGroupIds: [2],
        technicianIds: [3],
        requesterIds: [4],
        emails: ['a@b.com'],
      })
      expect(result.scheduleProp).toBe(1)
      expect(result.id).toBe(1)
      expect(result.parentId).toBe(10)
      expect(result.gracePeriod).toBe(30)
    })
  })

  describe('transformKbReviewScheduleForServer', () => {
    it('maps parentId to objectId and wraps schedule', () => {
      const result = transformKbReviewScheduleForServer({
        parentId: 10,
        gracePeriod: 30,
        recipientKeywords: ['author'],
        technicianGroupIds: [1],
        requesterGroupIds: [2],
        technicianIds: [3],
        requesterIds: [4],
        emails: ['a@b.com'],
      })
      expect(result.objectId).toBe(10)
      expect(result.flotoSchedule).toEqual({ serverScheduleProp: 10 })
      expect(result.gracePeriod).toBe(30)
    })
  })

  describe('transformFolder - additional edge cases', () => {
    it('maps canEdit and canDelete from OOB flags', () => {
      const result = transformFolder({ updatebleOob: false, deleteableOob: true })
      expect(result.canEdit).toBe(false)
      expect(result.canDelete).toBe(true)
    })

    it('maps readPermissionTechnicianIds and techReadPermission', () => {
      const result = transformFolder({
        techReadPermission: 'specific',
        readPermissionTechnicianIds: [10, 20],
      })
      expect(result.techReadPermission).toBe('specific')
      expect(result.readPermissionTechnicianIds).toEqual([10, 20])
    })
  })

  describe('transformFolderForServer - additional edge cases', () => {
    it('maps readPermissionTechnicianIds', () => {
      const result = transformFolderForServer({
        readPermissionTechnicianIds: [3, 4],
        readUsers: [],
        writeUsers: [],
      })
      expect(result.readPermissionTechnicianIds).toEqual([3, 4])
    })

    it('maps ownerId', () => {
      const result = transformFolderForServer({
        ownerId: 99,
        readUsers: [],
        writeUsers: [],
      })
      expect(result.ownerId).toBe(99)
    })
  })

  describe('transformKnowledge - analytic edge cases', () => {
    it('defaults totalRead to 0 when analytic has no totalRead', () => {
      const result = transformKnowledge({ analytic: {} })
      expect(result.totalRead).toBe(0)
    })

    it('maps ableToAddReview from canCreateReview', () => {
      const result = transformKnowledge({ canCreateReview: false })
      expect(result.ableToAddReview).toBe(false)
    })

    it('maps approvalStatus', () => {
      const result = transformKnowledge({ approvalStatus: 'pending' })
      expect(result.approvalStatus).toBe('pending')
    })

    it('maps expiryDate', () => {
      const result = transformKnowledge({ expiryDate: 9999999 })
      expect(result.expiryDate).toBe(9999999)
    })
  })

  describe('transformKnowledgeForList - additional edge cases', () => {
    it('maps negativeFeedBack to negativeFeedback', () => {
      const result = transformKnowledgeForList({ negativeFeedBack: 3 })
      expect(result.negativeFeedback).toBe(3)
    })

    it('maps positiveFeedback directly', () => {
      const result = transformKnowledgeForList({ positiveFeedback: 7 })
      expect(result.positiveFeedback).toBe(7)
    })
  })
})
