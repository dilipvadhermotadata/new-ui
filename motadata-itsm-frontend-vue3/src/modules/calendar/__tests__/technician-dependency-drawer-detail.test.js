import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Covers listComponent/fetchFn and the modal slots, which the shallowMount in
// components.test.js never renders or invokes.

const searchTickets = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [], total: 0 }))
const searchProjects = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [], total: 0 }))
const searchMyTasks = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [], total: 0 }))
const transformCriteria = vi.hoisted(() => vi.fn(() => ({ paramName: 'technicianId' })))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    PROJECT: 'project',
  },
}))
vi.mock('@components/item-selection-list/ticket-list.vue', () => ({
  default: {
    name: 'TicketSelectionList',
    props: ['moduleName', 'fetchFn'],
    template: '<div class="ticket-list" />',
  },
}))
vi.mock('@components/item-selection-list/project-list.vue', () => ({
  default: {
    name: 'ProjectSelectionList',
    props: ['moduleName', 'fetchFn'],
    template: '<div class="project-list" />',
  },
}))
vi.mock('@components/item-selection-list/my-task-list.vue', () => ({
  default: {
    name: 'MyTasksSelectionList',
    props: ['moduleName', 'fetchFn'],
    template: '<div class="task-list" />',
  },
}))
vi.mock('@components/data-picker/leave-type-picker.vue', () => ({
  default: {
    name: 'LeaveTypePicker',
    props: ['modelValue'],
    template: '<div class="leave-type" />',
  },
}))
vi.mock('@modules/ticket/ticket-api', () => ({ searchTicketsApi: searchTickets }))
vi.mock('@modules/project/project-api', () => ({ searchProjectsApi: searchProjects }))
vi.mock('@modules/my-tasks/my-tasks-api', () => ({ searchMyTasksApi: searchMyTasks }))
vi.mock('@data/search', () => ({ transformSearchCriteriaForServer: transformCriteria }))

import DependencyDrawer from '../components/technician-dependency-drawer.vue'

const TECHNICIAN = 12

const stubs = {
  MModal: {
    name: 'MModal',
    props: ['open', 'width'],
    emits: ['hide'],
    template:
      '<div class="modal"><slot name="trigger" /><slot name="title" /><slot /><slot name="footer" /></div>',
  },
  FlotoForm: { name: 'FlotoForm', template: '<form><slot /><slot name="submit" /></form>' },
  FlotoFormItem: { name: 'FlotoFormItem', props: ['label'], template: '<div><slot /></div>' },
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  MTab: {
    name: 'MTab',
    props: ['value'],
    emits: ['change'],
    template: '<div class="tabs"><slot /></div>',
  },
  MTabPane: { name: 'MTabPane', props: ['tab'], template: '<div class="tab-pane"><slot /></div>' },
  MButton: { name: 'MButton', template: '<button><slot /></button>' },
  FlotoUserAvatar: {
    name: 'FlotoUserAvatar',
    props: ['userId'],
    template: '<div class="avatar" />',
  },
  FlotoTechnicianPicker: { name: 'FlotoTechnicianPicker', template: '<div class="tech-picker" />' },
}

const mountDrawer = (selectedItem = { technicianId: TECHNICIAN, leaveTypeId: 3 }) =>
  mount(DependencyDrawer, { props: { selectedItem }, global: { stubs } })

const setModule = async (wrapper, moduleName) => {
  await wrapper.findComponent({ name: 'MTab' }).vm.$emit('change', moduleName)
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('TechnicianDependencyDrawer — modal shell', () => {
  it('opens whenever a leave is selected', () => {
    expect(mountDrawer().findComponent({ name: 'MModal' }).props('open')).toBe(true)
  })

  it('renders the technician and leave type in the title', () => {
    const wrapper = mountDrawer()
    expect(wrapper.findComponent({ name: 'FlotoUserAvatar' }).props('userId')).toBe(TECHNICIAN)
    expect(wrapper.findComponent({ name: 'LeaveTypePicker' }).props('modelValue')).toBe(3)
  })

  it('emits cancel when the modal is dismissed', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'MModal' }).vm.$emit('hide')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('emits cancel from the done button', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('#kanban-update-btn').trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('renders a tab for every linkable module', () => {
    expect(mountDrawer().findAll('.tab-pane')).toHaveLength(6)
  })
})

describe('TechnicianDependencyDrawer — listComponent', () => {
  it('starts on the request module with the ticket list', () => {
    const wrapper = mountDrawer()
    expect(wrapper.find('.ticket-list').exists()).toBe(true)
  })

  it.each(['problem', 'change', 'release'])('keeps the ticket list for %s', async (moduleName) => {
    const wrapper = mountDrawer()
    await setModule(wrapper, moduleName)
    expect(wrapper.find('.ticket-list').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'TicketSelectionList' }).props('moduleName')).toBe(
      moduleName
    )
  })

  it('swaps to the project list for project', async () => {
    const wrapper = mountDrawer()
    await setModule(wrapper, 'project')
    expect(wrapper.find('.project-list').exists()).toBe(true)
    expect(wrapper.find('.ticket-list').exists()).toBe(false)
  })

  it('swaps to the task list for task', async () => {
    const wrapper = mountDrawer()
    await setModule(wrapper, 'task')
    expect(wrapper.find('.task-list').exists()).toBe(true)
  })

  it('falls back to a plain div for an unknown module', async () => {
    const wrapper = mountDrawer()
    await setModule(wrapper, 'unknown')
    expect(wrapper.find('.ticket-list').exists()).toBe(false)
    expect(wrapper.find('.project-list').exists()).toBe(false)
    expect(wrapper.find('.task-list').exists()).toBe(false)
  })
})

describe('TechnicianDependencyDrawer — fetchFn', () => {
  const fetchFn = (wrapper) => wrapper.vm.$.setupState.fetchFn

  it('always scopes the query to the selected technician', async () => {
    const wrapper = mountDrawer()
    await fetchFn(wrapper)('request', null, 10, 0)
    expect(transformCriteria).toHaveBeenCalledWith('request', {
      operator: { value: 'in' },
      paramName: 'technicianId',
      value: [TECHNICIAN],
      valueType: 'long',
    })
    expect(searchTickets.mock.calls[0][1].quals).toContainEqual({ paramName: 'technicianId' })
  })

  it('wraps a bare criteria array in a flat qualification', async () => {
    const wrapper = mountDrawer()
    await fetchFn(wrapper)('request', [{ paramName: 'subject' }], 10, 0)
    const quals = searchTickets.mock.calls[0][1]
    expect(quals.type).toBe('FlatQualificationRest')
    expect(quals.quals).toHaveLength(2)
  })

  it('keeps an existing qualification structure and appends to it', async () => {
    const wrapper = mountDrawer()
    const existing = { type: 'FlatQualificationRest', quals: [{ paramName: 'status' }] }
    await fetchFn(wrapper)('request', existing, 10, 0)
    expect(searchTickets.mock.calls[0][1].quals).toHaveLength(2)
    // the caller's object must not be mutated
    expect(existing.quals).toHaveLength(1)
  })

  it('builds an empty qualification when there are no criteria', async () => {
    const wrapper = mountDrawer()
    await fetchFn(wrapper)('request', undefined, 10, 0)
    expect(searchTickets.mock.calls[0][1].quals).toHaveLength(1)
  })

  it.each(['request', 'problem', 'change', 'release'])(
    'queries the ticket api for %s',
    async (moduleName) => {
      const wrapper = mountDrawer()
      await fetchFn(wrapper)(moduleName, null, 25, 50)
      expect(searchTickets).toHaveBeenCalledWith(moduleName, expect.anything(), 25, 50)
    }
  )

  it('queries the project api for project', async () => {
    const wrapper = mountDrawer()
    await fetchFn(wrapper)('project', null, 25, 50)
    expect(searchProjects).toHaveBeenCalledWith(expect.anything(), 25, 50)
    expect(searchTickets).not.toHaveBeenCalled()
  })

  it('queries the my-tasks api for task', async () => {
    const wrapper = mountDrawer()
    await fetchFn(wrapper)('task', null, 25, 50)
    expect(searchMyTasks).toHaveBeenCalledWith(expect.anything(), 25, 50)
  })

  it('resolves empty for an unknown module without hitting any api', async () => {
    const wrapper = mountDrawer()
    await expect(fetchFn(wrapper)('unknown', null, 25, 50)).resolves.toEqual({
      data: [],
      total: 0,
    })
    expect(searchTickets).not.toHaveBeenCalled()
    expect(searchProjects).not.toHaveBeenCalled()
    expect(searchMyTasks).not.toHaveBeenCalled()
  })
})
