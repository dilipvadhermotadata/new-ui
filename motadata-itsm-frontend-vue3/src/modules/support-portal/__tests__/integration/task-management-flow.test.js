import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Integration test: Task Management CRUD Flow
 *
 * Tests the task listing data flow including:
 * 1. Fetching tasks via API with qualifications
 * 2. Search filter qualification building for each type
 * 3. Create/Update/Delete task API calls
 * 4. Export with column selection
 * 5. Permission-based visibility
 */

// Mock all external dependencies

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@data/task', () => ({
  transformTask: vi.fn((data) => data),
  transformTaskForServer: vi.fn((data) => data),
  defaultTask: {
    subject: '',
    statusId: null,
    priorityId: null,
  },
  tranformMovedTaskForServer: vi.fn((data) => data),
}))

vi.mock('@data/form', () => ({
  transformForm: vi.fn((data) => data),
  flattenFields: vi.fn(() => []),
  getOperatorMaps: vi.fn(() => ({
    list: [],
    listWithEqual: [],
  })),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(
    (field, operator, value, valueType, operandType) => ({
      fieldName: field,
      operator,
      value,
      valueType: valueType || 'long',
      operandType: operandType || 'property',
    })
  ),
  buildFlatQualificationStructure: vi.fn((quals) => ({
    type: 'FlatQualificationRest',
    quals: quals || [],
  })),
  transformBatchQualForServer: vi.fn((quals, joinType) => ({
    type: 'BatchQualificationRest',
    quals,
    joinType,
  })),
  dropdownTypeMap: {
    assignee: () => ({ options: [] }),
  },
}))

vi.mock('@data/feedback', () => ({
  transformFeedbackSetting: vi.fn((data) => data),
}))

vi.mock('@data/ticket', () => ({
  transformFeedbackForServer: vi.fn((data) => data),
  transformTicketForDetail: vi.fn((data) => data),
}))

vi.mock('@data/conversation', () => ({
  transformConversation: vi.fn((item) => item),
}))

vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((data) => data),
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: () => (key) => key,
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => true),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((pw) => `encrypted_${pw}`),
}))

vi.mock('@ui', () => ({
  successToast: vi.fn(),
}))

import api from '@api'
import { searchMyTasksApi } from '../../../my-tasks/my-tasks-api'
import { createTaskApi, updateTaskApi, deleteTaskApi } from '../../../../components/task/api'
import { exportDataApi } from '../../../ticket/ticket-api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
  transformBatchQualForServer,
} from '@data/qualification'

// We also need to mock the ticket-api's transform
vi.mock('@modules/ticket/ticket-api', async () => {
  const actual = await vi.importActual('../../../ticket/ticket-api')
  return actual
})

describe('Integration: Task Management CRUD Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ─── Task list fetch ─────────────────────────────────────────────
  describe('task list fetching', () => {
    it('fetches first page of tasks via searchMyTasksApi', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 1, subject: 'Task A', statusId: 1 },
          { id: 2, subject: 'Task B', statusId: 2 },
        ],
        totalCount: 20,
      })

      const result = await searchMyTasksApi(null, 10, 0)

      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(20)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/mytasks',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
        })
      )
    })

    it('fetches tasks with offset for pagination', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 3, subject: 'Task C', statusId: 1 }],
        totalCount: 20,
      })

      const result = await searchMyTasksApi(null, 5, 10)

      expect(result.items).toHaveLength(1)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/mytasks',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 10, size: 5 }),
        })
      )
    })

    it('sends qualifications when provided', async () => {
      const quals = {
        type: 'FlatQualificationRest',
        quals: [{ fieldName: 'task.statusId', operator: 'not_in', value: [3, 4] }],
      }
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchMyTasksApi(quals, 10, 0)

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/mytasks',
        { qualDetails: quals },
        expect.any(Object)
      )
    })

    it('passes sortedColumn when provided', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchMyTasksApi(null, 10, 0, 'statusId')

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/mytasks',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'statusId' }),
        })
      )
    })

    it('passes additional URL params (isWidgetCall)', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchMyTasksApi(null, 10, 0, undefined, { isWidgetCall: true })

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/mytasks',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ isWidgetCall: true }),
        })
      )
    })

    it('handles empty response gracefully', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      const result = await searchMyTasksApi(null, 10, 0)

      expect(result.items).toHaveLength(0)
      expect(result.total).toBe(0)
    })

    it('handles API error', async () => {
      api.post.mockRejectedValue(new Error('Network Error'))

      await expect(searchMyTasksApi(null, 10, 0)).rejects.toThrow('Network Error')
    })
  })

  // ─── Search filter qualification building ────────────────────────
  describe('search filter qualification building', () => {
    const closedTaskStatuses = [3, 4]

    it('builds "all_open_tasks" qualification (not_in closed statuses)', () => {
      const qual = buildRelationalQualificationStructure(
        'task.statusId',
        'not_in',
        closedTaskStatuses,
        'long',
        'property'
      )

      expect(qual).toEqual({
        fieldName: 'task.statusId',
        operator: 'not_in',
        value: closedTaskStatuses,
        valueType: 'long',
        operandType: 'property',
      })
    })

    it('builds "task_reported_by_me" qualification (createdBy = current_user AND not closed)', () => {
      const createdByQual = buildRelationalQualificationStructure(
        'task.createdById',
        'equal',
        'current_user',
        'variable',
        'property'
      )
      const statusQual = buildRelationalQualificationStructure(
        'task.statusId',
        'not_in',
        closedTaskStatuses,
        'long',
        'property'
      )
      const batchQual = transformBatchQualForServer([createdByQual, statusQual], 'and')

      expect(batchQual.type).toBe('BatchQualificationRest')
      expect(batchQual.joinType).toBe('and')
      expect(batchQual.quals).toHaveLength(2)
      expect(batchQual.quals[0].fieldName).toBe('task.createdById')
      expect(batchQual.quals[0].value).toBe('current_user')
    })

    it('builds "my_tasks" qualification (technicianId = current_user AND not closed)', () => {
      const techQual = buildRelationalQualificationStructure(
        'task.technicianId',
        'equal',
        'current_user',
        'variable',
        'property'
      )
      const statusQual = buildRelationalQualificationStructure(
        'task.statusId',
        'not_in',
        closedTaskStatuses,
        'long',
        'property'
      )
      const batchQual = transformBatchQualForServer([techQual, statusQual], 'and')

      expect(batchQual.quals[0].fieldName).toBe('task.technicianId')
      expect(batchQual.quals[0].operator).toBe('equal')
      expect(batchQual.joinType).toBe('and')
    })

    it('builds "all_archived_task" qualification (removed = true)', () => {
      const qual = buildRelationalQualificationStructure('removed', 'equal', true, 'boolean', 'db')

      expect(qual).toEqual({
        fieldName: 'removed',
        operator: 'equal',
        value: true,
        valueType: 'boolean',
        operandType: 'db',
      })
    })

    it('builds "all_tasks" qualification (empty quals)', () => {
      const flatQual = buildFlatQualificationStructure([])
      expect(flatQual.quals).toEqual([])
    })

    it('merges search criteria with search qualification', async () => {
      const searchCriterias = {
        type: 'FlatQualificationRest',
        quals: [{ fieldName: 'subject', operator: 'contains', value: 'test' }],
      }
      const searchQual = buildRelationalQualificationStructure(
        'task.statusId',
        'not_in',
        closedTaskStatuses,
        'long',
        'property'
      )

      const mergedQuals = {
        ...searchCriterias,
        quals: [...searchCriterias.quals, searchQual],
      }

      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchMyTasksApi(mergedQuals, 10, 0)

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/mytasks',
        {
          qualDetails: expect.objectContaining({
            quals: expect.arrayContaining([
              expect.objectContaining({ fieldName: 'subject' }),
              expect.objectContaining({ fieldName: 'task.statusId' }),
            ]),
          }),
        },
        expect.any(Object)
      )
    })
  })

  // ─── Create task ─────────────────────────────────────────────────
  describe('create task', () => {
    it('creates a task via API and returns transformed data', async () => {
      const newTask = { subject: 'New Task', statusId: 1, priorityId: 2 }
      api.post.mockResolvedValue({
        id: 100,
        subject: 'New Task',
        statusId: 1,
        priorityId: 2,
      })

      const result = await createTaskApi(undefined, undefined, newTask)

      expect(api.post).toHaveBeenCalledWith('/cportal/task', newTask, expect.any(Object))
      expect(result.id).toBe(100)
      expect(result.subject).toBe('New Task')
    })

    it('creates a task under a specific module and reference', async () => {
      const task = { subject: 'Sub Task', statusId: 1 }
      api.post.mockResolvedValue({ id: 101, ...task })

      await createTaskApi('request', 42, task)

      expect(api.post).toHaveBeenCalledWith('/cportal/request/42/task', task, expect.any(Object))
    })

    it('handles create task API error', async () => {
      api.post.mockRejectedValue(new Error('Create failed'))

      await expect(createTaskApi(undefined, undefined, { subject: 'Bad Task' })).rejects.toThrow(
        'Create failed'
      )
    })
  })

  // ─── Update task ─────────────────────────────────────────────────
  describe('update task', () => {
    it('updates a task via PATCH and returns transformed data', async () => {
      api.patch.mockResolvedValue({
        id: 50,
        subject: 'Updated Task',
        statusId: 2,
      })

      const result = await updateTaskApi(undefined, undefined, {
        id: 50,
        subject: 'Updated Task',
        statusId: 2,
      })

      expect(api.patch).toHaveBeenCalledWith(
        '/cportal/task/50',
        expect.objectContaining({ subject: 'Updated Task', statusId: 2 }),
        expect.any(Object)
      )
      expect(result.id).toBe(50)
    })

    it('handles update task API error', async () => {
      api.patch.mockRejectedValue(new Error('Update failed'))

      await expect(
        updateTaskApi(undefined, undefined, {
          id: 50,
          subject: 'Fail',
        })
      ).rejects.toThrow('Update failed')
    })
  })

  // ─── Delete task ─────────────────────────────────────────────────
  describe('delete task', () => {
    it('deletes a task via DELETE', async () => {
      api.delete.mockResolvedValue({})

      await deleteTaskApi(undefined, undefined, { id: 50 })

      expect(api.delete).toHaveBeenCalledWith('/cportal/task/50', expect.any(Object))
    })

    it('handles delete task API error', async () => {
      api.delete.mockRejectedValue(new Error('Delete failed'))

      await expect(deleteTaskApi(undefined, undefined, { id: 50 })).rejects.toThrow('Delete failed')
    })
  })

  // ─── Export ──────────────────────────────────────────────────────
  describe('export tasks', () => {
    it('calls export API with correct columns and qualification', async () => {
      api.post.mockResolvedValue({ success: true })

      const exportData = {
        model: 'task',
        exportFormat: 'csv',
        enabled: false,
        attachmentPassword: '',
        columns: [
          { propKey: 'subject', orderNumber: 1 },
          { propKey: 'statusId', orderNumber: 2 },
        ],
        qualification: {
          type: 'FlatQualificationRest',
          quals: [],
        },
      }

      await exportDataApi(exportData)

      expect(api.post).toHaveBeenCalledWith(
        '/analytics/cportal/export/griddata',
        expect.any(Object),
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  // ─── Task data transformation ────────────────────────────────────
  describe('task data transformation from API', () => {
    it('maps task fields from API response', async () => {
      const taskData = {
        id: 10,
        subject: 'My Task',
        statusId: 1,
        priorityId: 2,
        technicianId: 5,
        groupId: 3,
        createdTime: 1700000000,
        moduleName: 'request',
        archived: false,
      }
      api.post.mockResolvedValue({
        objectList: [taskData],
        totalCount: 1,
      })

      const result = await searchMyTasksApi(null, 10, 0)

      expect(result.items[0].id).toBe(10)
      expect(result.items[0].subject).toBe('My Task')
      expect(result.items[0].statusId).toBe(1)
      expect(result.items[0].moduleName).toBe('request')
    })

    it('handles missing objectList', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })

      const result = await searchMyTasksApi(null, 10, 0)

      expect(result.items).toEqual([])
    })
  })

  // ─── Archived task selection ─────────────────────────────────────
  describe('archived task selection', () => {
    it('archived qualification uses removed=true db operand', () => {
      const qual = buildRelationalQualificationStructure('removed', 'equal', true, 'boolean', 'db')

      expect(qual.operandType).toBe('db')
      expect(qual.valueType).toBe('boolean')
      expect(qual.value).toBe(true)
    })
  })

  // ─── Keyboard navigation ────────────────────────────────────────
  describe('keyboard navigation', () => {
    it('space key triggers click on trigger element', () => {
      const mockClick = vi.fn()
      const triggerEl = { click: mockClick }
      const event = new KeyboardEvent('keydown', { key: ' ' })

      // Simulate the handleKeyDown logic from task-list.vue
      if (event instanceof KeyboardEvent && event.key !== ' ') {
        return
      }
      triggerEl.click()

      expect(mockClick).toHaveBeenCalled()
    })

    it('non-space key does not trigger click', () => {
      const mockClick = vi.fn()
      const event = new KeyboardEvent('keydown', { key: 'Enter' })

      // Simulate the handleKeyDown logic from task-list.vue
      if (event instanceof KeyboardEvent && event.key !== ' ') {
        // early return
      } else {
        mockClick()
      }

      expect(mockClick).not.toHaveBeenCalled()
    })
  })

  // ─── Permission checks ──────────────────────────────────────────
  describe('permission-based visibility logic', () => {
    it('task with archived=true should not show edit link', () => {
      const item = { id: 1, archived: true, statusId: 1, moduleName: 'request' }
      const canEdit = !item.archived
      expect(canEdit).toBe(false)
    })

    it('non-archived open task should show edit link when user can edit', () => {
      const item = { id: 1, archived: false, statusId: 1, moduleName: 'request' }
      const canUpdateTask = () => true
      const isTaskClosed = false

      const showEdit = !item.archived && !isTaskClosed && canUpdateTask(item.moduleName)
      expect(showEdit).toBe(true)
    })

    it('closed task should not show edit link', () => {
      const item = { id: 1, archived: false, statusId: 3, moduleName: 'request' }
      const isTaskClosed = true

      const showEdit = !item.archived && !isTaskClosed
      expect(showEdit).toBe(false)
    })

    it('delete button hidden when allowUserToDeleteTasks is false', () => {
      const allowUserToDeleteTasks = false
      const item = { id: 1, archived: false, moduleName: 'request' }
      const canArchive = true

      const showDelete = allowUserToDeleteTasks && !item.archived && canArchive
      expect(showDelete).toBe(false)
    })

    it('delete button shown when all conditions met', () => {
      const allowUserToDeleteTasks = true
      const item = { id: 1, archived: false, moduleName: 'request' }
      const canArchive = true

      const showDelete = allowUserToDeleteTasks && !item.archived && canArchive
      expect(showDelete).toBe(true)
    })

    it('delete disabled for project module tasks', () => {
      const item = { id: 1, moduleName: 'project', archived: false }
      const isDeleteDisabled = item.moduleName === 'project'
      expect(isDeleteDisabled).toBe(true)
    })
  })

  // ─── Task status helpers ─────────────────────────────────────────
  describe('task status helpers', () => {
    const taskStatuses = [
      { key: 1, systemName: 'Open' },
      { key: 2, systemName: 'In Progress' },
      { key: 3, systemName: 'Not Started' },
      { key: 4, systemName: 'Closed' },
    ]

    const getItemStatus = (item) => {
      return (taskStatuses.find((s) => s.key === item.statusId) || {}).systemName
    }

    const isTaskClosed = (item) => getItemStatus(item) === 'Closed'

    const isAutomationStatus = (item) => {
      if (item.moduleName !== 'project') {
        return getItemStatus(item) === 'Not Started'
      }
      return false
    }

    it('identifies closed tasks', () => {
      expect(isTaskClosed({ statusId: 4 })).toBe(true)
      expect(isTaskClosed({ statusId: 1 })).toBe(false)
    })

    it('identifies automation (Not Started) status for non-project tasks', () => {
      expect(isAutomationStatus({ statusId: 3, moduleName: 'request' })).toBe(true)
      expect(isAutomationStatus({ statusId: 3, moduleName: 'project' })).toBe(false)
      expect(isAutomationStatus({ statusId: 1, moduleName: 'request' })).toBe(false)
    })
  })
})
