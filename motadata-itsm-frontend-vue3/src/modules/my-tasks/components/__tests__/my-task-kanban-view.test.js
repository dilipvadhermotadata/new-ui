import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockGetByStatusIds = vi.fn().mockResolvedValue({ items: [], total: 0 })
vi.mock('../../my-tasks-api', () => ({
  getMyTasksByStatusIdsApi: (...args) => mockGetByStatusIds(...args),
}))

vi.mock('@/components/kanban-view/kanban-view.vue', () => ({
  default: {
    name: 'KanbanView',
    template: '<div class="kanban-stub"></div>',
    props: ['moduleName', 'searchTitle', 'fetchFn', 'updateFn', 'backLink'],
    emits: ['viewChange'],
  },
}))

vi.mock('@constants', () => ({
  default: { TASK: 'task' },
}))

import TaskKanbanView from '../my-task-kanban-view.vue'

const mountComp = (props = {}) =>
  shallowMount(TaskKanbanView, { props })

beforeEach(() => {
  mockGetByStatusIds.mockClear()
  mockGetByStatusIds.mockResolvedValue({ items: [], total: 0 })
})

describe('TaskKanbanView', () => {
  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountComp()
      expect(wrapper.exists()).toBe(true)
    })

    it('has component name TaskKanbanView', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$options.name).toBe('TaskKanbanView')
    })

    it('renders KanbanView child', () => {
      const wrapper = mountComp()
      expect(wrapper.findComponent({ name: 'KanbanView' }).exists()).toBe(true)
    })
  })

  describe('moduleName computed', () => {
    it('exposes Constants.TASK as module-name to KanbanView', () => {
      const wrapper = mountComp()
      const kanban = wrapper.findComponent({ name: 'KanbanView' })
      expect(kanban.props('moduleName')).toBe('task')
    })
  })

  describe('prop pass-through', () => {
    it('forwards searchTitle prop', () => {
      const wrapper = mountComp({ searchTitle: 'My Tasks' })
      const kanban = wrapper.findComponent({ name: 'KanbanView' })
      expect(kanban.props('searchTitle')).toBe('My Tasks')
    })

    it('forwards backLink prop', () => {
      const link = { name: 'tasks-list', params: {} }
      const wrapper = mountComp({ backLink: link })
      const kanban = wrapper.findComponent({ name: 'KanbanView' })
      expect(kanban.props('backLink')).toEqual(link)
    })

    it('searchTitle defaults to null', () => {
      const wrapper = mountComp()
      expect(wrapper.props('searchTitle')).toBeNull()
    })

    it('defaultQualifications defaults to null', () => {
      const wrapper = mountComp()
      expect(wrapper.props('defaultQualifications')).toBeNull()
    })

    it('backLink defaults to undefined', () => {
      const wrapper = mountComp()
      expect(wrapper.props('backLink')).toBeUndefined()
    })

    it('dashboardModuleName defaults to undefined', () => {
      const wrapper = mountComp()
      expect(wrapper.props('dashboardModuleName')).toBeUndefined()
    })
  })

  describe('getTasksByStatusId fetch-fn (S9, 6.1, 6.15)', () => {
    it('passes fetchFn to KanbanView', () => {
      const wrapper = mountComp()
      const kanban = wrapper.findComponent({ name: 'KanbanView' })
      expect(typeof kanban.props('fetchFn')).toBe('function')
    })

    it('calls getMyTasksByStatusIdsApi with statusId and runtime qualifications', async () => {
      const wrapper = mountComp()
      const fetchFn = wrapper.findComponent({ name: 'KanbanView' }).props('fetchFn')
      await fetchFn(7, { q: 'runtime' }, 50, 0, 'subject')
      expect(mockGetByStatusIds).toHaveBeenCalledWith(7, { q: 'runtime' }, 50, 0, 'subject')
    })

    it('prefers props.defaultQualifications over runtime qualifications', async () => {
      const wrapper = mountComp({ defaultQualifications: { default: true } })
      const fetchFn = wrapper.findComponent({ name: 'KanbanView' }).props('fetchFn')
      await fetchFn(7, { runtime: true })
      expect(mockGetByStatusIds).toHaveBeenCalledWith(7, { default: true }, undefined, undefined, undefined)
    })

    it('falls back to runtime qualifications when defaultQualifications is null', async () => {
      const wrapper = mountComp({ defaultQualifications: null })
      const fetchFn = wrapper.findComponent({ name: 'KanbanView' }).props('fetchFn')
      await fetchFn(7, { runtime: 'val' })
      expect(mockGetByStatusIds).toHaveBeenCalledWith(7, { runtime: 'val' }, undefined, undefined, undefined)
    })

    it('returns the API resolution payload', async () => {
      mockGetByStatusIds.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
      const wrapper = mountComp()
      const fetchFn = wrapper.findComponent({ name: 'KanbanView' }).props('fetchFn')
      const result = await fetchFn(7)
      expect(result.total).toBe(1)
      expect(result.items[0].id).toBe(1)
    })
  })

  describe('handleUpdate update-fn (S10, 6.16 drag-drop)', () => {
    it('passes updateFn to KanbanView', () => {
      const wrapper = mountComp()
      const kanban = wrapper.findComponent({ name: 'KanbanView' })
      expect(typeof kanban.props('updateFn')).toBe('function')
    })

    it('resolves immediately with the item passed in', async () => {
      const wrapper = mountComp()
      const updateFn = wrapper.findComponent({ name: 'KanbanView' }).props('updateFn')
      const item = { id: 5, statusId: 9 }
      const result = await updateFn(item)
      expect(result).toEqual(item)
    })

    it('handles a column drop where statusId changed', async () => {
      const wrapper = mountComp()
      const updateFn = wrapper.findComponent({ name: 'KanbanView' }).props('updateFn')
      const moved = { id: 5, statusId: 99, previousStatusId: 1 }
      const result = await updateFn(moved)
      expect(result.statusId).toBe(99)
    })
  })

  describe('viewChange event', () => {
    it('re-emits viewChange from KanbanView', async () => {
      const wrapper = mountComp()
      const kanban = wrapper.findComponent({ name: 'KanbanView' })
      await kanban.vm.$emit('viewChange', 'list')
      const emitted = wrapper.emitted('viewChange')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toBe('list')
    })

    it('forwards arbitrary payload from viewChange', async () => {
      const wrapper = mountComp()
      const kanban = wrapper.findComponent({ name: 'KanbanView' })
      const payload = { view: 'kanban', meta: { sticky: true } }
      await kanban.vm.$emit('viewChange', payload)
      expect(wrapper.emitted('viewChange')[0][0]).toEqual(payload)
    })
  })
})
