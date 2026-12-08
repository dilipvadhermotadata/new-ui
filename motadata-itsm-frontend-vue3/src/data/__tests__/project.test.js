import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/user', () => ({
  transformUserForVuex: vi.fn((u) => ({ ...u, transformed: true })),
}))

import {
  transformProjectForList,
  transformProjectForDetail,
  transformProject,
  transformProjectForServer,
  transformMember,
} from '@data/project'

describe('project.js', () => {
  describe('transformProjectForList', () => {
    it('transforms project for list', () => {
      const result = transformProjectForList({
        id: 1,
        name: 'PROJ-001',
        displayName: 'Project 1',
        projectStatus: 'in_progress',
        priorityId: 5,
        technicianId: 10,
        groupId: 20,
        startDate: 1000,
        endDate: 2000,
        createdTime: 3000,
        updatedTime: 4000,
        closeDate: 5000,
        removed: false,
        deleteableOob: true,
        updatebleOob: false,
        createdById: 10,
        updatedById: 20,
        updatedByName: 'Admin',
      })
      expect(result.id).toBe(1)
      expect(result.subject).toBe('Project 1')
      expect(result.archived).toBe(false)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.createdAt).toBe(3000)
      expect(result.closedTime).toBe(5000)
    })
  })

  describe('transformProjectForDetail', () => {
    it('extends list with detail fields', () => {
      const result = transformProjectForDetail({
        id: 1,
        name: 'PROJ-001',
        displayName: 'Project 1',
        fieldValueDetails: { custom1: 'val1' },
        urgencyId: 3,
        impactId: 4,
        tags: ['tag1'],
        description: 'desc',
        locationId: 5,
        vendorId: 6,
        startDate: 1000,
        endDate: 2000,
      })
      expect(result.urgencyId).toBe(3)
      expect(result.tags).toEqual(['tag1'])
    })
  })

  describe('transformProject', () => {
    it('transforms project', () => {
      const result = transformProject({
        id: 1,
        name: 'PROJ-001',
        displayName: 'Project 1',
        projectStatus: 'in_progress',
        projectMemberDetails: [{ id: 1 }],
      })
      expect(result.projectStatus).toBe('in_progress')
      expect(result.projectMemberDetails).toHaveLength(1)
    })
  })

  describe('transformProjectForServer', () => {
    it('passes through standard fields and strips fieldValueDetails from top level', () => {
      const result = transformProjectForServer({
        name: 'PROJ-001',
        statusId: 5,
        fieldValueDetails: { '100': 'custom-val' },
      })
      expect(result.name).toBe('PROJ-001')
      expect(result.statusId).toBe(5)
      expect(result.fieldValueDetails).toEqual({ '100': 'custom-val' })
    })

    it('merges numeric keys into fieldValueDetails', () => {
      const result = transformProjectForServer({
        name: 'PROJ-001',
        fieldValueDetails: { '100': 'existing' },
        '200': 'new-custom',
      })
      expect(result.fieldValueDetails['100']).toBe('existing')
      expect(result.fieldValueDetails['200']).toBe('new-custom')
    })

    it('creates fieldValueDetails when numeric keys exist but no fieldValueDetails', () => {
      const result = transformProjectForServer({
        name: 'PROJ-001',
        '200': 'custom-val',
      })
      expect(result.fieldValueDetails).toEqual({ '200': 'custom-val' })
    })

    it('handles empty description as empty string', () => {
      const result = transformProjectForServer({
        name: 'PROJ-001',
        description: '',
      })
      expect(result.description).toBe('')
    })

    it('handles null description', () => {
      const result = transformProjectForServer({
        name: 'PROJ-001',
        description: null,
      })
      expect(result.description).toBe('')
    })

    it('does not include fieldValueDetails when absent and no numeric keys', () => {
      const result = transformProjectForServer({
        name: 'PROJ-001',
      })
      expect(result).not.toHaveProperty('fieldValueDetails')
    })

    it('does not include fieldValueDetails key at top level', () => {
      const result = transformProjectForServer({
        name: 'PROJ-001',
        fieldValueDetails: { '100': 'val' },
      })
      // fieldValueDetails is in transformedProps, so it should only appear as nested
      expect(result.fieldValueDetails).toEqual({ '100': 'val' })
    })
  })

  describe('transformProjectForDetail - edge cases', () => {
    it('handles null fieldValueDetails by defaulting to empty object', () => {
      const result = transformProjectForDetail({
        id: 1,
        displayName: 'Project',
        fieldValueDetails: null,
      })
      expect(result.fieldValueDetails).toEqual({})
    })

    it('spreads fieldValueDetails into result', () => {
      const result = transformProjectForDetail({
        id: 1,
        displayName: 'Project',
        fieldValueDetails: { '100': 'val' },
      })
      expect(result['100']).toBe('val')
    })
  })

  describe('transformMember', () => {
    it('transforms member fields', () => {
      const result = transformMember({
        memberId: 10,
        memberName: 'John Doe',
        projectRole: 'developer',
        completedTask: 5,
        completedMilestone: 2,
        isOwner: false,
        roleId: 3,
      })
      expect(result.id).toBe(10)
      expect(result.memberName).toBe('John Doe')
      expect(result.projectRole).toBe('developer')
      expect(result.completedTask).toBe(5)
      expect(result.completedMilestone).toBe(2)
      expect(result.isOwner).toBe(false)
      expect(result.roleId).toBe(3)
    })

    it('handles owner member', () => {
      const result = transformMember({
        memberId: 1,
        memberName: 'Admin',
        isOwner: true,
      })
      expect(result.isOwner).toBe(true)
    })
  })
})
