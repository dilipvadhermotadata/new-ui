import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockGet = vi.fn().mockResolvedValue({})
const mockPost = vi.fn().mockResolvedValue({})
const mockPatch = vi.fn().mockResolvedValue({})
const mockDelete = vi.fn().mockResolvedValue({})

vi.mock('@/api', () => ({
  default: {
    get: (...args) => mockGet(...args),
    post: (...args) => mockPost(...args),
    patch: (...args) => mockPatch(...args),
    delete: (...args) => mockDelete(...args),
  },
}))

vi.mock('@/data/task', () => ({
  transformTaskForServer: (task) => ({ ...task, transformed: true }),
  transformTask: (data) => ({ ...data, parsed: true }),
  tranformMovedTaskForServer: (data) => ({ ...data, moved: true }),
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key, params) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: (quals) => quals,
  buildRelationalQualificationStructure: (...args) => ({ args }),
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

import {
  getTasksApi,
  createTaskApi,
  updateTaskApi,
  getTaskApi,
  deleteTaskApi,
  updateTasksApi,
  getTaskStagesApi,
  moveTaskApi,
  getWorklogTotalTimeApi,
} from '../api'
import { isPortalLogin } from '@/utils/auth'

describe('task/api', () => {
  beforeEach(() => {
    mockGet.mockClear()
    mockPost.mockClear()
    mockPatch.mockClear()
    mockDelete.mockClear()
  })

  describe('getTasksApi', () => {
    it('calls POST search endpoint', async () => {
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      const result = await getTasksApi({ moduleName: 'request' }, 1, 10, 0)
      expect(mockPost).toHaveBeenCalledWith(
        'request/1/task/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('transforms returned tasks', async () => {
      mockPost.mockResolvedValue({
        objectList: [{ id: 1, subject: 'Test' }],
        totalCount: 1,
      })
      const result = await getTasksApi({ moduleName: 'request' }, 1, 10, 0)
      expect(result.items[0].parsed).toBe(true)
    })
  })

  describe('createTaskApi', () => {
    it('calls POST /moduleName/refId/task', async () => {
      mockPost.mockResolvedValue({ id: 1 })
      await createTaskApi('request', 5, { subject: 'New task' })
      expect(mockPost).toHaveBeenCalledWith(
        '/request/5/task',
        expect.objectContaining({ transformed: true }),
        expect.any(Object)
      )
    })

    it('works without moduleName and refId', async () => {
      mockPost.mockResolvedValue({ id: 1 })
      await createTaskApi(null, null, { subject: 'task' })
      expect(mockPost).toHaveBeenCalledWith('/task', expect.any(Object), expect.any(Object))
    })
  })

  describe('updateTaskApi', () => {
    it('calls PATCH /moduleName/refId/task/{id}', async () => {
      mockPatch.mockResolvedValue({ id: 1 })
      await updateTaskApi('request', 5, { id: 1, subject: 'Updated' })
      expect(mockPatch).toHaveBeenCalledWith(
        '/request/5/task/1',
        expect.objectContaining({ transformed: true }),
        expect.any(Object)
      )
    })
  })

  describe('getTaskApi', () => {
    it('calls GET /moduleName/refId/task/{id}', async () => {
      mockGet.mockResolvedValue({ id: 1 })
      const result = await getTaskApi('request', 5, 1)
      expect(mockGet).toHaveBeenCalledWith('/request/5/task/1')
      expect(result.parsed).toBe(true)
    })
  })

  describe('deleteTaskApi', () => {
    it('calls DELETE /moduleName/refId/task/{id}', async () => {
      await deleteTaskApi('request', 5, { id: 1 })
      expect(mockDelete).toHaveBeenCalledWith('/request/5/task/1', expect.any(Object))
    })
  })

  describe('updateTasksApi', () => {
    it('calls PATCH bulk update endpoint', async () => {
      await updateTasksApi('request', 5, { 1: { statusId: 2 } })
      expect(mockPatch).toHaveBeenCalledWith(
        'request/5/task/bulk/update',
        { 1: { statusId: 2 } },
        expect.any(Object)
      )
    })
  })

  describe('getTaskStagesApi', () => {
    it('calls GET stage endpoint and transforms response', async () => {
      mockGet.mockResolvedValue({
        totalStage: 3,
        activeStage: 1,
        stages: [{ totalTasks: 5, completedTasks: 2 }],
      })
      const result = await getTaskStagesApi('request', 5)
      expect(mockGet).toHaveBeenCalledWith('request/5/task/stage')
      expect(result.total).toBe(3)
      expect(result.activeStage).toBe(1)
      expect(result.stages[0]).toEqual({ total: 5, completed: 2 })
    })
  })

  describe('moveTaskApi', () => {
    it('calls POST /moveTask', async () => {
      mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
      await moveTaskApi({ taskId: 1 })
      expect(mockPost).toHaveBeenCalledWith(
        '/moveTask',
        expect.objectContaining({ moved: true }),
        expect.any(Object)
      )
    })
  })

  describe('getWorklogTotalTimeApi', () => {
    it('calls GET worklog totalTime endpoint', async () => {
      mockGet.mockResolvedValue({ totalTime: 120 })
      await getWorklogTotalTimeApi(1)
      expect(mockGet).toHaveBeenCalledWith('task/1/worklog/totalTime')
    })
  })
})

describe('task/api — buildQualifications branches', () => {
  beforeEach(() => {
    mockPost.mockClear()
    isPortalLogin.mockReturnValue(false)
  })

  it('adds subject filter qualification when filter is present', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'request', filter: 'foo' }, 1)
    const sentPayload = mockPost.mock.calls[0][1]
    expect(sentPayload).toHaveProperty('qualDetails')
  })

  it('adds stage qualification when stage is defined', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'request', stage: 1 }, 1)
    const sentPayload = mockPost.mock.calls[0][1]
    expect(sentPayload).toHaveProperty('qualDetails')
  })

  it('uses 0 fallback for stage qualification when stage is 0/falsy', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'request', stage: 0 }, 1)
    const sentPayload = mockPost.mock.calls[0][1]
    expect(sentPayload).toHaveProperty('qualDetails')
  })

  it('adds a statusId qualification with the given operator and ids', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'request', statusIds: [7, 9], statusOperator: 'not_in' }, 1)
    // The qualification builder is mocked to echo its arguments.
    expect(mockPost.mock.calls[0][1].qualDetails[0].args).toEqual([
      'request.task.statusId',
      'not_in',
      [7, 9],
      'long',
    ])
  })

  it('skips the statusId qualification when no ids are given', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'request', statusIds: [], statusOperator: 'in' }, 1)
    expect(mockPost.mock.calls[0][1]).toEqual({})
  })

  it('passes both filter and stage when both present', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'request', filter: 'x', stage: 2 }, 1)
    const sentPayload = mockPost.mock.calls[0][1]
    expect(sentPayload).toHaveProperty('qualDetails')
  })
})

describe('task/api — getTasksApi additional branches', () => {
  beforeEach(() => {
    mockPost.mockClear()
    isPortalLogin.mockReturnValue(false)
  })

  it('passes sortBy as sort_by param when provided', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'request', sortBy: 'createdTime' }, 1, 50, 10)
    expect(mockPost).toHaveBeenCalledWith(
      'request/1/task/search/byqual',
      expect.any(Object),
      expect.objectContaining({ params: { offset: 10, size: 50, sort_by: 'createdTime' } })
    )
  })

  it('uses default offset=0 and size=1000 when not provided', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'request' }, 1)
    expect(mockPost).toHaveBeenCalledWith(
      'request/1/task/search/byqual',
      expect.any(Object),
      expect.objectContaining({ params: { offset: 0, size: 1000 } })
    )
  })

  it('falls back to empty array when objectList missing', async () => {
    mockPost.mockResolvedValue({ totalCount: 0 })
    const result = await getTasksApi({ moduleName: 'request' }, 1)
    expect(result.items).toEqual([])
  })
})

describe('task/api — refId/moduleName fallback branches', () => {
  beforeEach(() => {
    mockGet.mockClear()
    mockPost.mockClear()
    mockPatch.mockClear()
    mockDelete.mockClear()
    isPortalLogin.mockReturnValue(false)
  })

  it('updateTaskApi works without moduleName/refId', async () => {
    mockPatch.mockResolvedValue({ id: 1 })
    await updateTaskApi(null, null, { id: 1, subject: 'x' })
    expect(mockPatch).toHaveBeenCalledWith('/task/1', expect.any(Object), expect.any(Object))
  })

  it('getTaskApi works without moduleName/refId', async () => {
    mockGet.mockResolvedValue({ id: 1 })
    await getTaskApi(null, null, 1)
    expect(mockGet).toHaveBeenCalledWith('/task/1')
  })

  it('deleteTaskApi works without moduleName/refId', async () => {
    await deleteTaskApi(null, null, { id: 1 })
    expect(mockDelete).toHaveBeenCalledWith('/task/1', expect.any(Object))
  })
})

describe('task/api — getTaskStagesApi/moveTaskApi fallbacks', () => {
  beforeEach(() => {
    mockGet.mockClear()
    mockPost.mockClear()
    isPortalLogin.mockReturnValue(false)
  })

  it('getTaskStagesApi falls back to empty stages array', async () => {
    mockGet.mockResolvedValue({ totalStage: 0, activeStage: 0 })
    const result = await getTaskStagesApi('request', 5)
    expect(result.stages).toEqual([])
  })

  it('moveTaskApi transforms returned tasks', async () => {
    mockPost.mockResolvedValue({
      objectList: [{ id: 1, subject: 'Moved' }],
      totalCount: 1,
    })
    const result = await moveTaskApi({ taskId: 1 })
    expect(result.items[0].parsed).toBe(true)
    expect(result.total).toBe(1)
  })

  it('moveTaskApi falls back to empty array when objectList missing', async () => {
    mockPost.mockResolvedValue({ totalCount: 0 })
    const result = await moveTaskApi({ taskId: 1 })
    expect(result.items).toEqual([])
  })
})

describe('task/api — isPortalLogin true', () => {
  beforeEach(() => {
    mockGet.mockClear()
    mockPost.mockClear()
    mockPatch.mockClear()
    mockDelete.mockClear()
    isPortalLogin.mockReturnValue(true)
  })

  it('createTaskApi prefixes URL with cportal', async () => {
    mockPost.mockResolvedValue({ id: 1 })
    await createTaskApi('request', 5, { subject: 'New' })
    expect(mockPost).toHaveBeenCalledWith(
      '/cportal/request/5/task',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('updateTaskApi prefixes URL with cportal', async () => {
    mockPatch.mockResolvedValue({ id: 1 })
    await updateTaskApi('request', 5, { id: 1, subject: 'U' })
    expect(mockPatch).toHaveBeenCalledWith(
      '/cportal/request/5/task/1',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getTaskApi prefixes URL with cportal', async () => {
    mockGet.mockResolvedValue({ id: 1 })
    await getTaskApi('request', 5, 1)
    expect(mockGet).toHaveBeenCalledWith('/cportal/request/5/task/1')
  })

  it('deleteTaskApi prefixes URL with cportal', async () => {
    await deleteTaskApi('request', 5, { id: 1 })
    expect(mockDelete).toHaveBeenCalledWith('/cportal/request/5/task/1', expect.any(Object))
  })

  it('updateTasksApi prefixes URL with cportal/', async () => {
    await updateTasksApi('request', 5, { 1: { statusId: 2 } })
    expect(mockPatch).toHaveBeenCalledWith(
      'cportal/request/5/task/bulk/update',
      { 1: { statusId: 2 } },
      expect.any(Object)
    )
  })

  it('getTaskStagesApi prefixes URL with cportal/', async () => {
    mockGet.mockResolvedValue({ totalStage: 0, activeStage: 0, stages: [] })
    await getTaskStagesApi('request', 5)
    expect(mockGet).toHaveBeenCalledWith('cportal/request/5/task/stage')
  })

  it('moveTaskApi prefixes URL with cportal/', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await moveTaskApi({ taskId: 1 })
    expect(mockPost).toHaveBeenCalledWith(
      'cportal//moveTask',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getWorklogTotalTimeApi prefixes URL with cportal/', async () => {
    mockGet.mockResolvedValue({})
    await getWorklogTotalTimeApi(99)
    expect(mockGet).toHaveBeenCalledWith('cportal/task/99/worklog/totalTime')
  })
})

describe('getTasksApi archived flag (TFS-49328)', () => {
  beforeEach(() => mockPost.mockClear())

  it('sends archived=true as a query param for archived resources', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'asset_hardware', archived: true }, 7, 10, 0)
    expect(mockPost.mock.calls[0][2].params).toMatchObject({ archived: true })
  })

  it('omits archived param when resource is active', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'request', archived: false }, 7, 10, 0)
    expect(mockPost.mock.calls[0][2].params).not.toHaveProperty('archived')
  })

  it('omits archived param when not provided', async () => {
    mockPost.mockResolvedValue({ objectList: [], totalCount: 0 })
    await getTasksApi({ moduleName: 'request' }, 7, 10, 0)
    expect(mockPost.mock.calls[0][2].params).not.toHaveProperty('archived')
  })
})
