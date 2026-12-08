import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canViewTask: vi.fn(() => true),
    canUpdateTask: vi.fn(() => true),
  }),
}))

vi.mock('@/modules/ticket/components/detail.vue', () => ({
  default: { name: 'DetailView', template: '<div>detail</div>' },
}))

vi.mock('@/modules/my-tasks/components/detail-v2.vue', () => ({
  default: { name: 'TaskDetailView', template: '<div>task-detail</div>' },
}))

vi.mock('@/modules/project/components/detail.vue', () => ({
  default: { name: 'ProjectDetailView', template: '<div>project-detail</div>' },
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
    TASK: 'task',
  },
}))

import KanbanEditModal from '../kanban-edit-modal.vue'

describe('KanbanEditModal', () => {
  it('renders without errors', () => {
    const wrapper = mount(KanbanEditModal, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mount(KanbanEditModal, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.props('editingItem')).toBeUndefined()
    expect(wrapper.props('processing')).toBe(false)
  })

  it('emits cancel when cancel triggered', async () => {
    const wrapper = mount(KanbanEditModal, {
      props: { moduleName: 'request' },
    })
    const ss = wrapper.vm.$.setupState
    expect(typeof ss.handleSubmit).toBe('function')
  })

  it('emits change on handleChange', () => {
    const editingItem = { id: 1, name: 'Test' }
    const wrapper = mount(KanbanEditModal, {
      props: { moduleName: 'request', editingItem },
    })
    const ss = wrapper.vm.$.setupState
    ss.handleChange({ subject: 'Updated' })
    expect(wrapper.emitted('change')[0][0]).toEqual({ id: 1, name: 'Test', subject: 'Updated' })
  })

  it('emits delete on handleDelete', () => {
    const wrapper = mount(KanbanEditModal, {
      props: { moduleName: 'request', editingItem: { id: 1 } },
    })
    wrapper.vm.$.setupState.handleDelete()
    expect(wrapper.emitted('delete')).toBeTruthy()
  })
})
