import { describe, it, expect, vi, beforeEach } from 'vitest'

// --- hoisted mocks ---
const {
  mockApi,
  mockGetPriorities,
  mockGetLeaveTypes,
  mockTheme,
  mockGetTagStyleFromColor,
  mockBuildRelational,
  mockBuildFlat,
} = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  mockGetPriorities: vi.fn(() => [
    { id: 1, color: '#ff0000' },
    { id: 2, color: '#00ff00' },
  ]),
  mockGetLeaveTypes: vi.fn(() => [
    { id: 10, color: '#0000ff' },
    { id: 20, color: '#ffff00' },
  ]),
  mockTheme: vi.fn(() => 'light_theme'),
  mockGetTagStyleFromColor: vi.fn((color, theme) => ({
    color: color,
    backgroundColor: `${color}-bg`,
    borderColor: 'transparent',
  })),
  mockBuildRelational: vi.fn((...args) => ({ type: 'relational', args })),
  mockBuildFlat: vi.fn((arr) => ({ type: 'FlatQualificationRest', quals: arr })),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@utils/auth', () => ({
  getPriorities: mockGetPriorities,
  getLeaveTypes: mockGetLeaveTypes,
  theme: mockTheme,
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@utils/color', () => ({
  getTagStyleFromColor: mockGetTagStyleFromColor,
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    TASK: 'task',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
  },
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: mockBuildRelational,
  buildFlatQualificationStructure: mockBuildFlat,
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, opts) => key,
  getRootPluaralTranslator: () => (key) => key,
}))
vi.mock('moment', () => {
  const momentFn = (val) => ({
    endOf: () => ({ valueOf: () => val + 86400000 }),
    valueOf: () => val,
  })
  momentFn.default = momentFn
  return { default: momentFn }
})

import {
  prepareEventColors,
  initialEventAdapterForCalendar,
  searchCalendarApi,
  createUserLeaveApi,
  updateUserLeaveApi,
  deleteLeaveApi,
  getLeaveInfoApi,
} from '../calendar-api'

describe('calendar-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ──────────────────────────────────────────────
  // prepareEventColors
  // ──────────────────────────────────────────────
  describe('prepareEventColors', () => {
    it('returns color object when matching id is found in options', () => {
      const options = [
        { id: 1, color: '#ff0000' },
        { id: 2, color: '#00ff00' },
      ]
      const result = prepareEventColors(1, options)
      expect(mockGetTagStyleFromColor).toHaveBeenCalledWith('#ff0000', 'light_theme')
      expect(result).toEqual({
        textColor: '#ff0000',
        borderColor: '#ff0000-bg',
        backgroundColor: '#ff0000-bg',
      })
    })

    it('returns empty object when id is not found', () => {
      const options = [{ id: 1, color: '#ff0000' }]
      const result = prepareEventColors(999, options)
      expect(mockGetTagStyleFromColor).not.toHaveBeenCalled()
      expect(result).toEqual({})
    })

    it('returns empty object when options is empty', () => {
      const result = prepareEventColors(1, [])
      expect(result).toEqual({})
    })

    it('uses current theme from theme()', () => {
      mockTheme.mockReturnValue('dark_theme')
      const options = [{ id: 5, color: '#aabbcc' }]
      prepareEventColors(5, options)
      expect(mockGetTagStyleFromColor).toHaveBeenCalledWith('#aabbcc', 'dark_theme')
    })
  })

  // ──────────────────────────────────────────────
  // initialEventAdapterForCalendar
  // ──────────────────────────────────────────────
  describe('initialEventAdapterForCalendar', () => {
    it('maps items for non-leave modules using priorityId and evaluationKey', () => {
      const items = [
        { id: 1, name: 'REQ-001', subject: 'Test Subject', priorityId: 1, dueBy: 1700000000000 },
      ]
      const selectedModule = { key: 'request', evaluationKey: 'dueBy' }
      const result = initialEventAdapterForCalendar(items, selectedModule)

      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject({
        id: 1,
        title: 'REQ-001: Test Subject',
        start: 1700000000000,
        end: 1700000000000,
        allDay: false,
      })
      expect(result[0].extendedProps).toMatchObject({ id: 1, name: 'REQ-001' })
    })

    it('maps items for user_leave module using leaveTypeId', () => {
      const items = [
        {
          id: 10,
          name: 'Leave',
          displayName: 'John Doe',
          leaveTypeId: 10,
          startDate: 1700000000000,
          endDate: 1700100000000,
        },
      ]
      const selectedModule = {
        key: 'user_leave',
        evaluationKey: 'endDate',
        startEvaluationKey: 'startDate',
      }
      const result = initialEventAdapterForCalendar(items, selectedModule)

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Leave: John Doe')
      expect(result[0].start).toBe(1700000000000)
      // end uses Moment(endDate).endOf('day').valueOf()
      expect(result[0].end).toBe(1700100000000 + 86400000)
    })

    it('uses startEvaluationKey for start when available', () => {
      const items = [
        { id: 1, name: 'T', subject: 'S', priorityId: 1, startTime: 100, endTime: 200 },
      ]
      const selectedModule = {
        key: 'task',
        evaluationKey: 'endTime',
        startEvaluationKey: 'startTime',
      }
      const result = initialEventAdapterForCalendar(items, selectedModule)
      expect(result[0].start).toBe(100)
    })

    it('returns empty array for empty items', () => {
      const result = initialEventAdapterForCalendar([], { key: 'request', evaluationKey: 'dueBy' })
      expect(result).toEqual([])
    })

    it('handles items with displayName instead of subject', () => {
      const items = [
        { id: 1, name: 'PRJ-001', displayName: 'My Project', priorityId: 2, endDate: 5000 },
      ]
      const selectedModule = { key: 'project', evaluationKey: 'endDate' }
      const result = initialEventAdapterForCalendar(items, selectedModule)
      expect(result[0].title).toBe('PRJ-001: My Project')
    })

    it('handles items where subject and displayName are both undefined', () => {
      const items = [{ id: 1, name: 'X', priorityId: 1, dueBy: 1000 }]
      const selectedModule = { key: 'request', evaluationKey: 'dueBy' }
      const result = initialEventAdapterForCalendar(items, selectedModule)
      expect(result[0].title).toBe('X: undefined')
    })

    it('includes all item properties in extendedProps', () => {
      const items = [
        { id: 1, name: 'REQ-001', subject: 'Test', priorityId: 1, dueBy: 1000, customProp: 'foo' },
      ]
      const selectedModule = { key: 'request', evaluationKey: 'dueBy' }
      const result = initialEventAdapterForCalendar(items, selectedModule)
      expect(result[0].extendedProps).toMatchObject({ id: 1, customProp: 'foo' })
    })

    it('sets allDay to false for all event types', () => {
      const items = [
        { id: 1, name: 'T', subject: 'S', priorityId: 1, dueBy: 1000 },
        { id: 2, name: 'Leave', displayName: 'J', leaveTypeId: 10, startDate: 100, endDate: 200 },
      ]
      const requestResult = initialEventAdapterForCalendar(items.slice(0, 1), {
        key: 'request',
        evaluationKey: 'dueBy',
      })
      const leaveResult = initialEventAdapterForCalendar(items.slice(1), {
        key: 'user_leave',
        evaluationKey: 'endDate',
        startEvaluationKey: 'startDate',
      })
      expect(requestResult[0].allDay).toBe(false)
      expect(leaveResult[0].allDay).toBe(false)
    })

    it('returns empty object color when no matching priority found', () => {
      mockGetPriorities.mockReturnValueOnce([])
      const items = [{ id: 1, name: 'REQ', subject: 'Sub', priorityId: 999, dueBy: 1000 }]
      const selectedModule = { key: 'request', evaluationKey: 'dueBy' }
      const result = initialEventAdapterForCalendar(items, selectedModule)
      // When no matching priority, prepareEventColors returns {}
      expect(result[0]).not.toHaveProperty('textColor')
    })
  })

  // ──────────────────────────────────────────────
  // searchCalendarApi
  // ──────────────────────────────────────────────
  describe('searchCalendarApi', () => {
    it('calls api.post with correct URL for request module', async () => {
      mockApi.post.mockResolvedValue([
        {
          id: 1,
          name: 'REQ-001',
          subject: 'Fix bug',
          priorityId: 1,
          createdTime: 1000,
          dueBy: 2000,
        },
      ])
      const data = { startDate: 100, endDate: 200 }
      const result = await searchCalendarApi('request', data, 10, 0)

      expect(mockApi.post).toHaveBeenCalledWith(
        'request/calender/search',
        expect.objectContaining({ startDate: 100, endDate: 200 }),
        expect.objectContaining({
          params: { offset: 0, size: 10 },
          notify: false,
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]).toHaveProperty('id', 1)
    })

    it('uses default limit of 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('task', { startDate: 0, endDate: 0 }, undefined, 5)

      expect(mockApi.post).toHaveBeenCalledWith(
        'task/calender/search',
        expect.anything(),
        expect.objectContaining({
          params: { offset: 5, size: 1000 },
        })
      )
    })

    it('uses offset 0 when offset is not provided', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('problem', { startDate: 0, endDate: 0 }, 50)

      expect(mockApi.post).toHaveBeenCalledWith(
        'problem/calender/search',
        expect.anything(),
        expect.objectContaining({
          params: { offset: 0, size: 50 },
        })
      )
    })

    it('transforms response items to only include dbColumn keys for request', async () => {
      mockApi.post.mockResolvedValue([
        {
          id: 1,
          name: 'R1',
          subject: 'S',
          priorityId: 2,
          createdTime: 10,
          dueBy: 20,
          extraField: 'ignored',
        },
      ])
      const result = await searchCalendarApi('request', { startDate: 0, endDate: 0 })

      expect(result.items[0]).toEqual({
        id: 1,
        name: 'R1',
        subject: 'S',
        priorityId: 2,
        createdTime: 10,
        dueBy: 20,
      })
      expect(result.items[0]).not.toHaveProperty('extraField')
    })

    it('transforms response items for task module with startTime and endTime', async () => {
      mockApi.post.mockResolvedValue([
        {
          id: 2,
          name: 'T1',
          subject: 'TaskSub',
          priorityId: 1,
          createdTime: 5,
          endTime: 100,
          startTime: 50,
          extra: 'x',
        },
      ])
      const result = await searchCalendarApi('task', { startDate: 0, endDate: 0 })

      expect(result.items[0]).toEqual({
        id: 2,
        name: 'T1',
        subject: 'TaskSub',
        priorityId: 1,
        createdTime: 5,
        endTime: 100,
        startTime: 50,
      })
    })

    it('transforms response items for user_leave module', async () => {
      mockApi.post.mockResolvedValue([
        {
          id: 3,
          technicianId: 10,
          leaveTypeId: 20,
          remarks: 'Vacation',
          startDate: 100,
          endDate: 200,
          extra: 'y',
        },
      ])
      const result = await searchCalendarApi('user_leave', { startDate: 0, endDate: 0 })

      expect(result.items[0]).toEqual({
        id: 3,
        technicianId: 10,
        leaveTypeId: 20,
        remarks: 'Vacation',
        startDate: 100,
        endDate: 200,
      })
    })

    it('handles null API response gracefully', async () => {
      mockApi.post.mockResolvedValue(null)
      const result = await searchCalendarApi('request', { startDate: 0, endDate: 0 })
      expect(result.items).toEqual([])
    })

    it('sends dbColumn from data if provided', async () => {
      mockApi.post.mockResolvedValue([])
      const data = { startDate: 0, endDate: 0, dbColumn: ['id', 'name'] }
      await searchCalendarApi('request', data)

      expect(mockApi.post).toHaveBeenCalledWith(
        'request/calender/search',
        expect.objectContaining({ dbColumn: ['id', 'name'] }),
        expect.anything()
      )
    })

    it('includes qualDetails when dataFilter is provided', async () => {
      mockApi.post.mockResolvedValue([])
      const data = {
        startDate: 0,
        endDate: 0,
        dataFilter: { technicianId: 5 },
      }
      await searchCalendarApi('request', data)

      const postBody = mockApi.post.mock.calls[0][1]
      expect(postBody).toHaveProperty('qualDetails')
    })

    it('works with different module names (change, release, project)', async () => {
      for (const mod of ['change', 'release', 'project']) {
        mockApi.post.mockResolvedValue([])
        await searchCalendarApi(mod, { startDate: 0, endDate: 0 })
        expect(mockApi.post).toHaveBeenCalledWith(
          `${mod}/calender/search`,
          expect.anything(),
          expect.anything()
        )
      }
    })
  })

  // ──────────────────────────────────────────────
  // createUserLeaveApi
  // ──────────────────────────────────────────────
  describe('createUserLeaveApi', () => {
    it('posts transformed leave data to /userleave', async () => {
      const leaveData = {
        id: 1,
        name: 'Leave',
        technicianId: 10,
        leaveTypeId: 20,
        startDate: 100,
        endDate: 200,
        remarks: 'Vacation',
        enableDelegation: false,
        workDelegatedTo: null,
        workDelegationGroupId: null,
        delegationStartDate: null,
        delegationEndDate: null,
        delegatedWorkModels: null,
        extraField: 'should be stripped',
      }
      mockApi.post.mockResolvedValue({
        id: 1,
        name: 'Leave',
        technicianId: 10,
        leaveTypeId: 20,
        startDate: 100,
        endDate: 200,
        remarks: 'Vacation',
        enableDelegation: false,
        workDelegatedTo: null,
        workDelegationGroupId: null,
        delegationStartDate: null,
        delegationEndDate: null,
        delegatedWorkModels: null,
      })

      const result = await createUserLeaveApi(leaveData)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/userleave',
        expect.not.objectContaining({ extraField: 'should be stripped' }),
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(result).toHaveProperty('id', 1)
      expect(result).not.toHaveProperty('extraField')
    })

    it('passes only transformUserLeave fields', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await createUserLeaveApi({ id: 1, name: 'L', technicianId: 5, unknown: 'x' })

      const postedData = mockApi.post.mock.calls[0][1]
      expect(postedData).not.toHaveProperty('unknown')
      expect(postedData).toHaveProperty('id', 1)
      expect(postedData).toHaveProperty('technicianId', 5)
    })
  })

  // ──────────────────────────────────────────────
  // updateUserLeaveApi
  // ──────────────────────────────────────────────
  describe('updateUserLeaveApi', () => {
    it('patches to /userleave/{id} with transformed data', async () => {
      const leaveData = {
        id: 42,
        name: 'Updated Leave',
        technicianId: 10,
        leaveTypeId: 20,
        startDate: 100,
        endDate: 200,
        remarks: 'Updated',
        enableDelegation: true,
        workDelegatedTo: 5,
        workDelegationGroupId: 3,
        delegationStartDate: 150,
        delegationEndDate: 190,
        delegatedWorkModels: ['request'],
      }
      mockApi.patch.mockResolvedValue(leaveData)

      const result = await updateUserLeaveApi(leaveData)

      expect(mockApi.patch).toHaveBeenCalledWith(
        '/userleave/42',
        expect.objectContaining({ id: 42, name: 'Updated Leave' }),
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(result).toHaveProperty('id', 42)
    })

    it('uses the id from data for URL', async () => {
      mockApi.patch.mockResolvedValue({ id: 99 })
      await updateUserLeaveApi({ id: 99 })
      expect(mockApi.patch.mock.calls[0][0]).toBe('/userleave/99')
    })
  })

  // ──────────────────────────────────────────────
  // deleteLeaveApi
  // ──────────────────────────────────────────────
  describe('deleteLeaveApi', () => {
    it('sends DELETE to /userleave/{id}', () => {
      mockApi.delete.mockResolvedValue({})
      deleteLeaveApi(7)
      expect(mockApi.delete).toHaveBeenCalledWith(
        '/userleave/7',
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('uses the correct id in URL', () => {
      mockApi.delete.mockResolvedValue({})
      deleteLeaveApi(123)
      expect(mockApi.delete.mock.calls[0][0]).toBe('/userleave/123')
    })
  })

  // ──────────────────────────────────────────────
  // getLeaveInfoApi
  // ──────────────────────────────────────────────
  describe('getLeaveInfoApi', () => {
    it('gets from /userleave/{id} and transforms response', async () => {
      mockApi.get.mockResolvedValue({
        id: 5,
        name: 'Leave Info',
        technicianId: 10,
        leaveTypeId: 20,
        startDate: 100,
        endDate: 200,
        remarks: 'Info',
        enableDelegation: false,
        workDelegatedTo: null,
        workDelegationGroupId: null,
        delegationStartDate: null,
        delegationEndDate: null,
        delegatedWorkModels: null,
        serverOnlyField: 'stripped',
      })

      const result = await getLeaveInfoApi(5)

      expect(mockApi.get).toHaveBeenCalledWith('/userleave/5')
      expect(result).toHaveProperty('id', 5)
      expect(result).toHaveProperty('name', 'Leave Info')
      expect(result).not.toHaveProperty('serverOnlyField')
    })
  })

  // ──────────────────────────────────────────────
  // transformCalendarForServer (tested indirectly via searchCalendarApi)
  // ──────────────────────────────────────────────
  describe('transformCalendarForServer (via searchCalendarApi)', () => {
    it('sends startDate, endDate, and default dbColumn', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('request', { startDate: 100, endDate: 200 })

      const body = mockApi.post.mock.calls[0][1]
      expect(body.startDate).toBe(100)
      expect(body.endDate).toBe(200)
      expect(body.dbColumn).toEqual(['dueBy', 'subject', 'id', 'name', 'priorityId', 'createdTime'])
    })

    it('includes qualId and evaluationKey from data', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('request', {
        startDate: 0,
        endDate: 0,
        qualId: 'q1',
        qualEvaluationKey: 'dueBy',
      })

      const body = mockApi.post.mock.calls[0][1]
      expect(body.qualId).toBe('q1')
      expect(body.evaluationKey).toBe('dueBy')
    })

    it('does not include qualDetails when dataFilter is absent', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('request', { startDate: 0, endDate: 0 })

      const body = mockApi.post.mock.calls[0][1]
      expect(body).not.toHaveProperty('qualDetails')
    })
  })

  // ──────────────────────────────────────────────
  // buildQualification (tested indirectly via searchCalendarApi with dataFilter)
  // ──────────────────────────────────────────────
  describe('buildQualification (via searchCalendarApi)', () => {
    it('builds technicianId qualification with single value wrapped in array', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('request', {
        startDate: 0,
        endDate: 0,
        dataFilter: { technicianId: 42 },
      })

      expect(mockBuildRelational).toHaveBeenCalledWith('technicianId', 'in', [42], 'long', 'db')
      expect(mockBuildFlat).toHaveBeenCalled()
    })

    it('builds technicianId qualification with array value as-is', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('request', {
        startDate: 0,
        endDate: 0,
        dataFilter: { technicianId: [10, 20] },
      })

      expect(mockBuildRelational).toHaveBeenCalledWith('technicianId', 'in', [10, 20], 'long', 'db')
    })

    it('builds companyId qualification for non-leave module', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('request', {
        startDate: 0,
        endDate: 0,
        dataFilter: { companyId: 5, moduleName: 'request' },
      })

      expect(mockBuildRelational).toHaveBeenCalledWith('companyId', 'in', 5, 'long', 'db')
    })

    it('builds companyId qualification for user_leave module using my_company and variable', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('user_leave', {
        startDate: 0,
        endDate: 0,
        dataFilter: { companyId: 5, moduleName: 'user_leave' },
      })

      expect(mockBuildRelational).toHaveBeenCalledWith('my_company', 'in', 5, 'long', 'variable')
    })

    it('builds groupId qualification for non-leave module', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('request', {
        startDate: 0,
        endDate: 0,
        dataFilter: { groupId: 3, moduleName: 'request' },
      })

      expect(mockBuildRelational).toHaveBeenCalledWith('groupId', 'equal', 3, 'long', 'db')
    })

    it('builds groupId qualification for user_leave using leave_group and variable', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('user_leave', {
        startDate: 0,
        endDate: 0,
        dataFilter: { groupId: 7, moduleName: 'user_leave' },
      })

      expect(mockBuildRelational).toHaveBeenCalledWith(
        'leave_group',
        'equal',
        7,
        'long',
        'variable'
      )
    })

    it('combines multiple qualification factors', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('request', {
        startDate: 0,
        endDate: 0,
        dataFilter: { technicianId: 1, companyId: 2, groupId: 3, moduleName: 'request' },
      })

      expect(mockBuildRelational).toHaveBeenCalledTimes(3)
      expect(mockBuildFlat).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({ type: 'relational' })])
      )
    })

    it('does not build any quals when dataFilter has no recognized keys', async () => {
      mockApi.post.mockResolvedValue([])
      await searchCalendarApi('request', {
        startDate: 0,
        endDate: 0,
        dataFilter: { unknownKey: 'value' },
      })

      expect(mockBuildRelational).not.toHaveBeenCalled()
      expect(mockBuildFlat).toHaveBeenCalledWith([])
    })
  })
})

describe('createUserLeaveApi on the support portal', () => {
  it('calls /cportal/userleave', async () => {
    const { isPortalLogin } = await import('@utils/auth')
    isPortalLogin.mockReturnValueOnce(true)
    mockApi.post.mockResolvedValueOnce({})
    await createUserLeaveApi({})
    expect(mockApi.post).toHaveBeenCalledWith(
      '/cportal/userleave',
      expect.anything(),
      expect.anything()
    )
  })
})
