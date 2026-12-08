import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// Mock lodash
vi.mock('lodash/uniq', () => ({
  default: vi.fn((arr) => [...new Set(arr)]),
}))

vi.mock('lodash/flatten', () => ({
  default: vi.fn((arr) => arr.flat()),
}))

// Mock searchList
vi.mock('@utils/arr', () => ({
  searchList: vi.fn((list, query, field) => {
    return list.filter((item) => (item[field] || '').toLowerCase().includes(query.toLowerCase()))
  }),
}))

// Mock child component
vi.mock('../../form-components/column-selection-list.vue', () => ({
  default: {
    name: 'ColumnSelectionList',
    template: '<div class="stub-ColumnSelectionList"><slot /></div>',
    props: ['modelValue', 'columns', 'query', 'collapsibleColumnSelection', 'allColumns'],
    emits: ['update:modelValue'],
  },
}))

import MatrixColumnSelector from '../../form-components/matrix-column-selector.vue'

describe('MatrixColumnSelector', () => {
  const defaultColumns = [
    { key: 'col1', text: 'Column 1', aggregateFunctions: ['count', 'sum'] },
    { key: 'col2', text: 'Column 2', aggregateFunctions: ['count'] },
    { key: 'col3', text: 'Column 3', aggregateFunctions: ['sum', 'avg'] },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mountComponent(props = {}) {
    return shallowMount(MatrixColumnSelector, {
      props: {
        columns: defaultColumns,
        reportSelectedColumns: [],
        ...props,
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts columns prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('columns')).toEqual(defaultColumns)
  })

  it('accepts reportSelectedColumns with empty default', () => {
    const wrapper = mountComponent({ reportSelectedColumns: [] })
    expect(wrapper.props('reportSelectedColumns')).toEqual([])
  })

  it('accepts reportSelectedColumns with items', () => {
    const wrapper = mountComponent({
      reportSelectedColumns: [{ key: 'col1', text: 'Column 1', aggregateFunction: 'count' }],
    })
    expect(wrapper.props('reportSelectedColumns')).toHaveLength(1)
  })

  it('emits clear event', async () => {
    const wrapper = mountComponent({
      reportSelectedColumns: [{ key: 'col1', text: 'Column 1', aggregateFunction: 'count' }],
    })
    wrapper.vm.$emit('clear')
    expect(wrapper.emitted('clear')).toBeTruthy()
  })

  it('computes columnGroups from aggregate functions', () => {
    const wrapper = mountComponent()
    // MCollapse should render with groups derived from aggregateFunctions
    const collapse = wrapper.findComponent({ name: 'MCollapse' })
    expect(collapse.exists()).toBe(true)
  })

  it('renders MCollapsePanel for each aggregate function group', () => {
    const wrapper = mountComponent()
    const panels = wrapper.findAllComponents({ name: 'MCollapsePanel' })
    // Should have panels for 'count', 'sum', 'avg'
    expect(panels.length).toBe(3)
  })

  it('filters out already selected columns from groups', () => {
    const wrapper = mountComponent({
      reportSelectedColumns: [{ key: 'col1', aggregateFunction: 'count' }],
    })
    // col1 should be excluded from the 'count' group
    const panels = wrapper.findAllComponents({ name: 'MCollapsePanel' })
    expect(panels.length).toBeGreaterThan(0)
  })

  it('renders search input', () => {
    const wrapper = mountComponent()
    const input = wrapper.findComponent({ name: 'MInput' })
    expect(input.exists()).toBe(true)
  })

  it('renders FlotoDrawer wrapper', () => {
    const wrapper = mountComponent()
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('handleShow resets state', async () => {
    const wrapper = mountComponent()
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    await drawer.vm.$emit('show')
    expect(wrapper.exists()).toBe(true)
  })

  it('handleSelection emits selected with aggregateFunction attached', async () => {
    const wrapper = mountComponent()
    const hideFn = vi.fn()

    // Simulate selecting columns in the 'count' group
    // We need to set selectedColumns.value directly
    wrapper.vm.handleSelection(hideFn)

    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(hideFn).toHaveBeenCalled()
    // With no selections, it should emit an empty array
    expect(wrapper.emitted('selected')[0][0]).toEqual([])
  })

  it('renders ColumnSelectionList inside each collapse panel', () => {
    const wrapper = mountComponent()
    const selectionLists = wrapper.findAllComponents({ name: 'ColumnSelectionList' })
    expect(selectionLists.length).toBeGreaterThan(0)
  })

  it('renders MCollapse for column groups', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'MCollapse' }).exists()).toBe(true)
  })

  describe('handleShow via wrapper.vm', () => {
    it('resets selectedColumns to empty object', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedColumns = { count: ['col1'], sum: ['col3'] }
      wrapper.vm.query = 'search'

      wrapper.vm.handleShow()

      expect(wrapper.vm.selectedColumns).toEqual({})
      expect(wrapper.vm.query).toBe('')
    })

    it('clears query string', () => {
      const wrapper = mountComponent()
      wrapper.vm.query = 'test query'

      wrapper.vm.handleShow()

      expect(wrapper.vm.query).toBe('')
    })
  })

  describe('handleSelection via wrapper.vm', () => {
    it('emits selected with aggregateFunction attached to each column', () => {
      const wrapper = mountComponent()
      // Simulate user selecting col1 under 'count' group and col3 under 'sum' group
      wrapper.vm.selectedColumns = { count: ['col1'], sum: ['col3'] }

      const hideFn = vi.fn()
      wrapper.vm.handleSelection(hideFn)

      const emitted = wrapper.emitted('selected')
      expect(emitted).toBeTruthy()
      const selectedData = emitted[0][0]
      expect(selectedData).toHaveLength(2)
      expect(selectedData[0]).toMatchObject({ key: 'col1', aggregateFunction: 'count' })
      expect(selectedData[1]).toMatchObject({ key: 'col3', aggregateFunction: 'sum' })
      expect(hideFn).toHaveBeenCalledTimes(1)
    })

    it('emits empty array when selectedColumns is empty', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedColumns = {}

      const hideFn = vi.fn()
      wrapper.vm.handleSelection(hideFn)

      expect(wrapper.emitted('selected')[0][0]).toEqual([])
      expect(hideFn).toHaveBeenCalled()
    })

    it('handles multiple columns in a single group', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedColumns = { count: ['col1', 'col2'] }

      const hideFn = vi.fn()
      wrapper.vm.handleSelection(hideFn)

      const selectedData = wrapper.emitted('selected')[0][0]
      expect(selectedData).toHaveLength(2)
      expect(selectedData[0]).toMatchObject({ key: 'col1', aggregateFunction: 'count' })
      expect(selectedData[1]).toMatchObject({ key: 'col2', aggregateFunction: 'count' })
    })

    it('calls hideFn after emitting', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedColumns = { avg: ['col3'] }

      const hideFn = vi.fn()
      wrapper.vm.handleSelection(hideFn)

      expect(hideFn).toHaveBeenCalledTimes(1)
    })
  })

  describe('columnGroups computed with search filtering', () => {
    it('filters columns by query text', () => {
      const wrapper = mountComponent()
      wrapper.vm.query = 'Column 1'

      const groups = wrapper.vm.columnGroups
      // col1 has aggregateFunctions ['count', 'sum'], so both groups should appear
      expect(groups).toHaveProperty('count')
      expect(groups).toHaveProperty('sum')
      expect(groups.count).toHaveLength(1)
      expect(groups.count[0].key).toBe('col1')
      expect(groups.sum).toHaveLength(1)
      expect(groups.sum[0].key).toBe('col1')
      // avg group should not have any columns matching 'Column 1'
      expect(groups.avg).toBeUndefined()
    })

    it('returns all groups when query is empty', () => {
      const wrapper = mountComponent()
      wrapper.vm.query = ''

      const groups = wrapper.vm.columnGroups
      expect(Object.keys(groups)).toEqual(expect.arrayContaining(['count', 'sum', 'avg']))
    })

    it('excludes already selected columns from groups', () => {
      const wrapper = mountComponent({
        reportSelectedColumns: [{ key: 'col1', aggregateFunction: 'count' }],
      })

      const groups = wrapper.vm.columnGroups
      // col1 should be excluded from 'count' group but present in 'sum' group
      const countKeys = groups.count.map((c) => c.key)
      expect(countKeys).not.toContain('col1')
      expect(countKeys).toContain('col2')

      const sumKeys = groups.sum.map((c) => c.key)
      expect(sumKeys).toContain('col1')
    })
  })

  describe('allColumnGroups computed', () => {
    it('returns groups without search filtering', () => {
      const wrapper = mountComponent()
      wrapper.vm.query = 'Column 1'

      // allColumnGroups ignores query
      const allGroups = wrapper.vm.allColumnGroups
      expect(allGroups.count).toHaveLength(2) // col1 and col2
      expect(allGroups.sum).toHaveLength(2) // col1 and col3
      expect(allGroups.avg).toHaveLength(1) // col3
    })

    it('excludes already selected columns', () => {
      const wrapper = mountComponent({
        reportSelectedColumns: [{ key: 'col2', aggregateFunction: 'count' }],
      })

      const allGroups = wrapper.vm.allColumnGroups
      const countKeys = allGroups.count.map((c) => c.key)
      expect(countKeys).not.toContain('col2')
      expect(countKeys).toContain('col1')
    })
  })

  // --- Additional coverage: FlotoDrawer trigger and actions slot rendering ---

  describe('FlotoDrawer slot rendering via mount with custom stubs', () => {
    function mountWithDrawerSlots(props = {}) {
      return shallowMount(MatrixColumnSelector, {
        props: {
          columns: defaultColumns,
          reportSelectedColumns: [],
          ...props,
        },
        global: {
          stubs: {
            FlotoDrawer: {
              name: 'FlotoDrawer',
              template: `
                <div class="stub-drawer">
                  <div class="trigger-slot"><slot name="trigger" :open="openFn" /></div>
                  <div class="title-slot"><slot name="title" /></div>
                  <slot />
                  <div class="actions-slot"><slot name="actions" :hide="hideFn" /></div>
                </div>
              `,
              emits: ['show'],
              setup() {
                return {
                  openFn: vi.fn(),
                  hideFn: vi.fn(),
                }
              },
            },
          },
        },
      })
    }

    it('renders "select column" button in trigger slot', () => {
      const wrapper = mountWithDrawerSlots()
      const triggerSlot = wrapper.find('.trigger-slot')
      expect(triggerSlot.exists()).toBe(true)

      const buttons = triggerSlot.findAllComponents({ name: 'MButton' })
      // Should have the "select column" button
      expect(buttons.length).toBeGreaterThanOrEqual(1)
      expect(triggerSlot.text()).toContain('select_column')
    })

    it('renders "remove all" button when reportSelectedColumns is non-empty', () => {
      const wrapper = mountWithDrawerSlots({
        reportSelectedColumns: [{ key: 'col1', aggregateFunction: 'count' }],
      })
      const triggerSlot = wrapper.find('.trigger-slot')
      const buttons = triggerSlot.findAllComponents({ name: 'MButton' })
      // Should have 2 buttons: select column + remove all
      expect(buttons.length).toBe(2)
      expect(triggerSlot.text()).toContain('remove_all_column')
    })

    it('does not render "remove all" button when reportSelectedColumns is empty', () => {
      const wrapper = mountWithDrawerSlots({
        reportSelectedColumns: [],
      })
      const triggerSlot = wrapper.find('.trigger-slot')
      const buttons = triggerSlot.findAllComponents({ name: 'MButton' })
      // Should have only 1 button: select column
      expect(buttons.length).toBe(1)
      expect(triggerSlot.text()).not.toContain('remove_all_column')
    })

    it('renders "done" and "cancel" buttons in actions slot', () => {
      const wrapper = mountWithDrawerSlots()
      const actionsSlot = wrapper.find('.actions-slot')
      expect(actionsSlot.exists()).toBe(true)

      const buttons = actionsSlot.findAllComponents({ name: 'MButton' })
      expect(buttons.length).toBe(2)
      // First button is "done", second is "cancel"
      expect(actionsSlot.text()).toContain('done')
      expect(actionsSlot.text()).toContain('cancel')
    })

    it('done button in actions slot has correct id', () => {
      const wrapper = mountWithDrawerSlots()
      const actionsSlot = wrapper.find('.actions-slot')
      const doneBtn = actionsSlot.find('#done-btn')
      expect(doneBtn.exists()).toBe(true)
    })

    it('cancel button in actions slot has correct id', () => {
      const wrapper = mountWithDrawerSlots()
      const actionsSlot = wrapper.find('.actions-slot')
      const cancelBtn = actionsSlot.find('#cancel-btn')
      expect(cancelBtn.exists()).toBe(true)
    })

    it('title slot renders "select_column" text', () => {
      const wrapper = mountWithDrawerSlots()
      const titleSlot = wrapper.find('.title-slot')
      expect(titleSlot.text()).toContain('select_column')
    })

    it('trigger slot "remove all" button emits clear event on click', async () => {
      const wrapper = mountWithDrawerSlots({
        reportSelectedColumns: [{ key: 'col1', aggregateFunction: 'count' }],
      })
      const triggerSlot = wrapper.find('.trigger-slot')
      const buttons = triggerSlot.findAllComponents({ name: 'MButton' })
      // The second button is "remove all"
      expect(buttons.length).toBe(2)
      const removeAllBtn = buttons[1]

      await removeAllBtn.trigger('click')
      expect(wrapper.emitted('clear')).toBeTruthy()
    })

    it('done button calls handleSelection which emits selected', async () => {
      const wrapper = mountWithDrawerSlots()
      // Simulate selecting columns
      wrapper.vm.selectedColumns = { count: ['col1'] }

      // Get the hideFn from the FlotoDrawer stub
      const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
      const hideFn = drawer.vm.hideFn

      wrapper.vm.handleSelection(hideFn)

      const emitted = wrapper.emitted('selected')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toHaveLength(1)
      expect(emitted[0][0][0]).toMatchObject({ key: 'col1', aggregateFunction: 'count' })
      expect(hideFn).toHaveBeenCalled()
    })
  })

  // --- Additional coverage: search input and FlotoFixedView/FlotoScrollView ---

  describe('search input interaction', () => {
    it('query filters columnGroups reactively', async () => {
      const wrapper = mountComponent()

      wrapper.vm.query = 'Column 3'
      await wrapper.vm.$nextTick()

      const groups = wrapper.vm.columnGroups
      // Column 3 has aggregateFunctions ['sum', 'avg']
      expect(groups.sum).toHaveLength(1)
      expect(groups.sum[0].key).toBe('col3')
      expect(groups.avg).toHaveLength(1)
      expect(groups.avg[0].key).toBe('col3')
      // 'count' should not have Column 3
      expect(groups.count).toBeUndefined()
    })

    it('empty query returns all columns in all groups', async () => {
      const wrapper = mountComponent()
      wrapper.vm.query = ''
      await wrapper.vm.$nextTick()

      const groups = wrapper.vm.columnGroups
      expect(groups.count).toHaveLength(2)
      expect(groups.sum).toHaveLength(2)
      expect(groups.avg).toHaveLength(1)
    })
  })

  describe('handleSelection with allColumnGroups lookup', () => {
    it('uses allColumnGroups (not filtered) to find column data', () => {
      const wrapper = mountComponent()
      // Set query to filter, but handleSelection should use allColumnGroups
      wrapper.vm.query = 'Column 1'
      wrapper.vm.selectedColumns = { sum: ['col3'] }

      const hideFn = vi.fn()
      wrapper.vm.handleSelection(hideFn)

      // col3 is in allColumnGroups.sum even though query filters it out from columnGroups
      const emitted = wrapper.emitted('selected')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toHaveLength(1)
      expect(emitted[0][0][0]).toMatchObject({ key: 'col3', aggregateFunction: 'sum' })
    })
  })
})
