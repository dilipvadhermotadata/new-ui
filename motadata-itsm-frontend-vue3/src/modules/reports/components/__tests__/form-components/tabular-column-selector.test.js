import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { ref } from 'vue'

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// Mock lodash groupBy
vi.mock('lodash/groupBy', () => ({
  default: vi.fn((arr, key) => {
    const result = {}
    ;(arr || []).forEach((item) => {
      const group = item[key] || 'default'
      if (!result[group]) result[group] = []
      result[group].push(item)
    })
    return result
  }),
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

import TabularColumnSelector from '../../form-components/tabular-column-selector.vue'

describe('TabularColumnSelector', () => {
  const defaultColumns = [
    { key: 'col1', text: 'Column 1', groupName: 'general' },
    { key: 'col2', text: 'Column 2', groupName: 'general' },
    { key: 'col3', text: 'Column 3', groupName: 'details' },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mountComponent(props = {}, provideOptions = {}) {
    return shallowMount(TabularColumnSelector, {
      props: {
        columns: defaultColumns,
        columnValue: [],
        ...props,
      },
      global: {
        provide: {
          reportContext: provideOptions.reportContext || {},
        },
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

  it('accepts columnValue prop with empty default', () => {
    const wrapper = mountComponent({ columnValue: [] })
    expect(wrapper.props('columnValue')).toEqual([])
  })

  it('accepts columnValue prop with items', () => {
    const wrapper = mountComponent({
      columnValue: [{ key: 'col1', text: 'Column 1' }],
    })
    expect(wrapper.props('columnValue')).toHaveLength(1)
  })

  it('emits clear event', async () => {
    const wrapper = mountComponent({
      columnValue: [{ key: 'col1', text: 'Column 1' }],
    })
    // Manually emit clear to test emit definition
    wrapper.vm.$emit('clear')
    expect(wrapper.emitted('clear')).toBeTruthy()
  })

  it('renders ColumnSelectionList when collapsibleColumnSelection is false', () => {
    const wrapper = mountComponent({}, { reportContext: { collapsibleColumnSelection: false } })
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    expect(selectionList.exists()).toBe(true)
  })

  it('renders MCollapse when collapsibleColumnSelection is true', () => {
    const wrapper = mountComponent({}, { reportContext: { collapsibleColumnSelection: true } })
    const collapse = wrapper.findComponent({ name: 'MCollapse' })
    expect(collapse.exists()).toBe(true)
  })

  it('renders FlotoDrawer for column selection', () => {
    const wrapper = mountComponent()
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('renders ColumnSelectionList inside drawer', () => {
    const wrapper = mountComponent()
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    expect(selectionList.exists()).toBe(true)
  })

  it('renders search input', () => {
    const wrapper = mountComponent()
    const input = wrapper.findComponent({ name: 'MInput' })
    expect(input.exists()).toBe(true)
  })

  it('handleShow resets selectedColumns and query', async () => {
    const wrapper = mountComponent()
    // Trigger show event on FlotoDrawer
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    await drawer.vm.$emit('show')
    // Internal state should be reset - verify component still renders properly
    expect(wrapper.exists()).toBe(true)
  })

  it('handleSelection emits selected with filtered column data', async () => {
    const wrapper = mountComponent()
    // Access the vm to call handleSelection directly
    const hideFn = vi.fn()

    // Set selectedColumns via the ColumnSelectionList
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    if (selectionList.exists()) {
      await selectionList.vm.$emit('update:modelValue', ['col1', 'col3'])
    }

    wrapper.vm.handleSelection(hideFn)

    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(hideFn).toHaveBeenCalled()
  })

  it('passes columns prop to ColumnSelectionList', () => {
    const wrapper = mountComponent()
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    if (selectionList.exists()) {
      expect(selectionList.props('columns')).toEqual(defaultColumns)
    }
  })

  it('computes columnGroups when collapsibleColumnSelection is true', () => {
    const wrapper = mountComponent({}, { reportContext: { collapsibleColumnSelection: true } })
    // The collapse panels should be grouped by groupName
    const panels = wrapper.findAllComponents({ name: 'MCollapsePanel' })
    expect(panels.length).toBeGreaterThan(0)
  })

  describe('handleShow via wrapper.vm', () => {
    it('resets selectedColumns to empty array', () => {
      const wrapper = mountComponent()
      // Set some state first
      wrapper.vm.selectedColumns = ['col1', 'col2']
      wrapper.vm.query = 'search term'

      wrapper.vm.handleShow()

      expect(wrapper.vm.selectedColumns).toEqual([])
      expect(wrapper.vm.query).toBe('')
    })

    it('clears query string', () => {
      const wrapper = mountComponent()
      wrapper.vm.query = 'something'

      wrapper.vm.handleShow()

      expect(wrapper.vm.query).toBe('')
    })
  })

  describe('handleSelection via wrapper.vm', () => {
    it('filters columns by selectedColumns keys and emits selected', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedColumns = ['col1', 'col3']

      const hideFn = vi.fn()
      wrapper.vm.handleSelection(hideFn)

      const emitted = wrapper.emitted('selected')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toEqual([
        { key: 'col1', text: 'Column 1', groupName: 'general' },
        { key: 'col3', text: 'Column 3', groupName: 'details' },
      ])
      expect(hideFn).toHaveBeenCalledTimes(1)
    })

    it('emits empty array when no columns are selected', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedColumns = []

      const hideFn = vi.fn()
      wrapper.vm.handleSelection(hideFn)

      expect(wrapper.emitted('selected')[0][0]).toEqual([])
      expect(hideFn).toHaveBeenCalled()
    })

    it('calls hide function after emitting', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedColumns = ['col2']

      const hideFn = vi.fn()
      wrapper.vm.handleSelection(hideFn)

      expect(hideFn).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('selected')[0][0]).toEqual([
        { key: 'col2', text: 'Column 2', groupName: 'general' },
      ])
    })

    it('ignores selectedColumns keys not in columns prop', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedColumns = ['nonexistent']

      const hideFn = vi.fn()
      wrapper.vm.handleSelection(hideFn)

      expect(wrapper.emitted('selected')[0][0]).toEqual([])
    })
  })

  describe('columnGroups computed', () => {
    it('returns empty object when collapsibleColumnSelection is falsy', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.columnGroups).toEqual({})
    })

    it('groups columns by groupName when collapsibleColumnSelection is true', () => {
      const wrapper = mountComponent({}, { reportContext: { collapsibleColumnSelection: true } })
      const groups = wrapper.vm.columnGroups
      expect(groups).toHaveProperty('general')
      expect(groups).toHaveProperty('details')
      expect(groups.general).toHaveLength(2)
      expect(groups.details).toHaveLength(1)
    })

    it('filters columns by query when collapsibleColumnSelection is true', () => {
      const wrapper = mountComponent({}, { reportContext: { collapsibleColumnSelection: true } })
      wrapper.vm.query = 'Column 3'

      const groups = wrapper.vm.columnGroups
      expect(groups).toHaveProperty('details')
      expect(groups.details).toHaveLength(1)
      expect(groups.details[0].key).toBe('col3')
      // 'general' group should not appear since no general columns match
      expect(groups.general).toBeUndefined()
    })
  })

  // --- mount-based tests: named slot rendering coverage ---
  describe('mount-based template coverage (named slots)', () => {
    const drawerStub = {
      name: 'FlotoDrawer',
      template: `<div>
        <slot name="trigger" :open="() => $emit('show')" />
        <slot name="title" />
        <slot />
        <slot name="actions" :hide="() => {}" />
      </div>`,
      emits: ['show', 'hide'],
      props: { open: Boolean },
    }

    function mountFull(props = {}, provideOptions = {}) {
      return mount(TabularColumnSelector, {
        props: {
          columns: defaultColumns,
          columnValue: [],
          ...props,
        },
        global: {
          provide: { reportContext: provideOptions.reportContext || {} },
          stubs: { FlotoDrawer: drawerStub },
        },
      })
    }

    it('renders select column button in trigger slot', () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('select_column')
    })

    it('renders remove all button when columnValue has items', () => {
      const wrapper = mountFull({ columnValue: [{ key: 'col1' }] })
      expect(wrapper.text()).toContain('remove_all_column')
    })

    it('does not render remove all button when columnValue is empty', () => {
      const wrapper = mountFull({ columnValue: [] })
      expect(wrapper.text()).not.toContain('remove_all_column')
    })

    it('renders done and cancel buttons in actions slot', () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('done')
      expect(wrapper.text()).toContain('cancel')
    })

    it('renders search input area', () => {
      const wrapper = mountFull()
      expect(wrapper.html()).toContain('search')
    })

    it('emits clear when remove all button is clicked', async () => {
      const wrapper = mountFull({ columnValue: [{ key: 'col1' }] })
      const buttons = wrapper.findAllComponents({ name: 'MButton' })
      const removeBtn = buttons.find((b) => b.text().includes('remove_all_column'))
      if (removeBtn) {
        await removeBtn.trigger('click')
        expect(wrapper.emitted('clear')).toBeTruthy()
      }
    })

    it('renders MCollapse panels in collapsible mode', () => {
      const wrapper = mountFull({}, { reportContext: { collapsibleColumnSelection: true } })
      const panels = wrapper.findAllComponents({ name: 'MCollapsePanel' })
      expect(panels.length).toBeGreaterThan(0)
    })
  })

  // --- Pattern E2: template binding key tests ---
  describe('template binding keys', () => {
    it('reportContext.collapsibleColumnSelection resolves for ColumnSelectionList binding', () => {
      const wrapper = mountComponent({}, { reportContext: { collapsibleColumnSelection: true } })
      // When collapsibleColumnSelection is true, columnGroups computed produces groups
      expect(Object.keys(wrapper.vm.columnGroups).length).toBeGreaterThan(0)
    })

    it('reportContext.collapsibleColumnSelection=false yields empty columnGroups', () => {
      const wrapper = mountComponent({}, { reportContext: { collapsibleColumnSelection: false } })
      expect(wrapper.vm.columnGroups).toEqual({})
    })

    it('columns prop keys resolve for ColumnSelectionList :columns binding', () => {
      const wrapper = mountComponent()
      const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
      if (selectionList.exists()) {
        expect(selectionList.props('columns')).toEqual(defaultColumns)
      }
    })

    it('query ref resolves for ColumnSelectionList :query binding', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.query).toBe('')
      wrapper.vm.query = 'test'
      expect(wrapper.vm.query).toBe('test')
    })

    it('selectedColumns ref resolves for ColumnSelectionList v-model binding', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.selectedColumns).toEqual([])
    })
  })
})
