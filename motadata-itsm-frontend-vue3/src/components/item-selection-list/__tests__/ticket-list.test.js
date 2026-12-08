import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockSearchTicketsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/ticket/ticket-api', () => ({
  searchTicketsApi: (...args) => mockSearchTicketsApi(...args),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((module, quals) => ({ quals: quals || [] })),
  transformSearchCriteriaForServer: vi.fn((module, criteria) => criteria),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((module, action, opts) => ({ name: `${module}-${action}` })),
  }),
}))

vi.mock('@/composables/useItemSelectionList', () => ({
  useItemSelectionList: () => ({ initModule: vi.fn() }),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    props: ['name', 'subject', 'link'],
    template: '<div class="resource-list-title">{{ subject }}</div>',
  },
}))

vi.mock('@/modules/ticket/components/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

vi.mock('@/modules/ticket/components/bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', template: '<div />' },
}))

import TicketList from '../ticket-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: [
    'asTable',
    'scrollable',
    'moduleName',
    'immediate',
    'fetchFn',
    'columns',
    'selectable',
    'maxAllowedSelection',
    'usePadding',
  ],
  template:
    '<div><slot name="add-controls" :refreshList="() => {}" /><slot :items="[]" :refreshList="() => {}" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(TicketList, {
    props: { moduleName: 'request', ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('TicketList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns includes subject column by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('subject')
    expect(keys).toContain('status')
    expect(keys).toContain('priority')
  })

  it('tableColumns excludes hidden columns', () => {
    const wrapper = mountComp({
      hiddenColumns: ['due_by', 'assigned_to', 'requesterId'],
    })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('due_by')
    expect(keys).not.toContain('assigned_to')
    expect(keys).not.toContain('requesterId')
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
  })

  it('stickActionFor adds item.id to actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 5 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).toContain(5)
  })

  it('unStickActionFor removes item.id from actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [5, 10]
    state.unStickActionFor({ id: 5 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).not.toContain(5)
    expect(state.actionSticked).toContain(10)
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleBulkUpdateErrors(['Error 1', 'Error 2'])
    await wrapper.vm.$nextTick()
    expect(state.bulkUpdateErrors).toHaveLength(2)
  })

  it('fetchTicketFn returns empty when searchable and no search selected', async () => {
    const wrapper = mountComp({ searchable: true })
    const state = wrapper.vm.$.setupState
    state.currentSelectedSearch = null
    const result = await state.fetchTicketFn(10, 0)
    expect(result.items).toHaveLength(0)
    expect(mockSearchTicketsApi).not.toHaveBeenCalled()
  })

  it('fetchTicketFn calls searchTicketsApi when fetchFn is not provided', async () => {
    const wrapper = mountComp({ searchable: false })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchTicketsApi).toHaveBeenCalled()
  })

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockSearchTicketsApi).not.toHaveBeenCalled()
  })
})

describe('TicketList slots', () => {
  const item = {
    id: 7,
    name: 'REQ-7',
    subject: 'Printer down',
    requesterId: 3,
    requesterData: { name: 'Jane', email: 'jane@x.com' },
    technicianId: 4,
    statusId: 1,
    priorityId: 2,
    dueBy: 1000,
  }
  const SlotCrud = {
    name: 'FlotoCrudContainer',
    props: ['columns'],
    template: `<div>
      <slot name="add-controls" :refreshList="() => {}" />
      <slot name="before-list" />
      <slot name="bulk-actions" :selected="[]" />
      <slot name="form" />
      <div class="subject"><slot name="subject" :item="item" /></div>
      <slot name="requesterId" :item="item" />
      <slot name="assigned_to" :item="item" />
      <slot name="status" :item="item" />
      <slot name="priority" :item="item" />
      <slot name="due_by" :item="item" />
      <div class="actions"><slot name="actions" :item="item" /></div>
      <slot :items="[item]" />
    </div>`,
    data: () => ({ item }),
  }
  const mountSlots = (props = {}, slots = {}) =>
    mount(TicketList, {
      props: { moduleName: 'request', ...props },
      slots,
      global: {
        stubs: {
          FlotoCrudContainer: SlotCrud,
          FlotoSearchSelector: { name: 'FlotoSearchSelector', template: '<div />' },
          FlotoSearchBar: { name: 'FlotoSearchBar', template: '<div />' },
          FlotoUserDrawer: { name: 'FlotoUserDrawer', props: ['userId'], template: '<div />' },
          FlotoTechnicianPicker: { name: 'FlotoTechnicianPicker', template: '<div />' },
          FlotoStatusPicker: { name: 'FlotoStatusPicker', template: '<div />' },
          FlotoPriorityPicker: { name: 'FlotoPriorityPicker', template: '<div />' },
          FlotoDueDatePicker: { name: 'FlotoDueDatePicker', template: '<div />' },
          MAlert: { name: 'MAlert', template: '<div><slot /><slot name="close-btn" /></div>' },
          MIcon: { name: 'MIcon', template: '<i @click="$emit(\'click\')" />' },
          BulkActions: {
            name: 'BulkActions',
            template: '<div class="bulk" @click="$emit(\'bulk-update-error\', [1])" />',
          },
          BulkUpdateErrorDrawer: { name: 'BulkUpdateErrorDrawer', template: '<div><slot /></div>' },
        },
      },
    })

  it('renders row cells and passes item data to children', () => {
    const wrapper = mountSlots({ hiddenColumns: [], hasActions: true, searchable: true })
    expect(wrapper.find('.resource-list-title').text()).toBe('Printer down')
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(3)
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoDueDatePicker' }).exists()).toBe(true)
  })

  it('sticky action class and action slot propagate stick callbacks', async () => {
    let slotProps
    const wrapper = mountSlots(
      { hasActions: true, hoverableActions: true },
      {
        action: (p) => {
          slotProps = p
          return 'act'
        },
      }
    )
    expect(wrapper.find('.actions td').classes()).toContain('hover-action-container')
    slotProps.stickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.actions td').classes()).toContain('sticky-action')
    slotProps.unstickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.actions td').classes()).not.toContain('sticky-action')
  })

  it('shows bulk update error alert and clears it via close icon', async () => {
    const wrapper = mountSlots({ searchable: true, allowBulkAction: true })
    await wrapper.find('.bulk').trigger('click')
    expect(wrapper.findComponent({ name: 'MAlert' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'BulkUpdateErrorDrawer' }).exists()).toBe(true)
    const icons = wrapper.findAllComponents({ name: 'MIcon' })
    await icons[icons.length - 1].vm.$emit('click')
    expect(wrapper.findComponent({ name: 'MAlert' }).exists()).toBe(false)
  })

  it('updates the selected search from the search selector', async () => {
    const wrapper = mountSlots({ searchable: true })
    wrapper
      .findComponent({ name: 'FlotoSearchSelector' })
      .vm.$emit('change', { systemName: 'spam', qualifications: [] })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentSelectedSearch.systemName).toBe('spam')
  })

  it('excludeItemsById adds a not_in qualification to the criteria', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [] })
    const wrapper = mountSlots({ fetchFn, excludeItemsById: [1, 2] })
    await wrapper.vm.$.setupState.fetchTicketFn(10, 0)
    const criteria = fetchFn.mock.calls[0][1]
    expect(criteria.quals).toHaveLength(1)
    expect(criteria.quals[0].value).toEqual([1, 2])
  })

  it('refresh delegates to the list ref', () => {
    const refresh = vi.fn()
    const wrapper = mountSlots()
    wrapper.vm.$.setupState.list = { refresh }
    wrapper.vm.$.exposed.refresh()
    expect(refresh).toHaveBeenCalled()
  })
})
