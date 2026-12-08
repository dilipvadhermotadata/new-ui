import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, opts) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'Batch', quals })),
  buildRelationalQualificationStructure: vi.fn((...args) => ({ type: 'Relational', args })),
  transformBinaryQualForServer: vi.fn((...args) => ({ type: 'Binary', args })),
}))
vi.mock('@/data/attachment', () => ({
  transformAttachment: vi.fn((a) => ({ ...a, transformed: true })),
  transformAttachmentForServer: vi.fn((a) => ({ ...a, forServer: true })),
}))
vi.mock('@/data/recursive', () => ({
  transformRecursive: vi.fn((items) => items),
  flattenRecursive: vi.fn((data) => (Array.isArray(data) ? data : [data])),
  buildHierarchy: vi.fn((items) => items),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@/constants', () => ({
  default: { PROJECT: 'project' },
}))
vi.mock('lodash/sortBy', () => ({
  default: vi.fn((arr) => arr),
}))
vi.mock('moment', () => {
  const fn = {
    unix: vi.fn(() => 1000),
    valueOf: vi.fn(() => 1000000),
  }
  const mockMoment = () => fn
  mockMoment.fn = fn
  mockMoment.prototype = fn
  return { default: mockMoment }
})

import {
  transformPlanningTaskForList,
  transformPlanningTask,
  transformPlanningTaskForServer,
  transformPlanningTaskForBulkUpdate,
} from '@/modules/project/components/project-task/api'

describe('project-task/api.js - transform functions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformPlanningTaskForList', () => {
    it('transforms planning task for list', () => {
      const result = transformPlanningTaskForList({
        id: 1,
        name: 'Task 1',
        subject: 'Subject',
        model: 'task',
        statusId: 1,
        technicianId: 5,
        groupId: 2,
        description: 'desc',
        taskTypeId: 10,
        priorityId: 3,
        startTime: 1000,
        endTime: 2000,
        objOrder: 1,
        createdTime: 500,
        createdById: 3,
        duration: 100,
        completion: 50.5,
        parentModel: 'project',
        parentId: 0,
        colourCode: '#ff0000',
        estimatedTime: 200,
        estimatedTimeUnit: 'hours',
        fieldValueDetails: { custom: 'val' },
      })
      expect(result.id).toBe('mock-guid')
      expect(result.taskId).toBe(1)
      expect(result.name).toBe('Task 1')
      expect(result.completion).toBe('51')
      expect(result.color).toBe('#ff0000')
      expect(result.moduleName).toBe('project')
      expect(result.custom).toBe('val')
      expect(result.expanded).toBe(true)
    })

    it('handles refId as parentId', () => {
      const result = transformPlanningTaskForList({
        id: 1,
        refId: 100,
        model: 'task',
      })
      expect(result.parentId).toBe(100)
    })

    it('handles summary_task with grey color', () => {
      const result = transformPlanningTaskForList({
        id: 1,
        model: 'summary_task',
        parentModel: 'project',
      })
      expect(result.color).toBe('#565656')
    })

    it('sets expanded false when parentModel is task', () => {
      const result = transformPlanningTaskForList({
        id: 1,
        model: 'task',
        parentModel: 'task',
      })
      expect(result.expanded).toBe(false)
    })

    it('defaults completion to 0', () => {
      const result = transformPlanningTaskForList({ id: 1 })
      expect(result.completion).toBe('0')
    })
  })

  describe('transformPlanningTask', () => {
    it('transforms planning task with basic fields', () => {
      const result = transformPlanningTask({
        id: 1,
        name: 'Task',
        subject: 'Sub',
        model: 'task',
        statusId: 1,
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('Task')
    })
  })

  describe('transformPlanningTaskForServer', () => {
    it('transforms task for server', () => {
      const result = transformPlanningTaskForServer({
        subject: 'Subject',
        groupId: 2,
        statusId: 1,
        technicianId: 5,
        description: 'desc',
        taskTypeId: 10,
        priorityId: 3,
        startTime: 1000,
        endTime: 2000,
        stage: 'active',
        notifyBeforeHours: 1,
        duration: '100',
        completion: '50',
        predecessors: [1],
        successors: [2],
        taskParentId: 0,
        taskParentModel: 'project',
        color: '#ff0000',
      })
      expect(result.subject).toBe('Subject')
      expect(result.duration).toBe(100)
      expect(result.completion).toBe(50)
      expect(result.colourCode).toBe('#ff0000')
      expect(result.parentId).toBe(0)
    })

    it('handles fieldValueDetails and numeric keys', () => {
      const result = transformPlanningTaskForServer({
        subject: 'Test',
        fieldValueDetails: { existing: 'val' },
        '123': 'custom_val',
      })
      expect(result.fieldValueDetails).toEqual({ existing: 'val', '123': 'custom_val' })
    })

    it('uses timeRange when startTime/endTime missing', () => {
      const result = transformPlanningTaskForServer({
        subject: 'Test',
        timeRange: { startTime: 1000, endTime: 2000 },
      })
      expect(result.startTime).toBe(1000)
      expect(result.endTime).toBe(2000)
    })

    it('transforms file attachments', () => {
      const result = transformPlanningTaskForServer({
        subject: 'Test',
        fileAttachments: [{ name: 'file.txt' }],
      })
      expect(result.fileAttachments).toHaveLength(1)
      expect(result.fileAttachments[0].forServer).toBe(true)
    })

    it('omits description when not in task', () => {
      const result = transformPlanningTaskForServer({
        subject: 'Test',
      })
      expect(result).not.toHaveProperty('description')
    })

    it('sets empty description when present but falsy', () => {
      const result = transformPlanningTaskForServer({
        subject: 'Test',
        description: '',
      })
      expect(result.description).toBe('')
    })
  })

  describe('transformPlanningTaskForBulkUpdate', () => {
    it('transforms for bulk update', () => {
      const result = transformPlanningTaskForBulkUpdate({
        taskId: 1,
        name: 'Task',
        subject: 'Sub',
        taskParentId: 10,
        taskParentModel: 'project',
        type: 'task',
      })
      expect(result.id).toBe(1)
      expect(result.parentId).toBe(10)
      expect(result.model).toBe('task')
    })

    it('defaults parentId to 0', () => {
      const result = transformPlanningTaskForBulkUpdate({
        taskId: 1,
        name: 'Task',
      })
      expect(result.parentId).toBe(0)
    })
  })
})
