import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: { value: [{ key: 1, systemName: 'Open' }, { key: 2, systemName: 'Closed' }] },
    taskStatus: { value: [{ key: 5, systemName: 'Not Started' }] },
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    modules: { getModuleRoute: null },
  }),
}))

vi.mock('@/utils/get-module-detail-link', () => ({
  getDetailLinkForModule: vi.fn(() => ({ link: { name: 'request-detail', params: { id: 1 } } })),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    props: ['name', 'externalLink', 'internalLink', 'link'],
    template: '<div class="resource-list-title">{{ name }}</div>',
  },
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    TASK: 'task',
    PROJECT: 'project',
  },
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

import KanbanItem from '../kanban-item.vue'

const defaultItem = {
  id: 1,
  name: 'REQ-001',
  subject: 'Login issue',
  statusId: 1,
  priorityId: 2,
  dueBy: 1700000000,
  technicianId: 5,
  groupId: 10,
  archived: false,
}

describe('KanbanItem', () => {
  it('renders without errors', () => {
    const wrapper = mount(KanbanItem, {
      props: { item: defaultItem, moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders item name', () => {
    const wrapper = mount(KanbanItem, {
      props: { item: defaultItem, moduleName: 'request' },
    })
    expect(wrapper.text()).toContain('REQ-001')
  })

  it('renders item subject', () => {
    const wrapper = mount(KanbanItem, {
      props: { item: defaultItem, moduleName: 'request' },
    })
    expect(wrapper.text()).toContain('Login issue')
  })

  it('dueByComputed returns absolute value of dueBy', () => {
    const wrapper = mount(KanbanItem, {
      props: { item: { ...defaultItem, dueBy: -1700000000 }, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.dueByComputed).toBe(1700000000)
  })

  it('handleEdit emits edit event with item', async () => {
    const wrapper = mount(KanbanItem, {
      props: { item: defaultItem, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.handleEdit()
    expect(wrapper.emitted('edit')).toBeTruthy()
  })

  it('handleEdit does not emit when item is archived', () => {
    const wrapper = mount(KanbanItem, {
      props: { item: { ...defaultItem, archived: true }, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.handleEdit()
    expect(wrapper.emitted('edit')).toBeFalsy()
  })

  it('handleEdit includes requester for request module', () => {
    const item = {
      ...defaultItem,
      requesterData: { name: 'John Doe' },
    }
    const wrapper = mount(KanbanItem, {
      props: { item, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.handleEdit()
    expect(wrapper.emitted('edit')[0][0].requester).toBe('John Doe')
  })

  it('showDueBy returns true for non-task modules', () => {
    const wrapper = mount(KanbanItem, {
      props: { item: defaultItem, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.showDueBy(defaultItem)).toBe(true)
  })

  it('applies cursor-pointer class when not archived', () => {
    const wrapper = mount(KanbanItem, {
      props: { item: defaultItem, moduleName: 'request' },
    })
    expect(wrapper.find('#kanban-item').classes()).toContain('cursor-pointer')
  })

  it('does not apply cursor-pointer when archived', () => {
    const wrapper = mount(KanbanItem, {
      props: { item: { ...defaultItem, archived: true }, moduleName: 'request' },
    })
    expect(wrapper.find('#kanban-item').classes()).not.toContain('cursor-pointer')
  })
})
