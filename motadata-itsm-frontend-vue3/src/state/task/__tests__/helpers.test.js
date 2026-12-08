import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getTaskTypes: vi.fn().mockResolvedValue([]),
}))

import { useTaskComputed, useTaskMethods } from '../helpers.js'
import { useTaskStore } from '../taskStore.js'

describe('Task Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useTaskComputed', () => {
    it('taskTypeOptions ref is reactive to store changes', () => {
      const store = useTaskStore()
      const { taskTypeOptions } = useTaskComputed()
      expect(taskTypeOptions.value).toEqual([])
      store.$patch({ taskType: [{ id: 1, name: 'Bug' }] })
      expect(taskTypeOptions.value).toHaveLength(1)
      expect(taskTypeOptions.value[0]).toMatchObject({ key: 1, text: 'Bug' })
    })

    it('defaultTaskType ref is reactive to store changes', () => {
      const store = useTaskStore()
      const { defaultTaskType } = useTaskComputed()
      expect(defaultTaskType.value).toBeUndefined()
      store.$patch({ taskType: [{ id: 5, name: 'Analysis' }] })
      expect(defaultTaskType.value).toBe(5)
    })

    it('exposes taskTypeOptions and defaultTaskType properties', () => {
      const computed = useTaskComputed()
      expect(computed).toHaveProperty('taskTypeOptions')
      expect(computed).toHaveProperty('defaultTaskType')
    })

    it('taskTypeOptions has correct option shape with key and text', () => {
      const store = useTaskStore()
      store.$patch({
        taskType: [{ id: 3, name: 'Feature', color: '#blue' }],
      })
      const { taskTypeOptions } = useTaskComputed()
      expect(taskTypeOptions.value[0]).toMatchObject({ id: 3, key: 3, text: 'Feature', name: 'Feature' })
    })
  })

  describe('useTaskMethods', () => {
    it('exposes fetchTaskType function', () => {
      const methods = useTaskMethods()
      expect(typeof methods.fetchTaskType).toBe('function')
    })

    it('exposes initTaskType function', () => {
      const methods = useTaskMethods()
      expect(typeof methods.initTaskType).toBe('function')
    })

    it('exposes destroyTaskType function', () => {
      const methods = useTaskMethods()
      expect(typeof methods.destroyTaskType).toBe('function')
    })

    it('destroyTaskType clears the store', () => {
      const store = useTaskStore()
      store.$patch({ taskType: [{ id: 1, name: 'Bug' }] })
      const { destroyTaskType } = useTaskMethods()
      destroyTaskType()
      expect(store.taskType).toEqual([])
    })

    it('fetchTaskType calls getTaskTypes and updates store', async () => {
      const { getTaskTypes } = await import('../api.js')
      getTaskTypes.mockResolvedValueOnce([{ id: 1, name: 'Bug' }])
      const store = useTaskStore()
      const { fetchTaskType } = useTaskMethods()
      await fetchTaskType()
      expect(getTaskTypes).toHaveBeenCalled()
      expect(store.taskType).toHaveLength(1)
    })
  })
})
