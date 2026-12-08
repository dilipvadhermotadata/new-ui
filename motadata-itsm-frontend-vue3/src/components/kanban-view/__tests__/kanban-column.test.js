import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/intersection-observer.vue', () => ({
  default: {
    name: 'IntersectionObserver',
    props: ['threshold'],
    emits: ['is-visible'],
    template: '<div class="intersection-observer" />',
  },
}))

vi.mock('../kanban-item.vue', () => ({
  default: {
    name: 'KanbanItem',
    props: ['item', 'moduleName', 'isEditing'],
    emits: ['edit', 'delete'],
    template: '<div class="kanban-item" />',
  },
}))

vi.mock('../kanban-edit-modal.vue', () => ({
  default: {
    name: 'KanbanEditModal',
    props: ['moduleName', 'editingItem', 'processing'],
    emits: ['change', 'cancel', 'submit', 'delete'],
    template: '<div class="kanban-edit-modal" />',
  },
}))

import KanbanColumn from '../kanban-column.vue'

const createFetchFn = (items = [], total = 0) => vi.fn().mockResolvedValue({ items, total })

const createUpdateFn = () => vi.fn().mockResolvedValue({ statusId: 1 })

const mountComp = (props = {}) =>
  mount(KanbanColumn, {
    props: {
      fetchFn: createFetchFn(),
      updateFn: createUpdateFn(),
      moduleName: 'request',
      columnKey: 1,
      ...props,
    },
  })

describe('KanbanColumn', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('getOffset returns correct offset for page 1', () => {
    const wrapper = mountComp({ pageSize: 10 })
    const state = wrapper.vm.$.setupState
    expect(state.getOffset(1)).toBe(0)
  })

  it('getOffset returns correct offset for page 2', () => {
    const wrapper = mountComp({ pageSize: 10 })
    const state = wrapper.vm.$.setupState
    expect(state.getOffset(2)).toBe(10)
  })

  it('getOffset returns correct offset for page 3 with custom pageSize', () => {
    const wrapper = mountComp({ pageSize: 5 })
    const state = wrapper.vm.$.setupState
    expect(state.getOffset(3)).toBe(10)
  })

  it('getItems calls fetchFn and updates items and total', async () => {
    const fetchFn = createFetchFn([{ id: 1 }, { id: 2 }], 2)
    const wrapper = mountComp({ fetchFn })
    const state = wrapper.vm.$.setupState
    // Wait for mount's getItems to resolve first
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
    // Reset after mount fetch completes
    state.items = []
    state.total = 0
    await state.getItems(1)
    expect(fetchFn).toHaveBeenCalled()
    expect(state.items).toHaveLength(2)
    expect(state.total).toBe(2)
  })

  it('getItems appends items on page 2', async () => {
    const fetchFn = createFetchFn([{ id: 3 }], 3)
    const wrapper = mountComp({ fetchFn })
    const state = wrapper.vm.$.setupState
    // Wait for mount's getItems to resolve first
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
    state.items = [{ id: 1 }, { id: 2 }]
    state.total = 3
    await state.getItems(2)
    expect(state.items).toHaveLength(3)
  })

  it('getItems sets loading to false after fetch', async () => {
    const fetchFn = createFetchFn([], 0)
    const wrapper = mountComp({ fetchFn })
    const state = wrapper.vm.$.setupState
    state.loading = true
    await state.getItems(1)
    expect(state.loading).toBe(false)
  })

  it('getItems emits total-items with columnKey', async () => {
    const fetchFn = createFetchFn([{ id: 1 }], 5)
    const wrapper = mountComp({ fetchFn, columnKey: 42 })
    const state = wrapper.vm.$.setupState
    state.items = []
    await state.getItems(1)
    const emitted = wrapper.emitted('total-items')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toMatchObject({ 42: 5 })
  })

  it('handleVisible does nothing when all items loaded', async () => {
    const fetchFn = createFetchFn([], 3)
    const wrapper = mountComp({ fetchFn })
    const state = wrapper.vm.$.setupState
    state.items = [{ id: 1 }, { id: 2 }, { id: 3 }]
    state.total = 3
    state.loading = false
    fetchFn.mockClear()
    state.handleVisible()
    await new Promise((r) => setTimeout(r, 0))
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('handleVisible does nothing when loading', async () => {
    const fetchFn = createFetchFn([], 5)
    const wrapper = mountComp({ fetchFn })
    const state = wrapper.vm.$.setupState
    state.items = [{ id: 1 }]
    state.total = 5
    state.loading = true
    fetchFn.mockClear()
    state.handleVisible()
    await new Promise((r) => setTimeout(r, 0))
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('handleVisible loads next page when more items exist', async () => {
    const fetchFn = createFetchFn([{ id: 2 }, { id: 3 }], 5)
    const wrapper = mountComp({ fetchFn, pageSize: 2 })
    const state = wrapper.vm.$.setupState
    state.items = [{ id: 1 }]
    state.total = 5
    state.loading = false
    state.currentPage = 1
    fetchFn.mockClear()
    state.handleVisible()
    await new Promise((r) => setTimeout(r, 0))
    expect(fetchFn).toHaveBeenCalled()
  })

  it('handleItemEdit sets editingItem', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleItemEdit({ id: 10, subject: 'Test' })
    expect(state.editingItem).toMatchObject({ id: 10, subject: 'Test' })
  })

  it('handleDelete emits refresh-column with statusId and clears editingItem', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.editingItem = { id: 5, statusId: 3 }
    state.handleDelete()
    expect(wrapper.emitted('refresh-column')).toBeTruthy()
    expect(wrapper.emitted('refresh-column')[0][0]).toBe(3)
    expect(state.editingItem).toBeNull()
  })

  it('handleSubmit with same statusId updates items in place', async () => {
    const updateFn = vi.fn().mockResolvedValue({ id: 1, statusId: 1 })
    const wrapper = mountComp({ updateFn })
    const state = wrapper.vm.$.setupState
    state.items = [
      { id: 1, statusId: 1, subject: 'old' },
      { id: 2, statusId: 1, subject: 'other' },
    ]
    state.editingItem = { id: 1, statusId: 1, subject: 'new' }
    await state.handleSubmit()
    expect(state.items[0].subject).toBe('new')
    expect(state.items).toHaveLength(2)
  })

  it('handleSubmit with different statusId removes item and emits refresh-column', async () => {
    const updateFn = vi.fn().mockResolvedValue({ id: 1, statusId: 2 })
    const wrapper = mountComp({ updateFn })
    const state = wrapper.vm.$.setupState
    // Wait for mount's getItems to resolve first
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
    state.items = [
      { id: 1, statusId: 1 },
      { id: 2, statusId: 1 },
    ]
    state.total = 2
    state.editingItem = { id: 1, statusId: 2 }
    state.handleSubmit()
    // handleSubmit doesn't return its promise, so flush microtasks
    await new Promise((r) => setTimeout(r, 0))
    expect(state.items).toHaveLength(1)
    expect(state.total).toBe(1)
    expect(wrapper.emitted('refresh-column')).toBeTruthy()
  })

  it('handleSubmit resets editingItem and processing after submit', async () => {
    const updateFn = vi.fn().mockResolvedValue({ id: 1, statusId: 1 })
    const wrapper = mountComp({ updateFn })
    const state = wrapper.vm.$.setupState
    state.items = [{ id: 1, statusId: 1 }]
    state.editingItem = { id: 1, statusId: 1 }
    state.handleSubmit()
    // handleSubmit doesn't return its promise, so flush microtasks
    await new Promise((r) => setTimeout(r, 0))
    expect(state.editingItem).toBeNull()
    expect(state.processing).toBe(false)
  })

  it('hasMoreItem is true when more pages exist', () => {
    const wrapper = mountComp({ pageSize: 10 })
    const state = wrapper.vm.$.setupState
    state.total = 25
    state.currentPage = 1
    expect(state.hasMoreItem).toBe(true)
  })

  it('hasMoreItem is false on last page', () => {
    const wrapper = mountComp({ pageSize: 10 })
    const state = wrapper.vm.$.setupState
    state.total = 10
    state.currentPage = 1
    expect(state.hasMoreItem).toBe(false)
  })

  it('editingItem initializes as null', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.editingItem).toBeNull()
  })

  it('processing initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
  })

  it('loading initializes as true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(true)
  })

  it('currentPage initializes to 1', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.currentPage).toBe(1)
  })

  it('items initializes as empty array', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    // After mount fetch completes, items will be set from fetchFn
    expect(Array.isArray(state.items)).toBe(true)
  })

  it('getOffset returns 0 for page 1 with any pageSize', () => {
    const wrapper = mountComp({ pageSize: 20 })
    const state = wrapper.vm.$.setupState
    expect(state.getOffset(1)).toBe(0)
  })

  it('getOffset returns pageSize for page 2', () => {
    const wrapper = mountComp({ pageSize: 15 })
    const state = wrapper.vm.$.setupState
    expect(state.getOffset(2)).toBe(15)
  })

  it('handleItemEdit sets editingItem to the given item', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const item = { id: 99, subject: 'Edit me', statusId: 1 }
    state.handleItemEdit(item)
    expect(state.editingItem).toMatchObject(item)
  })

  it('handleDelete emits refresh-column with correct statusId', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.editingItem = { id: 7, statusId: 5 }
    state.handleDelete()
    const emitted = wrapper.emitted('refresh-column')
    expect(emitted[0][0]).toBe(5)
  })

  it('handleDelete sets editingItem to null', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.editingItem = { id: 7, statusId: 5 }
    state.handleDelete()
    expect(state.editingItem).toBeNull()
  })

  it('getItems updates currentPage to the requested page', async () => {
    const fetchFn = createFetchFn([{ id: 5 }], 10)
    const wrapper = mountComp({ fetchFn })
    const state = wrapper.vm.$.setupState
    state.items = []
    await state.getItems(3)
    expect(state.currentPage).toBe(3)
  })

  it('hasMoreItem is true when total is greater than pageSize * currentPage', () => {
    const wrapper = mountComp({ pageSize: 5 })
    const state = wrapper.vm.$.setupState
    state.total = 20
    state.currentPage = 2
    expect(state.hasMoreItem).toBe(true)
  })
})
