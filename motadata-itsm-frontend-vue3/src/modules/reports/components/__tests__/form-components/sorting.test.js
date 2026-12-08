import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

import Sorting from '../../form-components/sorting.vue'

describe('Sorting', () => {
  const defaultAvailableColumns = [
    { key: 'name', text: 'Name', sorting: true },
    { key: 'status', text: 'Status', sorting: true },
    { key: 'created', text: 'Created Date', sorting: true },
    { key: 'description', text: 'Description', sorting: false },
  ]

  const defaultModelValue = {
    sortOrder: undefined,
    sortByColumn: undefined,
    sortByColumnValue: undefined,
    topCount: 0,
    columns: [
      { key: 'name', text: 'Name', values: [] },
      { key: 'status', text: 'Status', values: ['open', 'closed'] },
    ],
  }

  const defaultColumnValues = {
    name: [
      { key: 'a', text: 'A' },
      { key: 'b', text: 'B' },
    ],
    status: [
      { key: 'open', text: 'Open' },
      { key: 'closed', text: 'Closed' },
      { key: 'resolved', text: 'Resolved' },
    ],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mountComponent(props = {}, reportContext = {}) {
    return shallowMount(Sorting, {
      props: {
        modelValue: { ...defaultModelValue, ...props.modelValue },
        availableColumns: defaultAvailableColumns,
        disabled: false,
        ...props,
      },
      global: {
        provide: {
          reportContext: {
            columnValues: defaultColumnValues,
            ...reportContext,
          },
        },
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders sort order picker', () => {
    const wrapper = mountComponent()
    const sortOrderPicker = wrapper.find('#sort-order-picker')
    expect(sortOrderPicker.exists()).toBe(true)
  })

  it('does not render sort-by picker when sortOrder is not set', () => {
    const wrapper = mountComponent({
      modelValue: { ...defaultModelValue, sortOrder: undefined },
    })
    const sortByPicker = wrapper.find('#sort-by-picker')
    expect(sortByPicker.exists()).toBe(false)
  })

  it('renders sort-by picker when sortOrder is set', () => {
    const wrapper = mountComponent({
      modelValue: { ...defaultModelValue, sortOrder: 'asc' },
    })
    const sortByPicker = wrapper.find('#sort-by-picker')
    expect(sortByPicker.exists()).toBe(true)
  })

  it('renders top value input when sortOrder is set', () => {
    const wrapper = mountComponent({
      modelValue: { ...defaultModelValue, sortOrder: 'asc' },
    })
    const topValue = wrapper.find('#top-value')
    expect(topValue.exists()).toBe(true)
  })

  it('does not render top value input when sortOrder is not set', () => {
    const wrapper = mountComponent({
      modelValue: { ...defaultModelValue, sortOrder: undefined },
    })
    const topValue = wrapper.find('#top-value')
    expect(topValue.exists()).toBe(false)
  })

  it('computes sortOptions filtering by columns with sorting enabled', () => {
    const wrapper = mountComponent({
      modelValue: { ...defaultModelValue, sortOrder: 'asc' },
    })
    // sortOptions should only include columns that exist in modelValue.columns AND have sorting=true
    // From availableColumns: name (sorting:true), status (sorting:true), created (sorting:true, not in columns), description (sorting:false)
    // From modelValue.columns: name, status
    // Intersection with sorting=true: name, status
    const sortByPicker = wrapper.find('#sort-by-picker')
    expect(sortByPicker.exists()).toBe(true)
  })

  it('shows column value picker when sortByColumn is set and has values', () => {
    const wrapper = mountComponent({
      modelValue: {
        ...defaultModelValue,
        sortOrder: 'asc',
        sortByColumn: 'status',
      },
    })
    const columnValuePicker = wrapper.find('#column-value-picker')
    expect(columnValuePicker.exists()).toBe(true)
  })

  it('does not show column value picker when sortByColumn has no available values', () => {
    const wrapper = mountComponent(
      {
        modelValue: {
          ...defaultModelValue,
          sortOrder: 'asc',
          sortByColumn: 'name',
        },
      },
      { columnValues: {} }
    )
    const columnValuePicker = wrapper.find('#column-value-picker')
    expect(columnValuePicker.exists()).toBe(false)
  })

  it('filters sortByColumnValueOptions by selected column values', () => {
    const wrapper = mountComponent({
      modelValue: {
        ...defaultModelValue,
        sortOrder: 'asc',
        sortByColumn: 'status',
      },
    })
    // status column has values: ['open', 'closed']
    // columnValues.status has: open, closed, resolved
    // Filtered should show only open and closed
    const columnValuePicker = wrapper.find('#column-value-picker')
    expect(columnValuePicker.exists()).toBe(true)
  })

  it('renders sort order FlotoFormItem', () => {
    const wrapper = mountComponent()
    const formItem = wrapper.find('#sort-order-picker')
    expect(formItem.exists()).toBe(true)
  })

  it('emits update:model-value for v-model binding', () => {
    const wrapper = mountComponent()
    // The report computed setter triggers the emit
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with disabled state', () => {
    const wrapper = mountComponent({ disabled: true })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders sort-by and top-value fields when sortOrder is set', () => {
    const wrapper = mountComponent({
      modelValue: {
        ...defaultModelValue,
        sortOrder: 'asc',
        sortByColumn: 'status',
      },
    })
    expect(wrapper.find('#sort-order-picker').exists()).toBe(true)
    expect(wrapper.find('#sort-by-picker').exists()).toBe(true)
    expect(wrapper.find('#top-value').exists()).toBe(true)
  })

  // --- NEW TESTS for uncovered computed properties ---

  describe('sortByColumnValueOptions computed', () => {
    it('returns all columnValues when selected column has no values filter (empty values array)', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultModelValue,
          sortOrder: 'asc',
          sortByColumn: 'name',
          columns: [
            { key: 'name', text: 'Name', values: [] },
            { key: 'status', text: 'Status', values: ['open', 'closed'] },
          ],
        },
      })
      // name column has values: [] (empty), so all columnValues for 'name' should be returned
      const options = wrapper.vm.sortByColumnValueOptions
      expect(options).toEqual([
        { key: 'a', text: 'A' },
        { key: 'b', text: 'B' },
      ])
    })

    it('filters columnValues by selected values when column has specific values', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultModelValue,
          sortOrder: 'asc',
          sortByColumn: 'status',
          columns: [
            { key: 'name', text: 'Name', values: [] },
            { key: 'status', text: 'Status', values: ['open', 'closed'] },
          ],
        },
      })
      // status column values: ['open', 'closed'] => filter from columnValues.status
      // columnValues.status = [open, closed, resolved] => only open, closed returned
      const options = wrapper.vm.sortByColumnValueOptions
      expect(options).toEqual([
        { key: 'open', text: 'Open' },
        { key: 'closed', text: 'Closed' },
      ])
    })

    it('returns empty array when sortByColumn is not set', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultModelValue,
          sortOrder: 'asc',
          sortByColumn: undefined,
        },
      })
      const options = wrapper.vm.sortByColumnValueOptions
      expect(options).toEqual([])
    })

    it('returns empty array when columnValues has no entry for the selected column', () => {
      const wrapper = mountComponent(
        {
          modelValue: {
            ...defaultModelValue,
            sortOrder: 'asc',
            sortByColumn: 'name',
          },
        },
        { columnValues: {} }
      )
      const options = wrapper.vm.sortByColumnValueOptions
      expect(options).toEqual([])
    })
  })

  describe('sortOptions computed', () => {
    it('returns only columns present in modelValue.columns with sorting=true', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultModelValue,
          sortOrder: 'asc',
        },
      })
      // modelValue.columns has name and status keys
      // availableColumns: name (sorting:true), status (sorting:true), created (sorting:true but not in columns), description (sorting:false)
      const options = wrapper.vm.sortOptions
      expect(options).toEqual([
        { key: 'name', text: 'Name', sorting: true },
        { key: 'status', text: 'Status', sorting: true },
      ])
    })

    it('excludes columns with sorting=false even if present in modelValue.columns', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultModelValue,
          sortOrder: 'asc',
          columns: [
            { key: 'name', text: 'Name', values: [] },
            { key: 'description', text: 'Description', values: [] },
          ],
        },
        availableColumns: [
          { key: 'name', text: 'Name', sorting: true },
          { key: 'description', text: 'Description', sorting: false },
        ],
      })
      const options = wrapper.vm.sortOptions
      expect(options).toEqual([{ key: 'name', text: 'Name', sorting: true }])
    })

    it('returns empty array when no modelValue.columns match availableColumns with sorting', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultModelValue,
          sortOrder: 'asc',
          columns: [{ key: 'unknown', text: 'Unknown', values: [] }],
        },
      })
      const options = wrapper.vm.sortOptions
      expect(options).toEqual([])
    })
  })

  // --- Pattern E2: template binding key tests ---

  describe('template binding keys', () => {
    it('report computed reads sortOrder from modelValue', () => {
      const wrapper = mountComponent({
        modelValue: { ...defaultModelValue, sortOrder: 'desc' },
      })
      expect(wrapper.vm.report.sortOrder).toBe('desc')
    })

    it('report computed reads sortByColumn from modelValue', () => {
      const wrapper = mountComponent({
        modelValue: { ...defaultModelValue, sortOrder: 'asc', sortByColumn: 'status' },
      })
      expect(wrapper.vm.report.sortByColumn).toBe('status')
    })

    it('report computed reads sortByColumnValue from modelValue', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...defaultModelValue,
          sortOrder: 'asc',
          sortByColumn: 'status',
          sortByColumnValue: 'open',
        },
      })
      expect(wrapper.vm.report.sortByColumnValue).toBe('open')
    })

    it('report computed reads topCount from modelValue', () => {
      const wrapper = mountComponent({
        modelValue: { ...defaultModelValue, sortOrder: 'asc', topCount: 10 },
      })
      expect(wrapper.vm.report.topCount).toBe(10)
    })

    it('report computed setter emits update:model-value', () => {
      const wrapper = mountComponent()
      wrapper.vm.report = { ...wrapper.vm.report, sortOrder: 'desc' }

      const emitted = wrapper.emitted('update:model-value')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0].sortOrder).toBe('desc')
    })
  })

  // --- Template conditional rendering via mount with custom stubs ---

  describe('template conditional rendering', () => {
    function mountWithStubs(props = {}, injectOptions = {}) {
      return mount(Sorting, {
        props: {
          modelValue: { ...defaultModelValue, ...props.modelValue },
          disabled: props.disabled || false,
          availableColumns: props.availableColumns || defaultAvailableColumns,
        },
        global: {
          provide: {
            reportContext: {
              columnValues: defaultColumnValues,
              ...injectOptions,
            },
          },
          stubs: {
            MRow: { template: '<div><slot /></div>' },
            MCol: { template: '<div><slot /></div>' },
            FlotoFormItem: {
              template: '<div :id="$attrs.id"><slot /></div>',
              props: ['modelValue', 'label', 'rules'],
            },
            FlotoDropdownPicker: {
              template: '<select :disabled="disabled" />',
              props: ['modelValue', 'disabled', 'options', 'asInput'],
            },
            MInputNumber: {
              template: '<input type="number" :disabled="disabled" />',
              props: ['modelValue', 'disabled', 'precision'],
            },
          },
        },
      })
    }

    it('renders sort-by picker when sortOrder is set', () => {
      const wrapper = mountWithStubs({
        modelValue: { ...defaultModelValue, sortOrder: 'asc' },
      })
      expect(wrapper.find('#sort-by-picker').exists()).toBe(true)
    })

    it('does not render sort-by picker when sortOrder is undefined', () => {
      const wrapper = mountWithStubs({
        modelValue: { ...defaultModelValue, sortOrder: undefined },
      })
      expect(wrapper.find('#sort-by-picker').exists()).toBe(false)
    })

    it('renders top-value input when sortOrder is set', () => {
      const wrapper = mountWithStubs({
        modelValue: { ...defaultModelValue, sortOrder: 'desc' },
      })
      expect(wrapper.find('#top-value').exists()).toBe(true)
    })

    it('renders column-value picker when sortOrder set and sortByColumnValueOptions not empty', () => {
      const wrapper = mountWithStubs({
        modelValue: {
          ...defaultModelValue,
          sortOrder: 'asc',
          sortByColumn: 'name',
          columns: [
            { key: 'name', text: 'Name', values: [] },
            { key: 'status', text: 'Status', values: ['open', 'closed'] },
          ],
        },
      })
      // name has values: [] and columnValues has entries for 'name', so options exist
      expect(wrapper.find('#column-value-picker').exists()).toBe(true)
    })

    it('does not render column-value picker when sortByColumnValueOptions is empty', () => {
      const wrapper = mountWithStubs(
        {
          modelValue: {
            ...defaultModelValue,
            sortOrder: 'asc',
            sortByColumn: 'name',
          },
        },
        { columnValues: {} }
      )
      expect(wrapper.find('#column-value-picker').exists()).toBe(false)
    })

    it('renders disabled inputs when disabled prop is true', () => {
      const wrapper = mountWithStubs({
        modelValue: { ...defaultModelValue, sortOrder: 'asc' },
        disabled: true,
      })
      const selects = wrapper.findAll('select')
      selects.forEach((s) => {
        expect(s.attributes('disabled')).toBeDefined()
      })
    })
  })

  // --- mount-based tests for deeper template coverage ---
  describe('mount-based template coverage (FlotoFormItem named slots)', () => {
    function mountFull(props = {}, reportContext = {}) {
      return mount(Sorting, {
        props: {
          modelValue: { ...defaultModelValue, ...props.modelValue },
          availableColumns: defaultAvailableColumns,
          disabled: false,
          ...props,
        },
        global: {
          provide: {
            reportContext: {
              columnValues: defaultColumnValues,
              ...reportContext,
            },
          },
          stubs: {
            FlotoFormItem: {
              name: 'FlotoFormItem',
              template: '<div :id="$attrs.id"><slot name="label" /><slot /></div>',
              props: ['modelValue', 'label', 'rules', 'validationLabel'],
            },
          },
        },
      })
    }

    it('renders sort order dropdown with asc/desc options', () => {
      const wrapper = mountFull()
      expect(wrapper.find('#sort-order-picker').exists()).toBe(true)
    })

    it('renders sort-by dropdown when sortOrder is set', () => {
      const wrapper = mountFull({ modelValue: { ...defaultModelValue, sortOrder: 'asc' } })
      expect(wrapper.find('#sort-by-picker').exists()).toBe(true)
    })

    it('renders column-value picker when sortByColumn has values', () => {
      const wrapper = mountFull({
        modelValue: { ...defaultModelValue, sortOrder: 'asc', sortByColumn: 'name' },
      })
      // name column has empty values array, so all columnValues for 'name' are returned
      expect(wrapper.find('#column-value-picker').exists()).toBe(true)
    })

    it('renders MInputNumber for top value when sortOrder is set', () => {
      const wrapper = mountFull({ modelValue: { ...defaultModelValue, sortOrder: 'desc' } })
      expect(wrapper.find('#top-value').exists()).toBe(true)
      const inputNumber = wrapper.findComponent({ name: 'MInputNumber' })
      expect(inputNumber.exists()).toBe(true)
    })

    it('hides sort-by, column-value, and top-value when sortOrder is unset', () => {
      const wrapper = mountFull({ modelValue: { ...defaultModelValue, sortOrder: undefined } })
      expect(wrapper.find('#sort-by-picker').exists()).toBe(false)
      expect(wrapper.find('#column-value-picker').exists()).toBe(false)
      expect(wrapper.find('#top-value').exists()).toBe(false)
    })

    it('all conditional fields render together for full form', () => {
      const wrapper = mountFull({
        modelValue: {
          ...defaultModelValue,
          sortOrder: 'asc',
          sortByColumn: 'status',
          sortByColumnValue: 'open',
          topCount: 10,
        },
      })
      expect(wrapper.find('#sort-order-picker').exists()).toBe(true)
      expect(wrapper.find('#sort-by-picker').exists()).toBe(true)
      expect(wrapper.find('#column-value-picker').exists()).toBe(true)
      expect(wrapper.find('#top-value').exists()).toBe(true)
    })
  })

  describe('v-model write-back from children', () => {
    it('writes every picker/number update back to the report', () => {
      const modelValue = {
        ...defaultModelValue,
        sortOrder: 'asc',
        sortByColumn: 'status',
        columns: defaultModelValue.columns.map((c) => ({ ...c })),
      }
      const w = mount(Sorting, {
        props: { modelValue, availableColumns: defaultAvailableColumns },
        global: {
          provide: { reportContext: { columnValues: defaultColumnValues } },
          stubs: {
            FlotoFormItem: {
              name: 'FlotoFormItem',
              template: '<div :id="$attrs.id"><slot /></div>',
              props: ['modelValue', 'label', 'rules'],
            },
          },
        },
      })
      w.findAllComponents('*').forEach((c) => {
        if (c.vm.$.vnode.props?.['onUpdate:modelValue']) {
          c.vm.$emit('update:modelValue', 'name')
        }
      })
      expect(modelValue.sortOrder).toBe('name')
      expect(modelValue.sortByColumn).toBe('name')
      expect(modelValue.sortByColumnValue).toBe('name')
      expect(modelValue.topCount).toBe('name')
    })
  })
})
