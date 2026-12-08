import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

const mockGetTaskTypes = vi.fn().mockResolvedValue([])

vi.mock('../api.js', () => ({
  getTaskTypes: (...args) => mockGetTaskTypes(...args),
}))

import { isLoggedIn } from '@utils/auth'
import { useTaskStore } from '../taskStore.js'

describe('useTaskStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    mockGetTaskTypes.mockResolvedValue([])
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useTaskStore()
  })

  describe('initial state', () => {
    it('has taskType as empty array', () => {
      expect(store.taskType).toEqual([])
    })
  })

  describe('getters', () => {
    it('defaultTaskType returns undefined when taskType is empty', () => {
      expect(store.defaultTaskType).toBeUndefined()
    })

    it('defaultTaskType returns id of first task type', () => {
      store.$patch({ taskType: [{ id: 5, name: 'Bug' }, { id: 6, name: 'Feature' }] })
      expect(store.defaultTaskType).toBe(5)
    })

    it('taskTypeOptions returns empty array when taskType is empty', () => {
      expect(store.taskTypeOptions).toEqual([])
    })

    it('taskTypeOptions maps taskType to options with key and text', () => {
      store.$patch({
        taskType: [
          { id: 1, name: 'Bug' },
          { id: 2, name: 'Feature' },
        ],
      })
      const options = store.taskTypeOptions
      expect(options).toHaveLength(2)
      expect(options[0]).toMatchObject({ id: 1, name: 'Bug', key: 1, text: 'Bug' })
      expect(options[1]).toMatchObject({ id: 2, name: 'Feature', key: 2, text: 'Feature' })
    })

    it('taskTypeOptions preserves all original task type fields', () => {
      store.$patch({
        taskType: [{ id: 3, name: 'Task', color: '#ff0', archived: false }],
      })
      const options = store.taskTypeOptions
      expect(options[0]).toMatchObject({ id: 3, name: 'Task', color: '#ff0', archived: false, key: 3, text: 'Task' })
    })
  })

  describe('init action', () => {
    it('calls fetch when user is logged in', async () => {
      mockGetTaskTypes.mockResolvedValueOnce([{ id: 1, name: 'Bug' }])
      await store.init()
      expect(mockGetTaskTypes).toHaveBeenCalled()
    })

    it('does not call fetch when user is not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      await store.init()
      expect(mockGetTaskTypes).not.toHaveBeenCalled()
    })
  })

  describe('fetch action', () => {
    it('calls getTaskTypes and updates taskType state', async () => {
      const mockData = [{ id: 1, name: 'Bug', objOrder: 1 }]
      mockGetTaskTypes.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(mockGetTaskTypes).toHaveBeenCalled()
      expect(store.taskType).toEqual(mockData)
    })

    it('returns the fetched data', async () => {
      const mockData = [{ id: 2, name: 'Feature' }]
      mockGetTaskTypes.mockResolvedValueOnce(mockData)
      const result = await store.fetch()
      expect(result).toEqual(mockData)
    })

    it('freezes the stored data', async () => {
      const mockData = [{ id: 1, name: 'Bug' }]
      mockGetTaskTypes.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(Object.isFrozen(store.taskType)).toBe(true)
    })

    it('passes params to getTaskTypes', async () => {
      mockGetTaskTypes.mockResolvedValueOnce([])
      await store.fetch({ archived: true })
      expect(mockGetTaskTypes).toHaveBeenCalledWith({ archived: true })
    })

    it('updates defaultTaskType after fetch', async () => {
      mockGetTaskTypes.mockResolvedValueOnce([{ id: 10, name: 'Analysis' }])
      await store.fetch()
      expect(store.defaultTaskType).toBe(10)
    })
  })

  describe('destroy action', () => {
    it('resets taskType to empty array', () => {
      store.$patch({ taskType: [{ id: 1, name: 'Bug' }] })
      store.destroy()
      expect(store.taskType).toEqual([])
    })
  })
})
