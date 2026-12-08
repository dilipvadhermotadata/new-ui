import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k, opts) => (opts ? `${k}:${JSON.stringify(opts)}` : k),
  getRootPluaralTranslator: () => (k) => `tc:${k}`,
}))
vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, src) => ({
    field,
    op,
    value,
    type,
    src,
  })),
  transformBinaryQualForServer: vi.fn((a, b, op) => ({ binary: true, a, b, op })),
}))
vi.mock('@/data/attachment', () => ({
  transformAttachment: vi.fn((a) => ({ ...a, attachT: true })),
  transformAttachmentForServer: vi.fn((a) => ({ ...a, attachS: true })),
}))
vi.mock('@/data/recursive', () => ({
  transformRecursive: vi.fn((data) => data),
  flattenRecursive: vi.fn((data) => (Array.isArray(data) ? data : [data])),
  buildHierarchy: vi.fn((data) => data),
}))

import {
  transformPlanningTaskForList,
  transformPlanningTaskForRecursive,
  transformPlanningTaskRecursive,
  transformPlanningTask,
  transformPlanningTaskForServer,
  transformPlanningTaskForBulkUpdate,
  createTaskApi,
  updateTaskApi,
  getTaskApi,
  deleteTaskApi,
  createSummaryTaskApi,
  updateSummaryTaskApi,
  deleteSummaryTaskApi,
  getTasksApi,
  getPlanningTasksApi,
  updateTasksApi,
  projectTasksBulkUpdateApi,
} from '../api'
import { isPortalLogin } from '@utils/auth'

describe('project-task/api — transforms', () => {
  describe('transformPlanningTaskForList', () => {
    it('transforms a raw task to list format', () => {
      const raw = {
        id: 1,
        name: 'T1',
        subject: 'Sub',
        model: 'task',
        statusId: 2,
        technicianId: 3,
        groupId: 4,
        description: 'desc',
        fileAttachments: [{ id: 'a' }],
        taskTypeId: 5,
        priorityId: 6,
        startTime: 1000,
        endTime: 2000,
        objOrder: 1,
        notifyBeforeHours: 24,
        notifyBeforeHoursTimeUnit: 'hours',
        createdTime: 999,
        createdById: 7,
        duration: 10,
        completion: 55.5,
        predecessors: [8],
        successors: [9],
        parentId: 0,
        parentModel: 'project',
        colourCode: '#abc',
        estimatedTime: 5,
        estimatedTimeUnit: 'hours',
        fieldValueDetails: { 100: 'val' },
      }
      const result = transformPlanningTaskForList(raw)
      expect(result.taskId).toBe(1)
      expect(result.name).toBe('T1')
      expect(result.type).toBe('task')
      expect(result.timeRange).toEqual({ startTime: 1000, endTime: 2000 })
      expect(result.completion).toBe('56') // toFixed(0)
      expect(result.moduleName).toBe('project')
      expect(result.fileAttachments[0].attachT).toBe(true)
      expect(result.expanded).toBe(true) // parentModel !== 'task'
    })

    it('defaults completion to "0" when null', () => {
      const raw = { completion: null, fileAttachments: [], predecessors: [], successors: [] }
      const result = transformPlanningTaskForList(raw)
      expect(result.completion).toBe('0')
    })
  })

  describe('transformPlanningTaskForServer', () => {
    it('transforms for server with basic fields', () => {
      const task = {
        subject: 'Sub',
        groupId: 1,
        statusId: 2,
        technicianId: 3,
        taskTypeId: 4,
        priorityId: 5,
        startTime: 1000,
        endTime: 2000,
        duration: 10,
        completion: 50,
        predecessors: [6],
        successors: [7],
        taskParentId: 0,
        taskParentModel: 'project',
        color: '#abc',
      }
      const result = transformPlanningTaskForServer(task)
      expect(result.subject).toBe('Sub')
      expect(result.colourCode).toBe('#abc')
      expect(result.parentId).toBe(0)
      expect(result.duration).toBe(10)
    })

    it('moves numeric keys to fieldValueDetails', () => {
      const task = {
        subject: 'S',
        statusId: 1,
        technicianId: 1,
        taskTypeId: 1,
        priorityId: 1,
        color: '#fff',
        100: 'custom_val',
        predecessors: [],
        successors: [],
      }
      const result = transformPlanningTaskForServer(task)
      expect(result.fieldValueDetails['100']).toBe('custom_val')
    })
  })

  describe('transformPlanningTaskForBulkUpdate', () => {
    it('extracts bulk update fields', () => {
      const task = {
        taskId: 10,
        name: 'T',
        subject: 'S',
        taskParentId: 5,
        taskParentModel: 'summary_task',
        type: 'task',
        order: 1,
      }
      const result = transformPlanningTaskForBulkUpdate(task)
      expect(result).toEqual({
        id: 10,
        name: 'T',
        subject: 'S',
        parentId: 5,
        parentModel: 'summary_task',
        model: 'task',
      })
    })
  })
})

describe('project-task/api — API calls', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('createTaskApi', () => {
    it('POST to /:module/:refId/task', async () => {
      Api.post.mockResolvedValueOnce({ id: 1, name: 'T1', model: 'task' })
      const result = await createTaskApi('project', 5, { subject: 'S' })
      expect(Api.post).toHaveBeenCalledWith(
        'project/5/task',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result.id).toBe(1)
    })
  })

  describe('updateTaskApi', () => {
    it('PATCH to /:module/:refId/task/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 10, name: 'Updated' })
      await updateTaskApi('project', 5, { id: 10, subject: 'U' })
      expect(Api.patch).toHaveBeenCalledWith(
        'project/5/task/10',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getTaskApi', () => {
    it('GET /:module/:refId/task/:id', async () => {
      Api.get.mockResolvedValueOnce({ id: 10 })
      await getTaskApi('project', 5, 10)
      expect(Api.get).toHaveBeenCalledWith('project/5/task/10')
    })
  })

  describe('deleteTaskApi', () => {
    it('DELETE /:module/:refId/task/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteTaskApi('project', 5, { id: 10 })
      expect(Api.delete).toHaveBeenCalledWith('project/5/task/10', expect.any(Object))
    })
  })

  describe('createSummaryTaskApi', () => {
    it('POST to /:module/:refId/summarytask', async () => {
      Api.post.mockResolvedValueOnce({ id: 20, name: 'ST' })
      await createSummaryTaskApi('project', 5, { name: 'ST' })
      expect(Api.post).toHaveBeenCalledWith(
        'project/5/summarytask',
        { name: 'ST' },
        expect.any(Object)
      )
    })
  })

  describe('updateSummaryTaskApi', () => {
    it('PATCH to /:module/:refId/summarytask/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 20, name: 'Updated ST' })
      await updateSummaryTaskApi('project', 5, { id: 20, name: 'Updated ST' })
      expect(Api.patch).toHaveBeenCalledWith(
        'project/5/summarytask/20',
        { name: 'Updated ST' },
        expect.any(Object)
      )
    })
  })

  describe('deleteSummaryTaskApi', () => {
    it('DELETE /:module/:refId/summarytask/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteSummaryTaskApi('project', 5, { id: 20 })
      expect(Api.delete).toHaveBeenCalledWith('project/5/summarytask/20', expect.any(Object))
    })
  })

  describe('updateTasksApi', () => {
    it('PATCH bulk update with ordered payload', async () => {
      Api.patch.mockResolvedValueOnce({})
      const tasks = [
        { taskId: 1, taskParentId: 0, taskParentModel: 'project' },
        { taskId: 2, taskParentId: 1, taskParentModel: 'summary_task' },
      ]
      await updateTasksApi('project', 5, tasks)
      expect(Api.patch).toHaveBeenCalledWith(
        'project/5/task/bulk/update',
        {
          1: { objOrder: 1, parentId: 0, parentModel: 'project' },
          2: { objOrder: 2, parentId: 1, parentModel: 'summary_task' },
        },
        expect.any(Object)
      )
    })
  })

  describe('getTasksApi', () => {
    it('POST search and transforms results', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [
          { id: 1, completion: 50, fileAttachments: [], predecessors: [], successors: [] },
        ],
        totalCount: 1,
      })
      const result = await getTasksApi({ moduleName: 'project' }, 5, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        'project/5/task/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })
  })

  describe('projectTasksBulkUpdateApi', () => {
    it('PATCH to /project/:id/planningtasks/bulk/update', async () => {
      Api.patch.mockResolvedValueOnce({})
      await projectTasksBulkUpdateApi(5, [])
      expect(Api.patch).toHaveBeenCalledWith(
        'project/5/planningtasks/bulk/update',
        expect.any(Array),
        expect.any(Object)
      )
    })

    it('respects notify=false flag', async () => {
      Api.patch.mockResolvedValueOnce({})
      await projectTasksBulkUpdateApi(7, [], false)
      expect(Api.patch).toHaveBeenCalledWith(
        'project/7/planningtasks/bulk/update',
        expect.any(Array),
        expect.objectContaining({ notify: false })
      )
    })
  })
})

describe('project-task/api — additional transform branches', () => {
  describe('transformPlanningTaskForList branches', () => {
    it('includes parentId when refId is present', () => {
      const result = transformPlanningTaskForList({
        refId: 99,
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      })
      expect(result.parentId).toBe(99)
    })

    it('includes reference when present', () => {
      const result = transformPlanningTaskForList({
        reference: { id: 5, type: 'project' },
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      })
      expect(result.reference).toEqual({ id: 5, type: 'project' })
    })

    it('uses #565656 color for summary_task model', () => {
      const result = transformPlanningTaskForList({
        model: 'summary_task',
        colourCode: '#abc',
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      })
      expect(result.color).toBe('#565656')
    })

    it('uses task colourCode when not summary_task', () => {
      const result = transformPlanningTaskForList({
        model: 'task',
        colourCode: '#xyz',
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      })
      expect(result.color).toBe('#xyz')
    })

    it('expanded is false when parentModel is task', () => {
      const result = transformPlanningTaskForList({
        parentModel: 'task',
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      })
      expect(result.expanded).toBe(false)
    })

    it('defaults predecessors/successors to empty arrays when missing', () => {
      const result = transformPlanningTaskForList({
        completion: 0,
        fileAttachments: [],
      })
      expect(result.predecessors).toEqual([])
      expect(result.successors).toEqual([])
    })

    it('spreads fieldValueDetails into top-level result', () => {
      const result = transformPlanningTaskForList({
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
        fieldValueDetails: { 100: 'val', 200: 'val2' },
      })
      expect(result['100']).toBe('val')
      expect(result['200']).toBe('val2')
    })
  })

  describe('transformPlanningTaskForRecursive', () => {
    it('uses task.taskId as id when present', () => {
      const result = transformPlanningTaskForRecursive({
        taskId: 42,
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      })
      expect(result.id).toBe(42)
    })

    it('falls back to generated id when taskId is missing', () => {
      const result = transformPlanningTaskForRecursive({
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      })
      expect(result.id).toBe('gen-id')
    })
  })

  describe('transformPlanningTaskRecursive', () => {
    it('flattens, builds hierarchy and transforms recursively', () => {
      const tasks = [
        { id: 1, taskId: 1, completion: 0, fileAttachments: [], predecessors: [], successors: [] },
      ]
      const result = transformPlanningTaskRecursive(tasks)
      expect(result).toBeDefined()
    })
  })

  describe('transformPlanningTask', () => {
    it('uses raw id and refModel for moduleName', () => {
      const result = transformPlanningTask({
        id: 99,
        name: 'N',
        refModel: 'project',
        model: 'task',
        colourCode: '#aaa',
        completion: 75.4,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      })
      expect(result.id).toBe(99)
      expect(result.moduleName).toBe('project')
      expect(result.color).toBe('#aaa')
      expect(result.completion).toBe('75')
    })

    it('includes parentId when refId is present', () => {
      const result = transformPlanningTask({
        refId: 7,
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      })
      expect(result.parentId).toBe(7)
    })

    it('includes reference when present', () => {
      const result = transformPlanningTask({
        reference: { id: 1 },
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      })
      expect(result.reference).toEqual({ id: 1 })
    })

    it('spreads fieldValueDetails to top level', () => {
      const result = transformPlanningTask({
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
        fieldValueDetails: { 50: 'foo' },
      })
      expect(result['50']).toBe('foo')
    })
  })

  describe('transformPlanningTaskForServer branches', () => {
    it('includes description key when present (even empty)', () => {
      const result = transformPlanningTaskForServer({
        description: '',
        predecessors: [],
        successors: [],
      })
      expect(result).toHaveProperty('description', '')
    })

    it('omits description key when not present in task', () => {
      const result = transformPlanningTaskForServer({
        predecessors: [],
        successors: [],
      })
      expect(result).not.toHaveProperty('description')
    })

    it('transforms fileAttachments when present', () => {
      const result = transformPlanningTaskForServer({
        fileAttachments: [{ id: 1 }],
        predecessors: [],
        successors: [],
      })
      expect(result.fileAttachments[0].attachS).toBe(true)
    })

    it('omits fileAttachments key when not present', () => {
      const result = transformPlanningTaskForServer({
        predecessors: [],
        successors: [],
      })
      expect(result).not.toHaveProperty('fileAttachments')
    })

    it('falls back to timeRange.startTime/endTime when top-level missing', () => {
      const result = transformPlanningTaskForServer({
        timeRange: { startTime: 100, endTime: 200 },
        predecessors: [],
        successors: [],
      })
      expect(result.startTime).toBe(100)
      expect(result.endTime).toBe(200)
    })

    it('omits duration when falsy', () => {
      const result = transformPlanningTaskForServer({
        duration: 0,
        predecessors: [],
        successors: [],
      })
      expect(result).not.toHaveProperty('duration')
    })

    it('omits completion when falsy', () => {
      const result = transformPlanningTaskForServer({
        completion: 0,
        predecessors: [],
        successors: [],
      })
      expect(result).not.toHaveProperty('completion')
    })

    it('merges numeric keys with existing fieldValueDetails', () => {
      const result = transformPlanningTaskForServer({
        fieldValueDetails: { existing: 'a' },
        50: 'merged',
        predecessors: [],
        successors: [],
      })
      expect(result.fieldValueDetails).toMatchObject({ existing: 'a', 50: 'merged' })
    })

    it('creates fieldValueDetails when only numeric key present', () => {
      const result = transformPlanningTaskForServer({
        77: 'only',
        predecessors: [],
        successors: [],
      })
      expect(result.fieldValueDetails).toEqual({ 77: 'only' })
    })

    it('passes stage as taskDependencyStage', () => {
      const result = transformPlanningTaskForServer({
        stage: 'started',
        predecessors: [],
        successors: [],
      })
      expect(result.taskDependencyStage).toBe('started')
    })

    it('defaults parentId to 0 when taskParentId missing', () => {
      const result = transformPlanningTaskForServer({
        predecessors: [],
        successors: [],
      })
      expect(result.parentId).toBe(0)
    })
  })
})

describe('project-task/api — buildQualifications branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLogin.mockReturnValue(false)
  })

  it('adds subject filter qualification when filter is present', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'project', filter: 'foo' }, 5)
    const sentPayload = Api.post.mock.calls[0][1]
    expect(sentPayload).toHaveProperty('qualDetails')
  })

  it('adds ids qualification when ids is present', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'project', ids: [1, 2] }, 5)
    const sentPayload = Api.post.mock.calls[0][1]
    expect(sentPayload).toHaveProperty('qualDetails')
  })

  it('adds milestone qualification when milestone+milestoneId present', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'project', milestone: true, milestoneId: 8 }, 5)
    const sentPayload = Api.post.mock.calls[0][1]
    expect(sentPayload).toHaveProperty('qualDetails')
  })

  it('adds task qualification when task+milestoneId present', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'project', task: true, milestoneId: 8 }, 5)
    const sentPayload = Api.post.mock.calls[0][1]
    expect(sentPayload).toHaveProperty('qualDetails')
  })

  it('adds unassigned qualification when unassigned filter present', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'project', unassigned: true }, 5)
    const sentPayload = Api.post.mock.calls[0][1]
    expect(sentPayload).toHaveProperty('qualDetails')
  })

  it('adds overdue qualification when overdue filter present', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'project', overdue: true }, 5)
    const sentPayload = Api.post.mock.calls[0][1]
    expect(sentPayload).toHaveProperty('qualDetails')
  })

  it('passes sortBy as sort_by param when provided', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'project', sortBy: 'name' }, 5, 50, 10)
    expect(Api.post).toHaveBeenCalledWith(
      'project/5/task/search/byqual',
      expect.any(Object),
      expect.objectContaining({ params: { offset: 10, size: 50, sort_by: 'name' } })
    )
  })
})

describe('project-task/api — getPlanningTasksApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLogin.mockReturnValue(false)
  })

  it('POSTs to /:module/:id/plannigtasks and returns hierarchy + items', async () => {
    Api.post.mockResolvedValueOnce([
      { id: 1, objOrder: 1, completion: 0, fileAttachments: [], predecessors: [], successors: [] },
    ])
    const result = await getPlanningTasksApi({ moduleName: 'project' }, 7, 100, 0)
    expect(Api.post).toHaveBeenCalledWith(
      'project/7/plannigtasks',
      expect.any(Object),
      expect.objectContaining({ params: { offset: 0, size: 100 } })
    )
    expect(result).toHaveProperty('hierarchy')
    expect(result).toHaveProperty('items')
  })

  // The shared task filter supplies a ready-built qualification; the endpoint body must
  // wrap it in qualDetails, and an absent filter must be exactly {} — not an empty wrapper.
  it('wraps a prebuilt qualification in qualDetails', async () => {
    Api.post.mockResolvedValueOnce([])
    const qualification = {
      type: 'FlatQualificationRest',
      quals: [{ type: 'RelationalQualificationRest' }],
    }
    await getPlanningTasksApi({ moduleName: 'project', qualification }, 7)
    expect(Api.post).toHaveBeenCalledWith(
      'project/7/plannigtasks',
      { qualDetails: qualification },
      expect.any(Object)
    )
  })

  it('sends an empty body when there is no qualification and no legacy filter', async () => {
    Api.post.mockResolvedValueOnce([])
    await getPlanningTasksApi({ moduleName: 'project' }, 7)
    expect(Api.post).toHaveBeenCalledWith('project/7/plannigtasks', {}, expect.any(Object))
  })

  it('still builds the legacy qualification when filter keys are supplied', async () => {
    Api.post.mockResolvedValueOnce([])
    await getPlanningTasksApi({ moduleName: 'project', overdue: true }, 7)
    const [, body] = Api.post.mock.calls[0]
    expect(body).toHaveProperty('qualDetails')
    expect(body.qualDetails).not.toBeUndefined()
  })

  it('prefers the prebuilt qualification over legacy filter keys', async () => {
    Api.post.mockResolvedValueOnce([])
    const qualification = { type: 'FlatQualificationRest', quals: [{ type: 'Rel' }] }
    await getPlanningTasksApi({ moduleName: 'project', qualification, overdue: true }, 7)
    expect(Api.post).toHaveBeenCalledWith(
      'project/7/plannigtasks',
      { qualDetails: qualification },
      expect.any(Object)
    )
  })

  it('prefixes cportal/ on the support portal while keeping the body shape', async () => {
    isPortalLogin.mockReturnValue(true)
    Api.post.mockResolvedValueOnce([])
    const qualification = { type: 'FlatQualificationRest', quals: [{ type: 'Rel' }] }
    await getPlanningTasksApi({ moduleName: 'project', qualification }, 7)
    expect(Api.post).toHaveBeenCalledWith(
      'cportal/project/7/plannigtasks',
      { qualDetails: qualification },
      expect.any(Object)
    )
  })

  it('uses default offset=0 and size=1000 when not provided', async () => {
    Api.post.mockResolvedValueOnce([])
    await getPlanningTasksApi({ moduleName: 'project' }, 7)
    expect(Api.post).toHaveBeenCalledWith(
      'project/7/plannigtasks',
      expect.any(Object),
      expect.objectContaining({ params: { offset: 0, size: 1000 } })
    )
  })

  it('handles null response from API', async () => {
    Api.post.mockResolvedValueOnce(null)
    const result = await getPlanningTasksApi({ moduleName: 'project' }, 7)
    expect(result.items).toEqual([])
  })

  it('filters hierarchy when serchable is true', async () => {
    Api.post.mockResolvedValueOnce([
      {
        id: 1,
        objOrder: 1,
        model: 'task',
        completion: 0,
        fileAttachments: [],
        predecessors: [],
        successors: [],
      },
    ])
    const result = await getPlanningTasksApi({ moduleName: 'project', serchable: true }, 7)
    expect(result.hierarchy.every((h) => h.type === 'task' || (h.children || []).length)).toBe(true)
  })
})

describe('project-task/api — isPortalLogin true', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLogin.mockReturnValue(true)
  })

  it('prefixes URL with cportal/ for createTaskApi', async () => {
    Api.post.mockResolvedValueOnce({ id: 1, model: 'task' })
    await createTaskApi('project', 5, { subject: 'S' })
    expect(Api.post).toHaveBeenCalledWith(
      'cportal/project/5/task',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('prefixes URL with cportal/ for getTaskApi', async () => {
    Api.get.mockResolvedValueOnce({ id: 1 })
    await getTaskApi('project', 5, 10)
    expect(Api.get).toHaveBeenCalledWith('cportal/project/5/task/10')
  })

  it('prefixes URL with cportal/ for updateTaskApi', async () => {
    Api.patch.mockResolvedValueOnce({ id: 10 })
    await updateTaskApi('project', 5, { id: 10, subject: 'U' })
    expect(Api.patch).toHaveBeenCalledWith(
      'cportal/project/5/task/10',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('prefixes URL with cportal/ for deleteTaskApi', async () => {
    Api.delete.mockResolvedValueOnce({})
    await deleteTaskApi('project', 5, { id: 10 })
    expect(Api.delete).toHaveBeenCalledWith('cportal/project/5/task/10', expect.any(Object))
  })

  it('prefixes URL with cportal/ for createSummaryTaskApi', async () => {
    Api.post.mockResolvedValueOnce({ id: 1, model: 'summary_task' })
    await createSummaryTaskApi('project', 5, { name: 'ST' })
    expect(Api.post).toHaveBeenCalledWith(
      'cportal/project/5/summarytask',
      { name: 'ST' },
      expect.any(Object)
    )
  })

  it('prefixes URL with cportal/ for getPlanningTasksApi', async () => {
    Api.post.mockResolvedValueOnce([])
    await getPlanningTasksApi({ moduleName: 'project' }, 5)
    expect(Api.post).toHaveBeenCalledWith(
      'cportal/project/5/plannigtasks',
      expect.any(Object),
      expect.any(Object)
    )
  })
})
