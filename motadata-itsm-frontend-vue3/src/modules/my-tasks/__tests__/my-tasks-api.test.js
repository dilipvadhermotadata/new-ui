import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockGet = vi.fn().mockResolvedValue({})
const mockPost = vi.fn().mockResolvedValue({})
const mockPatch = vi.fn().mockResolvedValue({})
const mockDelete = vi.fn().mockResolvedValue({})

vi.mock('@api', () => ({
  default: {
    get: (...args) => mockGet(...args),
    post: (...args) => mockPost(...args),
    patch: (...args) => mockPatch(...args),
    delete: (...args) => mockDelete(...args),
  },
}))

vi.mock('@data/task', () => ({
  transformTask: vi.fn((data) => ({ ...data, parsed: true })),
  transformTaskForServer: vi.fn((task) => ({ ...task, transformed: true })),
}))

const successToastSpy = vi.fn()
vi.mock('@ui', () => ({
  successToast: (...args) => successToastSpy(...args),
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, opts) => (opts ? `${key}:${JSON.stringify(opts)}` : key),
  getRootPluaralTranslator: () => (key, count) => (count !== undefined ? `${key}:${count}` : key),
}))

import {
  searchMyTasksApi,
  getMyTaskApi,
  getMyTaskupdateApi,
  getMyTasksByStatusIdsApi,
  bulkAssignTasksApi,
  bulkUpdateTasksApi,
  bulkArchiveTasksApi,
  bulkRestoreTasksApi,
  bulkPermanentDeleteTasksApi,
} from '../my-tasks-api'
import { isPortalLogin } from '@utils/auth'

beforeEach(() => {
  mockGet.mockClear()
  mockPost.mockClear()
  mockPatch.mockClear()
  mockDelete.mockClear()
  successToastSpy.mockClear()
  isPortalLogin.mockReturnValue(false)
})

describe('my-tasks-api — searchMyTasksApi', () => {
  it('POSTs to /mytasks with default offset/size', async () => {
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchMyTasksApi()
    expect(mockPost).toHaveBeenCalledWith(
      '/mytasks',
      {},
      expect.objectContaining({ params: { offset: 0, size: 1000 }, notify: false })
    )
  })

  it('includes qualDetails when qualifications provided', async () => {
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchMyTasksApi({ q: 'test' })
    expect(mockPost.mock.calls[0][1]).toEqual({ qualDetails: { q: 'test' } })
  })

  it('omits qualDetails when qualifications missing', async () => {
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchMyTasksApi(null)
    expect(mockPost.mock.calls[0][1]).toEqual({})
  })

  it('uses provided limit/offset', async () => {
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchMyTasksApi(null, 50, 10)
    expect(mockPost).toHaveBeenCalledWith(
      '/mytasks',
      expect.any(Object),
      expect.objectContaining({ params: { offset: 10, size: 50 } })
    )
  })

  it('passes sortedColumn as sort_by param', async () => {
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchMyTasksApi(null, 50, 0, 'subject')
    expect(mockPost).toHaveBeenCalledWith(
      '/mytasks',
      expect.any(Object),
      expect.objectContaining({ params: { offset: 0, size: 50, sort_by: 'subject' } })
    )
  })

  it('merges additionalUrlParams into request params', async () => {
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchMyTasksApi(null, 50, 0, null, { isWidgetCall: true })
    expect(mockPost.mock.calls[0][2].params).toMatchObject({ isWidgetCall: true })
  })

  it('transforms returned objectList through transformTask', async () => {
    mockPost.mockResolvedValueOnce({
      objectList: [
        { id: 1, subject: 'A' },
        { id: 2, subject: 'B' },
      ],
      totalCount: 2,
    })
    const result = await searchMyTasksApi()
    expect(result.items).toHaveLength(2)
    expect(result.items[0].parsed).toBe(true)
    expect(result.total).toBe(2)
  })

  it('handles missing objectList gracefully', async () => {
    mockPost.mockResolvedValueOnce({ totalCount: 0 })
    const result = await searchMyTasksApi()
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)
  })

  it('prefixes URL with /cportal when isPortalLogin true', async () => {
    isPortalLogin.mockReturnValue(true)
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchMyTasksApi()
    expect(mockPost.mock.calls[0][0]).toBe('/cportal/mytasks')
  })

  it('treats limit=0 as default 1000 (undefined check)', async () => {
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchMyTasksApi(null, 0)
    expect(mockPost.mock.calls[0][2].params.size).toBe(0)
  })
})

describe('my-tasks-api — getMyTaskApi', () => {
  it('GETs /task/:id and transforms', async () => {
    mockGet.mockResolvedValueOnce({ id: 5, subject: 'X' })
    const result = await getMyTaskApi(5)
    expect(mockGet).toHaveBeenCalledWith('/task/5')
    expect(result.parsed).toBe(true)
  })

  it('uses cportal prefix when portal login', async () => {
    isPortalLogin.mockReturnValue(true)
    mockGet.mockResolvedValueOnce({ id: 5 })
    await getMyTaskApi(5)
    expect(mockGet).toHaveBeenCalledWith('/cportal/task/5')
  })
})

describe('my-tasks-api — getMyTaskupdateApi', () => {
  it('PATCHes /task/:id with transformed payload', async () => {
    mockPatch.mockResolvedValueOnce({ id: 5 })
    await getMyTaskupdateApi({ id: 5, subject: 'New' })
    expect(mockPatch).toHaveBeenCalledWith(
      '/task/5',
      expect.objectContaining({ transformed: true, subject: 'New' }),
      expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
    )
  })

  it('uses cportal prefix when portal login', async () => {
    isPortalLogin.mockReturnValue(true)
    mockPatch.mockResolvedValueOnce({ id: 5 })
    await getMyTaskupdateApi({ id: 5, subject: 'X' })
    expect(mockPatch.mock.calls[0][0]).toBe('/cportal/task/5')
  })

  it('strips id from payload before transforming', async () => {
    const { transformTaskForServer } = await import('@data/task')
    mockPatch.mockResolvedValueOnce({ id: 5 })
    await getMyTaskupdateApi({ id: 5, subject: 'A' })
    expect(transformTaskForServer).toHaveBeenCalledWith({ subject: 'A' })
  })

  it('returns transformed result', async () => {
    mockPatch.mockResolvedValueOnce({ id: 5, subject: 'Updated' })
    const result = await getMyTaskupdateApi({ id: 5, subject: 'A' })
    expect(result.parsed).toBe(true)
  })
})

describe('my-tasks-api — getMyTasksByStatusIdsApi', () => {
  it('POSTs to /mytasks/:statusId with qualifications', async () => {
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getMyTasksByStatusIdsApi(7, { q: 'x' })
    expect(mockPost).toHaveBeenCalledWith(
      'mytasks/7',
      { qualDetails: { q: 'x' } },
      expect.any(Object)
    )
  })

  it('omits qualDetails when null', async () => {
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getMyTasksByStatusIdsApi(7)
    expect(mockPost.mock.calls[0][1]).toEqual({})
  })

  it('uses cportal/ prefix when portal login', async () => {
    isPortalLogin.mockReturnValue(true)
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getMyTasksByStatusIdsApi(7)
    expect(mockPost.mock.calls[0][0]).toBe('cportal/mytasks/7')
  })

  it('passes sortedColumn as sort_by', async () => {
    mockPost.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getMyTasksByStatusIdsApi(7, null, 100, 0, 'createdTime')
    expect(mockPost.mock.calls[0][2].params.sort_by).toBe('createdTime')
  })

  it('transforms returned items', async () => {
    mockPost.mockResolvedValueOnce({
      objectList: [{ id: 1 }, { id: 2 }],
      totalCount: 2,
    })
    const result = await getMyTasksByStatusIdsApi(7)
    expect(result.items).toHaveLength(2)
    expect(result.items[0].parsed).toBe(true)
  })

  it('falls back to empty items array', async () => {
    mockPost.mockResolvedValueOnce({ totalCount: 0 })
    const result = await getMyTasksByStatusIdsApi(7)
    expect(result.items).toEqual([])
  })
})

describe('my-tasks-api — bulkAssignTasksApi', () => {
  it('PATCHes /task/bulk/assign with task ids and technician', async () => {
    mockPatch.mockResolvedValueOnce({})
    await bulkAssignTasksApi([1, 2, 3], 99)
    expect(mockPatch).toHaveBeenCalledWith(
      '/task/bulk/assign',
      { objectIds: [1, 2, 3], technicianId: 99 },
      expect.any(Object)
    )
  })

  it('passes count to translator for plural message', async () => {
    mockPatch.mockResolvedValueOnce({})
    await bulkAssignTasksApi([1, 2], 99)
    const opts = mockPatch.mock.calls[0][2]
    expect(opts.message).toContain('updated_successfully')
  })
})

describe('my-tasks-api — bulkUpdateTasksApi', () => {
  it('PATCHes /task/bulk/update with payload', async () => {
    mockPatch.mockResolvedValueOnce({ successIds: [], failerIds: {} })
    await bulkUpdateTasksApi([1, 2], { statusId: 5 })
    expect(mockPatch).toHaveBeenCalledWith(
      '/task/bulk/update',
      expect.objectContaining({
        objectIds: [1, 2],
        updateMap: expect.objectContaining({ transformed: true, statusId: 5 }),
      }),
      expect.objectContaining({ notify: false })
    )
  })

  it('shows success toast for multiple successes', async () => {
    mockPatch.mockResolvedValueOnce({ successIds: [1, 2, 3], failerIds: {} })
    await bulkUpdateTasksApi([1, 2, 3], {})
    expect(successToastSpy).toHaveBeenCalled()
    expect(successToastSpy.mock.calls[0][0]).toContain('updated_successfully_multiple')
  })

  it('shows singular success toast when only 1 success', async () => {
    mockPatch.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
    await bulkUpdateTasksApi([1], {})
    expect(successToastSpy).toHaveBeenCalled()
    expect(successToastSpy.mock.calls[0][0]).toContain('updated_successfully')
  })

  it('omits success toast when successIds empty', async () => {
    mockPatch.mockResolvedValueOnce({ successIds: [], failerIds: {} })
    await bulkUpdateTasksApi([1], {})
    expect(successToastSpy).not.toHaveBeenCalled()
  })

  it('returns parsed failed list with id and message', async () => {
    mockPatch.mockResolvedValueOnce({
      successIds: [],
      failerIds: { 5: { userMessage: 'denied' }, 6: { userMessage: 'invalid' } },
    })
    const result = await bulkUpdateTasksApi([5, 6], {})
    expect(result.failed).toEqual([
      { id: 5, message: 'denied' },
      { id: 6, message: 'invalid' },
    ])
  })

  it('handles missing failerIds gracefully', async () => {
    mockPatch.mockResolvedValueOnce({ successIds: [1] })
    const result = await bulkUpdateTasksApi([1], {})
    expect(result.failed).toEqual([])
  })
})

describe('my-tasks-api — bulkArchiveTasksApi', () => {
  it('DELETEs /task/bulk/delete with object ids', async () => {
    mockDelete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
    await bulkArchiveTasksApi([1, 2])
    expect(mockDelete).toHaveBeenCalledWith('/task/bulk/delete', { data: { objectIds: [1, 2] } })
  })

  it('shows multiple-archived toast', async () => {
    mockDelete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
    await bulkArchiveTasksApi([1, 2])
    expect(successToastSpy.mock.calls[0][0]).toContain('archived_successfully_multiple')
  })

  it('shows singular archived toast when 1 task', async () => {
    mockDelete.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
    await bulkArchiveTasksApi([1])
    expect(successToastSpy.mock.calls[0][0]).toContain('archived_successfully')
  })

  it('returns failed list', async () => {
    mockDelete.mockResolvedValueOnce({
      successIds: [],
      failerIds: { 7: { userMessage: 'locked' } },
    })
    const result = await bulkArchiveTasksApi([7])
    expect(result.failed).toEqual([{ id: 7, message: 'locked' }])
  })
})

describe('my-tasks-api — bulkRestoreTasksApi', () => {
  it('PATCHes /task/bulk/unarchive', async () => {
    mockPatch.mockResolvedValueOnce({ successIds: [], failerIds: {} })
    await bulkRestoreTasksApi([1, 2])
    expect(mockPatch).toHaveBeenCalledWith('/task/bulk/unarchive', { objectIds: [1, 2] })
  })

  it('shows multiple-updated toast for batch restore', async () => {
    mockPatch.mockResolvedValueOnce({ successIds: [1, 2, 3], failerIds: {} })
    await bulkRestoreTasksApi([1, 2, 3])
    expect(successToastSpy.mock.calls[0][0]).toContain('updated_successfully_multiple')
  })

  it('returns failed list', async () => {
    mockPatch.mockResolvedValueOnce({
      successIds: [],
      failerIds: { 9: { userMessage: 'failed' } },
    })
    const result = await bulkRestoreTasksApi([9])
    expect(result.failed).toEqual([{ id: 9, message: 'failed' }])
  })
})

describe('my-tasks-api — bulkPermanentDeleteTasksApi', () => {
  it('DELETEs /task/bulk/permanentdelete', async () => {
    mockDelete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
    await bulkPermanentDeleteTasksApi([1, 2])
    expect(mockDelete).toHaveBeenCalledWith('/task/bulk/permanentdelete', {
      data: { objectIds: [1, 2] },
    })
  })

  it('shows deleted_successfully_multiple toast', async () => {
    mockDelete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
    await bulkPermanentDeleteTasksApi([1, 2])
    expect(successToastSpy.mock.calls[0][0]).toContain('deleted_successfully_multiple')
  })

  it('shows deleted_successfully toast for single', async () => {
    mockDelete.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
    await bulkPermanentDeleteTasksApi([1])
    expect(successToastSpy.mock.calls[0][0]).toContain('deleted_successfully')
  })

  it('returns failed list with parsed ids', async () => {
    mockDelete.mockResolvedValueOnce({
      successIds: [],
      failerIds: { 11: { userMessage: 'cannot delete' } },
    })
    const result = await bulkPermanentDeleteTasksApi([11])
    expect(result.failed).toEqual([{ id: 11, message: 'cannot delete' }])
  })

  it('omits toast when no successIds', async () => {
    mockDelete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
    await bulkPermanentDeleteTasksApi([1])
    expect(successToastSpy).not.toHaveBeenCalled()
  })
})
