import { describe, it, expect, vi, beforeEach } from 'vitest'

// --- hoisted mocks (only HTTP layer) ---
const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@utils/auth', () => ({
  isPortalLogin: () => false,
  getPriorities: () => [
    { id: 1, color: '#e74c3c' },
    { id: 2, color: '#2ecc71' },
    { id: 3, color: '#f39c12' },
  ],
  getLeaveTypes: () => [
    { id: 10, color: '#3498db' },
    { id: 20, color: '#9b59b6' },
  ],
  theme: () => 'light_theme',
}))
vi.mock('@utils/color', () => ({
  getTagStyleFromColor: (color) => ({
    color: color,
    backgroundColor: `${color}20`,
    borderColor: 'transparent',
  }),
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
  buildRelationalQualificationStructure: (paramName, operator, value, valueType, paramType) => ({
    type: 'RelationalQualificationRest',
    leftOperand: { key: paramName, paramType },
    operator,
    value,
  }),
  buildFlatQualificationStructure: (quals) => ({
    type: 'FlatQualificationRest',
    quals: [...quals],
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, opts) => `${key}:${opts?.resource || ''}`,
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
  searchCalendarApi,
  createUserLeaveApi,
  updateUserLeaveApi,
  deleteLeaveApi,
  getLeaveInfoApi,
  prepareEventColors,
  initialEventAdapterForCalendar,
} from '../calendar-api'

describe('calendar integration tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ──────────────────────────────────────────────
  // Flow: search calendar events → transform → API → response adaptation
  // ──────────────────────────────────────────────
  describe('search calendar events flow', () => {
    it('full flow: search request events, transform data, call API, adapt response', async () => {
      const serverResponse = [
        {
          id: 101,
          name: 'REQ-101',
          subject: 'Server down',
          priorityId: 1,
          createdTime: 1700000000000,
          dueBy: 1700100000000,
          description: 'Extra field that should be stripped',
        },
        {
          id: 102,
          name: 'REQ-102',
          subject: 'Network issue',
          priorityId: 2,
          createdTime: 1700000000000,
          dueBy: 1700200000000,
        },
      ]
      mockApi.post.mockResolvedValue(serverResponse)

      const searchData = {
        startDate: 1700000000000,
        endDate: 1700300000000,
        qualEvaluationKey: 'dueBy',
      }
      const result = await searchCalendarApi('request', searchData, 50, 0)

      // Verify API was called correctly
      expect(mockApi.post).toHaveBeenCalledTimes(1)
      const [url, body, options] = mockApi.post.mock.calls[0]
      expect(url).toBe('request/calender/search')
      expect(body.startDate).toBe(1700000000000)
      expect(body.endDate).toBe(1700300000000)
      expect(body.evaluationKey).toBe('dueBy')
      expect(body.dbColumn).toEqual(['dueBy', 'subject', 'id', 'name', 'priorityId', 'createdTime'])
      expect(options.params).toEqual({ offset: 0, size: 50 })
      expect(options.notify).toBe(false)

      // Verify response transformation
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toEqual({
        id: 101,
        name: 'REQ-101',
        subject: 'Server down',
        priorityId: 1,
        createdTime: 1700000000000,
        dueBy: 1700100000000,
      })
      expect(result.items[0]).not.toHaveProperty('description')

      // Now adapt for calendar display
      const selectedModule = { key: 'request', evaluationKey: 'dueBy' }
      const events = initialEventAdapterForCalendar(result.items, selectedModule)

      expect(events).toHaveLength(2)
      expect(events[0]).toMatchObject({
        id: 101,
        title: 'REQ-101: Server down',
        start: 1700100000000,
        end: 1700100000000,
        allDay: false,
      })
      // Event should have color properties from priority
      expect(events[0]).toHaveProperty('textColor')
      expect(events[0]).toHaveProperty('backgroundColor')
      expect(events[0]).toHaveProperty('borderColor')
    })

    it('full flow: search task events with startTime/endTime range', async () => {
      mockApi.post.mockResolvedValue([
        {
          id: 201,
          name: 'TASK-201',
          subject: 'Deploy update',
          priorityId: 3,
          createdTime: 1700000000000,
          startTime: 1700050000000,
          endTime: 1700080000000,
        },
      ])

      const result = await searchCalendarApi('task', {
        startDate: 1700000000000,
        endDate: 1700100000000,
      })

      expect(result.items[0]).toHaveProperty('startTime', 1700050000000)
      expect(result.items[0]).toHaveProperty('endTime', 1700080000000)

      const selectedModule = {
        key: 'task',
        evaluationKey: 'endTime',
        startEvaluationKey: 'startTime',
      }
      const events = initialEventAdapterForCalendar(result.items, selectedModule)

      expect(events[0].start).toBe(1700050000000)
      // end = Moment(endTime).endOf('day').valueOf()
      expect(events[0].end).toBe(1700080000000 + 86400000)
    })

    it('full flow: search user_leave events with leave type colors', async () => {
      mockApi.post.mockResolvedValue([
        {
          id: 301,
          technicianId: 50,
          leaveTypeId: 10,
          remarks: 'Annual leave',
          startDate: 1700000000000,
          endDate: 1700200000000,
        },
      ])

      const result = await searchCalendarApi('user_leave', {
        startDate: 1700000000000,
        endDate: 1700300000000,
      })

      expect(result.items[0]).toEqual({
        id: 301,
        technicianId: 50,
        leaveTypeId: 10,
        remarks: 'Annual leave',
        startDate: 1700000000000,
        endDate: 1700200000000,
      })

      const selectedModule = {
        key: 'user_leave',
        evaluationKey: 'endDate',
        startEvaluationKey: 'startDate',
      }
      const events = initialEventAdapterForCalendar(result.items, selectedModule)

      // Leave events use leaveTypeId for colors (leaveType id=10 has color #3498db)
      expect(events[0]).toHaveProperty('textColor', '#3498db')
      expect(events[0]).toHaveProperty('backgroundColor', '#3498db20')
    })
  })

  // ──────────────────────────────────────────────
  // Flow: create leave → transform → API → success
  // ──────────────────────────────────────────────
  describe('create leave flow', () => {
    it('transforms leave data, posts to API, and returns transformed response', async () => {
      const inputLeave = {
        id: undefined,
        name: 'New Leave',
        technicianId: 10,
        leaveTypeId: 20,
        startDate: 1700000000000,
        endDate: 1700100000000,
        remarks: 'Taking vacation',
        enableDelegation: true,
        workDelegatedTo: 5,
        workDelegationGroupId: 2,
        delegationStartDate: 1700000000000,
        delegationEndDate: 1700100000000,
        delegatedWorkModels: ['request', 'problem'],
        // Extra fields that should be stripped
        createdBy: 'admin',
        updatedAt: 9999,
      }

      const serverResponse = {
        id: 501,
        name: 'New Leave',
        technicianId: 10,
        leaveTypeId: 20,
        startDate: 1700000000000,
        endDate: 1700100000000,
        remarks: 'Taking vacation',
        enableDelegation: true,
        workDelegatedTo: 5,
        workDelegationGroupId: 2,
        delegationStartDate: 1700000000000,
        delegationEndDate: 1700100000000,
        delegatedWorkModels: ['request', 'problem'],
        createdBy: 'admin',
        serverField: 'extra',
      }

      mockApi.post.mockResolvedValue(serverResponse)

      const result = await createUserLeaveApi(inputLeave)

      // Verify the POST body was transformed (no extra fields)
      const postedData = mockApi.post.mock.calls[0][1]
      expect(postedData).not.toHaveProperty('createdBy')
      expect(postedData).not.toHaveProperty('updatedAt')
      expect(postedData).toHaveProperty('technicianId', 10)
      expect(postedData).toHaveProperty('enableDelegation', true)
      expect(postedData).toHaveProperty('delegatedWorkModels', ['request', 'problem'])

      // Verify response was also transformed
      expect(result).toHaveProperty('id', 501)
      expect(result).not.toHaveProperty('createdBy')
      expect(result).not.toHaveProperty('serverField')

      // Verify success message was passed
      const options = mockApi.post.mock.calls[0][2]
      expect(options.message).toContain('added_successfully')
    })
  })

  // ──────────────────────────────────────────────
  // Flow: update leave → transform → API with ID → success
  // ──────────────────────────────────────────────
  describe('update leave flow', () => {
    it('transforms leave, patches to correct URL, returns transformed response', async () => {
      const updateData = {
        id: 501,
        name: 'Updated Leave',
        technicianId: 10,
        leaveTypeId: 20,
        startDate: 1700050000000,
        endDate: 1700150000000,
        remarks: 'Extended vacation',
        enableDelegation: false,
        workDelegatedTo: null,
        workDelegationGroupId: null,
        delegationStartDate: null,
        delegationEndDate: null,
        delegatedWorkModels: null,
        extraServerField: 'should not be sent',
      }

      mockApi.patch.mockResolvedValue({
        ...updateData,
        updatedTime: 9999,
      })

      const result = await updateUserLeaveApi(updateData)

      // Verify URL contains the ID
      expect(mockApi.patch.mock.calls[0][0]).toBe('/userleave/501')

      // Verify body was transformed
      const patchedData = mockApi.patch.mock.calls[0][1]
      expect(patchedData).not.toHaveProperty('extraServerField')
      expect(patchedData.remarks).toBe('Extended vacation')

      // Verify response was transformed
      expect(result).toHaveProperty('id', 501)
      expect(result).not.toHaveProperty('updatedTime')
      expect(result).not.toHaveProperty('extraServerField')

      // Verify message
      const options = mockApi.patch.mock.calls[0][2]
      expect(options.message).toContain('updated_successfully')
    })
  })

  // ──────────────────────────────────────────────
  // Flow: delete leave → API → success
  // ──────────────────────────────────────────────
  describe('delete leave flow', () => {
    it('sends DELETE request with correct ID and success message', async () => {
      mockApi.delete.mockResolvedValue({ success: true })

      const result = await deleteLeaveApi(501)

      expect(mockApi.delete).toHaveBeenCalledTimes(1)
      expect(mockApi.delete.mock.calls[0][0]).toBe('/userleave/501')

      const options = mockApi.delete.mock.calls[0][1]
      expect(options.message).toContain('cancel_successfully')

      expect(result).toEqual({ success: true })
    })

    it('handles API error on delete', async () => {
      mockApi.delete.mockRejectedValue(new Error('Not found'))
      await expect(deleteLeaveApi(999)).rejects.toThrow('Not found')
    })
  })

  // ──────────────────────────────────────────────
  // Flow: fetch leave info → API → transform → return
  // ──────────────────────────────────────────────
  describe('fetch leave info flow', () => {
    it('fetches leave by ID, transforms and returns clean object', async () => {
      mockApi.get.mockResolvedValue({
        id: 501,
        name: 'Vacation Leave',
        technicianId: 10,
        leaveTypeId: 20,
        startDate: 1700000000000,
        endDate: 1700100000000,
        remarks: 'Annual vacation',
        enableDelegation: true,
        workDelegatedTo: 5,
        workDelegationGroupId: 2,
        delegationStartDate: 1700000000000,
        delegationEndDate: 1700100000000,
        delegatedWorkModels: ['request'],
        // Server-side fields that should be stripped
        createdBy: 'admin',
        updatedTime: 88888,
        archived: false,
      })

      const result = await getLeaveInfoApi(501)

      expect(mockApi.get).toHaveBeenCalledWith('/userleave/501')

      // Verify only transformUserLeave fields are present
      expect(result).toEqual({
        id: 501,
        name: 'Vacation Leave',
        technicianId: 10,
        leaveTypeId: 20,
        startDate: 1700000000000,
        endDate: 1700100000000,
        remarks: 'Annual vacation',
        enableDelegation: true,
        workDelegatedTo: 5,
        workDelegationGroupId: 2,
        delegationStartDate: 1700000000000,
        delegationEndDate: 1700100000000,
        delegatedWorkModels: ['request'],
      })
      expect(result).not.toHaveProperty('createdBy')
      expect(result).not.toHaveProperty('updatedTime')
      expect(result).not.toHaveProperty('archived')
    })
  })

  // ──────────────────────────────────────────────
  // Flow: qualification building with technician + company + group filters
  // ──────────────────────────────────────────────
  describe('qualification building integration', () => {
    it('builds full qualification with technician, company, and group for request module', async () => {
      mockApi.post.mockResolvedValue([])

      await searchCalendarApi('request', {
        startDate: 1700000000000,
        endDate: 1700300000000,
        dataFilter: {
          technicianId: [10, 20],
          companyId: 5,
          groupId: 3,
          moduleName: 'request',
        },
      })

      const body = mockApi.post.mock.calls[0][1]
      expect(body).toHaveProperty('qualDetails')

      const qualDetails = body.qualDetails
      expect(qualDetails.type).toBe('FlatQualificationRest')
      expect(qualDetails.quals).toHaveLength(3)

      // technicianId qual
      const techQual = qualDetails.quals.find((q) => q.leftOperand.key === 'technicianId')
      expect(techQual).toBeDefined()
      expect(techQual.operator).toBe('in')
      expect(techQual.value).toEqual([10, 20])
      expect(techQual.leftOperand.paramType).toBe('db')

      // companyId qual
      const companyQual = qualDetails.quals.find((q) => q.leftOperand.key === 'companyId')
      expect(companyQual).toBeDefined()
      expect(companyQual.operator).toBe('in')
      expect(companyQual.value).toBe(5)
      expect(companyQual.leftOperand.paramType).toBe('db')

      // groupId qual
      const groupQual = qualDetails.quals.find((q) => q.leftOperand.key === 'groupId')
      expect(groupQual).toBeDefined()
      expect(groupQual.operator).toBe('equal')
      expect(groupQual.value).toBe(3)
      expect(groupQual.leftOperand.paramType).toBe('db')
    })

    it('builds qualification for user_leave with variable param types for company and group', async () => {
      mockApi.post.mockResolvedValue([])

      await searchCalendarApi('user_leave', {
        startDate: 1700000000000,
        endDate: 1700300000000,
        dataFilter: {
          technicianId: 50,
          companyId: 8,
          groupId: 4,
          moduleName: 'user_leave',
        },
      })

      const body = mockApi.post.mock.calls[0][1]
      const qualDetails = body.qualDetails
      expect(qualDetails.quals).toHaveLength(3)

      // technicianId still uses db
      const techQual = qualDetails.quals.find((q) => q.leftOperand.key === 'technicianId')
      expect(techQual).toBeDefined()
      expect(techQual.value).toEqual([50])
      expect(techQual.leftOperand.paramType).toBe('db')

      // companyId uses my_company + variable for user_leave
      const companyQual = qualDetails.quals.find((q) => q.leftOperand.key === 'my_company')
      expect(companyQual).toBeDefined()
      expect(companyQual.operator).toBe('in')
      expect(companyQual.leftOperand.paramType).toBe('variable')

      // groupId uses leave_group + variable for user_leave
      const groupQual = qualDetails.quals.find((q) => q.leftOperand.key === 'leave_group')
      expect(groupQual).toBeDefined()
      expect(groupQual.operator).toBe('equal')
      expect(groupQual.leftOperand.paramType).toBe('variable')
    })

    it('search with no dataFilter produces no qualDetails in request body', async () => {
      mockApi.post.mockResolvedValue([])

      await searchCalendarApi('change', {
        startDate: 1700000000000,
        endDate: 1700300000000,
      })

      const body = mockApi.post.mock.calls[0][1]
      expect(body).not.toHaveProperty('qualDetails')
    })

    it('search with only technicianId filter produces single qualification', async () => {
      mockApi.post.mockResolvedValue([])

      await searchCalendarApi('problem', {
        startDate: 0,
        endDate: 0,
        dataFilter: { technicianId: 42 },
      })

      const body = mockApi.post.mock.calls[0][1]
      expect(body.qualDetails.quals).toHaveLength(1)
      expect(body.qualDetails.quals[0].leftOperand.key).toBe('technicianId')
      expect(body.qualDetails.quals[0].value).toEqual([42])
    })

    it('end-to-end: search with filters, get results, adapt to calendar events', async () => {
      mockApi.post.mockResolvedValue([
        {
          id: 401,
          name: 'CHG-401',
          subject: 'Upgrade servers',
          priorityId: 2,
          createdTime: 1700000000000,
          endDate: 1700200000000,
        },
      ])

      const result = await searchCalendarApi('change', {
        startDate: 1700000000000,
        endDate: 1700300000000,
        dataFilter: { technicianId: [10], companyId: 5, moduleName: 'change' },
      })

      expect(result.items).toHaveLength(1)
      expect(result.items[0]).not.toHaveProperty('description')

      const events = initialEventAdapterForCalendar(result.items, {
        key: 'change',
        evaluationKey: 'endDate',
      })

      expect(events).toHaveLength(1)
      expect(events[0].title).toBe('CHG-401: Upgrade servers')
      expect(events[0].start).toBe(1700200000000)
      expect(events[0]).toHaveProperty('textColor')
      expect(events[0]).toHaveProperty('backgroundColor')
    })
  })

  // ──────────────────────────────────────────────
  // Edge cases and error handling
  // ──────────────────────────────────────────────
  describe('error handling', () => {
    it('searchCalendarApi handles API rejection', async () => {
      mockApi.post.mockRejectedValue(new Error('Network error'))
      await expect(searchCalendarApi('request', { startDate: 0, endDate: 0 })).rejects.toThrow(
        'Network error'
      )
    })

    it('createUserLeaveApi handles API rejection', async () => {
      mockApi.post.mockRejectedValue(new Error('Validation failed'))
      await expect(createUserLeaveApi({ id: 1, technicianId: 10 })).rejects.toThrow(
        'Validation failed'
      )
    })

    it('updateUserLeaveApi handles API rejection', async () => {
      mockApi.patch.mockRejectedValue(new Error('Not found'))
      await expect(updateUserLeaveApi({ id: 999 })).rejects.toThrow('Not found')
    })

    it('getLeaveInfoApi handles API rejection', async () => {
      mockApi.get.mockRejectedValue(new Error('Unauthorized'))
      await expect(getLeaveInfoApi(1)).rejects.toThrow('Unauthorized')
    })
  })
})
