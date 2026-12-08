import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// Covers the drawer's trigger/actions slots and the column-group rendering,
// which remaining-components.test.js does not exercise.

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/utils/arr', () => ({
  searchList: (list, query, key) =>
    list.filter((i) => (i[key] || '').toLowerCase().includes(query.toLowerCase())),
}))
vi.mock('@/modules/reports/components/form-components/column-selection-list.vue', () => ({
  default: {
    name: 'ColumnSelectionList',
    props: ['modelValue', 'columns', 'query', 'allColumns', 'collapsibleColumnSelection'],
    emits: ['update:modelValue'],
    template: '<div class="column-selection-list" />',
  },
}))

import AddAttributeDrawer from '../add-attribute-drawer.vue'

const COLUMNS = [
  { key: 'cpu', text: 'CPU', groupName: 'hardware' },
  { key: 'ram', text: 'RAM', groupName: 'hardware' },
  { key: 'osName', text: 'OS Name', groupName: 'software' },
]

const drawerHide = vi.fn()

const stubs = {
  FlotoDrawerForm: {
    name: 'FlotoDrawerForm',
    emits: ['cancel', 'submit', 'show'],
    methods: { hide: drawerHide },
    template:
      '<div class="drawer"><slot name="trigger" :open="() => {}" /><slot name="header" /><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" /></div>',
  },
  FlotoContentLoader: { name: 'FlotoContentLoader', template: '<div><slot /></div>' },
  FlotoFixedView: { name: 'FlotoFixedView', template: '<div><slot /></div>' },
  FlotoScrollView: { name: 'FlotoScrollView', template: '<div><slot /></div>' },
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  MInput: {
    name: 'MInput',
    props: ['modelValue', 'placeholder'],
    emits: ['update:modelValue'],
    template: '<div class="search-input"><slot name="prefix" /></div>',
  },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
  MCheckbox: {
    name: 'MCheckbox',
    props: ['checked'],
    emits: ['change'],
    template: '<label class="select-all"><slot /></label>',
  },
  MCollapse: {
    name: 'MCollapse',
    props: ['accordion', 'defaultActiveKey'],
    template: '<div class="collapse"><slot /></div>',
  },
  MCollapsePanel: {
    name: 'MCollapsePanel',
    props: ['header'],
    template:
      '<div class="collapse-panel"><span class="panel-header">{{ header }}</span><slot /></div>',
  },
  MButton: {
    name: 'MButton',
    props: ['loading', 'variant'],
    template: '<button><slot /></button>',
  },
}

const mountDrawer = (props = {}, slots = {}) =>
  mount(AddAttributeDrawer, {
    props: { availableColumns: COLUMNS, ...props },
    slots,
    global: { stubs },
  })

const state = (wrapper) => wrapper.vm.$.setupState

beforeEach(() => vi.clearAllMocks())

describe('AddAttributeDrawer — shell', () => {
  it('renders a placeholder trigger when the parent supplies none', () => {
    expect(mountDrawer().find('.drawer').exists()).toBe(true)
  })

  it('renders a parent-supplied trigger', () => {
    const wrapper = mountDrawer({}, { trigger: '<button class="my-trigger">open</button>' })
    expect(wrapper.find('.my-trigger').exists()).toBe(true)
  })

  it('titles the drawer', () => {
    expect(mountDrawer().text()).toContain('add_attribute')
  })

  it('renders the add and cancel actions', () => {
    const wrapper = mountDrawer()
    expect(wrapper.find('#add-btn').exists()).toBe(true)
    expect(wrapper.find('#cancel-btn').exists()).toBe(true)
  })

  it('shows the add button busy while processing', async () => {
    const wrapper = mountDrawer()
    expect(wrapper.findAllComponents({ name: 'MButton' })[0].props('loading')).toBe(false)
    state(wrapper).processing = true
    await nextTick()
    expect(wrapper.findAllComponents({ name: 'MButton' })[0].props('loading')).toBe(true)
  })
})

describe('AddAttributeDrawer — column groups', () => {
  it('groups the columns behind collapsible panels by default', () => {
    const wrapper = mountDrawer()
    expect(wrapper.findAll('.collapse-panel')).toHaveLength(2)
    expect(wrapper.text()).toContain('hardware')
    expect(wrapper.text()).toContain('software')
  })

  it('opens the first group by default', () => {
    const wrapper = mountDrawer()
    expect(wrapper.findComponent({ name: 'MCollapse' }).props('defaultActiveKey')).toBe('hardware')
  })

  it('renders one flat list when grouping is turned off', () => {
    const wrapper = mountDrawer({ collapsibleColumnSelection: false })
    expect(wrapper.find('.collapse').exists()).toBe(false)
    expect(wrapper.findAllComponents({ name: 'ColumnSelectionList' })).toHaveLength(1)
  })

  it('narrows the groups to the search query', async () => {
    const wrapper = mountDrawer()
    state(wrapper).query = 'os'
    await nextTick()
    expect(wrapper.findAll('.collapse-panel')).toHaveLength(1)
    expect(wrapper.text()).toContain('software')
  })

  it('hides the collapse entirely when the query matches nothing', async () => {
    const wrapper = mountDrawer()
    state(wrapper).query = 'nothing-matches'
    await nextTick()
    expect(wrapper.find('.collapse').exists()).toBe(false)
  })

  it('passes the query down to each group list', async () => {
    const wrapper = mountDrawer()
    state(wrapper).query = 'cpu'
    await nextTick()
    expect(wrapper.findComponent({ name: 'ColumnSelectionList' }).props('query')).toBe('cpu')
  })
})

describe('AddAttributeDrawer — field write-back', () => {
  it('records what is typed in the search box', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'ram')
    expect(state(wrapper).query).toBe('ram')
    expect(wrapper.findAll('.collapse-panel')).toHaveLength(1)
  })

  it('records a selection made inside a group list', async () => {
    const wrapper = mountDrawer()
    await wrapper
      .findComponent({ name: 'ColumnSelectionList' })
      .vm.$emit('update:modelValue', ['cpu'])
    expect(state(wrapper).data.columns).toEqual(['cpu'])
  })

  it('records a selection made in the flat list', async () => {
    const wrapper = mountDrawer({ collapsibleColumnSelection: false })
    await wrapper
      .findComponent({ name: 'ColumnSelectionList' })
      .vm.$emit('update:modelValue', ['ram'])
    expect(state(wrapper).data.columns).toEqual(['ram'])
  })
})

describe('AddAttributeDrawer — select all', () => {
  it('starts unchecked with nothing selected', () => {
    expect(mountDrawer().findComponent({ name: 'MCheckbox' }).props('checked')).toBe(false)
  })

  it('selects every column when checked', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change', true)
    expect(state(wrapper).data.columns).toEqual(['cpu', 'ram', 'osName'])
  })

  it('reads as checked once everything is selected', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change', true)
    await nextTick()
    expect(wrapper.findComponent({ name: 'MCheckbox' }).props('checked')).toBe(true)
  })

  it('clears the selection when unchecked', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change', true)
    await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change', false)
    expect(state(wrapper).data.columns).toEqual([])
  })
})

describe('AddAttributeDrawer — submit and cancel', () => {
  it('emits the full column objects for the selected keys', async () => {
    const wrapper = mountDrawer()
    state(wrapper).data = { columns: ['ram', 'osName'] }
    await wrapper.find('#add-btn').trigger('click')
    expect(wrapper.emitted('submit')[0][0]).toEqual([
      { key: 'ram', text: 'RAM', groupName: 'hardware' },
      { key: 'osName', text: 'OS Name', groupName: 'software' },
    ])
  })

  it('clears the search and closes the drawer on submit', async () => {
    const wrapper = mountDrawer()
    state(wrapper).query = 'cpu'
    await wrapper.find('#add-btn').trigger('click')
    expect(state(wrapper).query).toBe('')
    expect(drawerHide).toHaveBeenCalled()
  })

  it('emits an empty list when nothing is selected', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('#add-btn').trigger('click')
    expect(wrapper.emitted('submit')[0][0]).toEqual([])
  })

  it('discards the selection and the search on cancel', async () => {
    const wrapper = mountDrawer()
    state(wrapper).data = { columns: ['cpu'] }
    state(wrapper).query = 'cpu'
    await wrapper.find('#cancel-btn').trigger('click')
    expect(state(wrapper).data.columns).toEqual([])
    expect(state(wrapper).query).toBe('')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })
})

describe('AddAttributeDrawer — default selection', () => {
  it('preselects the default columns when the drawer opens', async () => {
    const wrapper = mountDrawer({ defaultSelectedColumns: ['cpu', 'osName'] })
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('show')
    expect(state(wrapper).data.columns).toEqual(['cpu', 'osName'])
  })

  it('ignores defaults that are not available columns', async () => {
    const wrapper = mountDrawer({ defaultSelectedColumns: ['cpu', 'ghost'] })
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('show')
    expect(state(wrapper).data.columns).toEqual(['cpu'])
  })

  it('re-applies the selection when the defaults change', async () => {
    const wrapper = mountDrawer({ defaultSelectedColumns: ['cpu'] })
    await wrapper.setProps({ defaultSelectedColumns: ['ram', 'osName'] })
    expect(state(wrapper).data.columns).toEqual(['ram', 'osName'])
  })

  it('selects nothing when there are no defaults', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('show')
    expect(state(wrapper).data.columns).toEqual([])
  })
})
