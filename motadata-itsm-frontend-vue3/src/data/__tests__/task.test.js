import { describe, it, expect, vi } from 'vitest'

vi.mock('@constants', () => ({
  default: { PROJECT: 'project', ASSET_HARDWARE: 'asset_hardware', CMDB: 'cmdb' },
}))

import {
  transformTaskType,
  transformTaskTypeForServer,
  transformTask,
  transformTaskForServer,
  tranformMovedTaskForServer,
  defaultTask,
  defaultTaskForWorkflow,
} from '@data/task'

describe('task.js', () => {
  describe('transformTaskType', () => {
    it('maps all task type fields correctly', () => {
      const input = {
        id: 42,
        name: 'Bug Fix',
        systemName: 'bug_fix',
        deleteableOob: true,
        updatebleOob: false,
        objOrder: 3,
      }
      const result = transformTaskType(input)
      expect(result).toEqual({
        id: 42,
        name: 'Bug Fix',
        systemName: 'bug_fix',
        canDelete: true,
        canEdit: false,
        order: 3,
      })
    })

    it('handles undefined fields gracefully', () => {
      const result = transformTaskType({})
      expect(result.id).toBeUndefined()
      expect(result.canDelete).toBeUndefined()
      expect(result.canEdit).toBeUndefined()
    })
  })

  describe('transformTaskTypeForServer', () => {
    it('returns only the name property', () => {
      const result = transformTaskTypeForServer({ name: 'Bug Fix', id: 1 })
      expect(result).toEqual({ name: 'Bug Fix' })
    })
  })

  describe('transformTask', () => {
    const fullTask = {
      id: 100,
      name: 'TASK-100',
      subject: 'Fix login',
      refModel: 'request',
      refId: 50,
      reference: 'REQ-50',
      statusId: 1,
      groupId: 2,
      technicianId: 3,
      description: 'Detailed description',
      fileAttachments: [{ id: 1 }],
      taskTypeId: 4,
      priorityId: 5,
      estimatedTime: 8,
      estimatedTimeUnit: 'days',
      startTime: 1700000000,
      endTime: 1700100000,
      taskDependencyStage: 2,
      objOrder: 1,
      notifyBeforeHours: 2,
      notifyBeforeHoursTimeUnit: 'days',
      createdTime: 1699000000,
      createdById: 10,
      lastClosedTime: 1700200000,
      removed: false,
      fieldValueDetails: { custom1: 'val1' },
      referenceArchived: false,
    }

    it('maps all basic task fields', () => {
      const result = transformTask(fullTask)
      expect(result.id).toBe(100)
      expect(result.name).toBe('TASK-100')
      expect(result.subject).toBe('Fix login')
      expect(result.moduleName).toBe('request')
      expect(result.statusId).toBe(1)
      expect(result.technicianId).toBe(3)
      expect(result.stage).toBe(2)
      expect(result.createdAt).toBe(1699000000)
      expect(result.owner).toBe(10)
      expect(result.closedAt).toBe(1700200000)
      expect(result.archived).toBe(false)
    })

    it('maps timeRange with startTime and endTime', () => {
      const result = transformTask(fullTask)
      expect(result.timeRange).toEqual({
        startTime: 1700000000,
        endTime: 1700100000,
      })
    })

    it('includes parentId when refId is present', () => {
      expect(transformTask(fullTask).parentId).toBe(50)
    })

    it('excludes parentId when refId is absent', () => {
      const task = { ...fullTask, refId: undefined }
      expect(transformTask(task)).not.toHaveProperty('parentId')
    })

    it('excludes parentId when refId is 0', () => {
      const task = { ...fullTask, refId: 0 }
      expect(transformTask(task)).not.toHaveProperty('parentId')
    })

    it('includes reference when present', () => {
      expect(transformTask(fullTask).reference).toBe('REQ-50')
    })

    it('excludes reference when absent', () => {
      const task = { ...fullTask, reference: undefined }
      expect(transformTask(task)).not.toHaveProperty('reference')
    })

    it('defaults estimatedTimeUnit to hours when not provided', () => {
      const task = { ...fullTask, estimatedTimeUnit: undefined }
      expect(transformTask(task).estimatedTimeUnit).toBe('hours')
    })

    it('defaults notifyBeforeHoursTimeUnit to hours when not provided', () => {
      const task = { ...fullTask, notifyBeforeHoursTimeUnit: undefined }
      expect(transformTask(task).notifyBeforeHoursTimeUnit).toBe('hours')
    })

    it('includes project-specific fields when refModel is PROJECT', () => {
      const projectTask = {
        ...fullTask,
        refModel: 'project',
        duration: 10,
        completion: 75,
        predecessors: [1, 2],
        successors: [3],
      }
      const result = transformTask(projectTask)
      expect(result.duration).toBe(10)
      expect(result.completion).toBe(75)
      expect(result.predecessors).toEqual([1, 2])
      expect(result.successors).toEqual([3])
    })

    it('excludes project-specific fields when refModel is not PROJECT', () => {
      const result = transformTask(fullTask)
      expect(result).not.toHaveProperty('duration')
      expect(result).not.toHaveProperty('completion')
    })

    it('stores fieldValueDetails and also spreads them at top level', () => {
      const task = {
        ...fullTask,
        fieldValueDetails: { 100: 'custom_val' },
      }
      const result = transformTask(task)
      expect(result.fieldValueDetails).toEqual({ 100: 'custom_val' })
      expect(result['100']).toBe('custom_val')
    })

    it('handles null fieldValueDetails', () => {
      const task = { ...fullTask, fieldValueDetails: null }
      const result = transformTask(task)
      expect(result.fieldValueDetails).toBeNull()
    })

    it('maps estimatedTime and other numeric fields', () => {
      const result = transformTask(fullTask)
      expect(result.estimatedTime).toBe(8)
      expect(result.priorityId).toBe(5)
      expect(result.taskTypeId).toBe(4)
      expect(result.groupId).toBe(2)
    })

    it('maps order from objOrder', () => {
      const result = transformTask(fullTask)
      expect(result.order).toBe(1)
    })

    it('maps referenceArchived', () => {
      const result = transformTask(fullTask)
      expect(result.referenceArchived).toBe(false)
    })

    it('maps startTime and endTime as top-level fields too', () => {
      const result = transformTask(fullTask)
      expect(result.startTime).toBe(1700000000)
      expect(result.endTime).toBe(1700100000)
    })

    it('maps fileAttachments', () => {
      const result = transformTask(fullTask)
      expect(result.fileAttachments).toEqual([{ id: 1 }])
    })

    it('maps description', () => {
      const result = transformTask(fullTask)
      expect(result.description).toBe('Detailed description')
    })

    it('includes referenceInStage when refModel is ASSET_HARDWARE', () => {
      const task = { ...fullTask, refModel: 'asset_hardware', referenceInStage: true }
      expect(transformTask(task).referenceInStage).toBe(true)
    })

    it('includes referenceInStage when refModel is CMDB', () => {
      const task = { ...fullTask, refModel: 'cmdb', referenceInStage: false }
      expect(transformTask(task)).toHaveProperty('referenceInStage', false)
    })

    it('excludes referenceInStage for ticket refModels (request)', () => {
      const task = { ...fullTask, refModel: 'request', referenceInStage: true }
      expect(transformTask(task)).not.toHaveProperty('referenceInStage')
    })

    it('excludes referenceInStage for non-IT/consumable assets (no Stage concept)', () => {
      const task = { ...fullTask, refModel: 'asset_non_it', referenceInStage: true }
      expect(transformTask(task)).not.toHaveProperty('referenceInStage')
    })
  })

  describe('transformTaskForServer', () => {
    it('passes through non-transformed, non-numeric keys', () => {
      const task = { name: 'My Task', statusId: 1 }
      const result = transformTaskForServer(task)
      expect(result.name).toBe('My Task')
      expect(result.statusId).toBe(1)
    })

    it('collects numeric keys into fieldValueDetails', () => {
      const task = { 100: 'custom_val', name: 'Task' }
      const result = transformTaskForServer(task)
      expect(result.fieldValueDetails).toEqual({ 100: 'custom_val' })
      expect(result).not.toHaveProperty('100')
    })

    it('merges numeric keys into existing fieldValueDetails', () => {
      const task = { fieldValueDetails: { existing: 'val' }, 789: 'new' }
      const result = transformTaskForServer(task)
      expect(result.fieldValueDetails).toEqual({ existing: 'val', 789: 'new' })
    })

    it('creates fieldValueDetails when not present but numeric keys exist', () => {
      const task = { 123: 'abc', 456: 'def' }
      const result = transformTaskForServer(task)
      expect(result.fieldValueDetails).toEqual({ 123: 'abc', 456: 'def' })
    })

    it('excludes transformedProps from direct copy', () => {
      const task = {
        stage: 2,
        duration: '10',
        parentId: 99,
        taskParentId: 55,
        taskParentModel: 'request',
      }
      const result = transformTaskForServer(task)
      expect(result).not.toHaveProperty('stage')
      expect(result).not.toHaveProperty('taskParentId')
      expect(result).not.toHaveProperty('taskParentModel')
    })

    it('maps stage to taskDependencyStage', () => {
      expect(transformTaskForServer({ stage: 3 }).taskDependencyStage).toBe(3)
    })

    it('casts duration to number', () => {
      expect(transformTaskForServer({ duration: '15' }).duration).toBe(15)
    })

    it('casts completion to number', () => {
      expect(transformTaskForServer({ completion: '75' }).completion).toBe(75)
    })

    it('maps taskParentId to parentId as number', () => {
      expect(transformTaskForServer({ taskParentId: '42' }).parentId).toBe(42)
    })

    it('maps taskParentModel to parentModel', () => {
      expect(transformTaskForServer({ taskParentModel: 'request' }).parentModel).toBe('request')
    })

    it('sets description to empty string when falsy but present', () => {
      expect(transformTaskForServer({ description: null }).description).toBe('')
      expect(transformTaskForServer({ description: '' }).description).toBe('')
    })

    it('preserves description when it has a value', () => {
      expect(transformTaskForServer({ description: 'Desc' }).description).toBe('Desc')
    })

    it('does not set description when absent', () => {
      expect(transformTaskForServer({ name: 'Task' })).not.toHaveProperty('description')
    })

    it('does not set taskDependencyStage when stage is absent', () => {
      expect(transformTaskForServer({ name: 'Task' })).not.toHaveProperty('taskDependencyStage')
    })

    it('does not set duration when absent', () => {
      expect(transformTaskForServer({ name: 'Task' })).not.toHaveProperty('duration')
    })

    it('does not set parentId when taskParentId is absent', () => {
      const result = transformTaskForServer({ name: 'Task' })
      // parentId is in transformedProps so never copied directly
      expect(result).not.toHaveProperty('parentId')
    })

    it('handles fieldValueDetails key excluded from direct copy', () => {
      const task = { fieldValueDetails: { a: 1 }, name: 'T' }
      const result = transformTaskForServer(task)
      // fieldValueDetails is in transformedProps, so it's handled specially
      expect(result.fieldValueDetails).toBeDefined()
    })
  })

  describe('tranformMovedTaskForServer', () => {
    it('maps id to taskId, newOrder to newObjOrder, stage to newStage', () => {
      expect(tranformMovedTaskForServer({ id: 10, newOrder: 3, stage: 2 })).toEqual({
        taskId: 10,
        newObjOrder: 3,
        newStage: 2,
      })
    })
  })

  describe('defaultTask', () => {
    it('has the expected shape and default values', () => {
      expect(defaultTask).toEqual({
        subject: undefined,
        statusId: undefined,
        groupId: undefined,
        technicianId: 0,
        description: undefined,
        fileAttachments: undefined,
        taskTypeId: 1,
        priorityId: 1,
        notifyBeforeHours: 0,
        estimatedTimeUnit: 'hours',
        notifyBeforeHoursTimeUnit: 'hours',
        timeRange: { startTime: undefined, endTime: undefined },
      })
    })
  })

  describe('defaultTaskForWorkflow', () => {
    it('has the expected shape and default values', () => {
      expect(defaultTaskForWorkflow).toEqual({
        technicianId: 0,
        taskTypeId: 1,
        priorityId: 1,
        notifyBeforeHours: 0,
        estimatedTimeUnit: 'hours',
        notifyBeforeHoursTimeUnit: 'hours',
      })
    })

    it('does not include fields that are only in defaultTask', () => {
      expect(defaultTaskForWorkflow).not.toHaveProperty('subject')
      expect(defaultTaskForWorkflow).not.toHaveProperty('statusId')
      expect(defaultTaskForWorkflow).not.toHaveProperty('timeRange')
    })
  })
})
