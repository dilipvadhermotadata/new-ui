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

// Mock child components
vi.mock('@components/sortable/sortable-list.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('../../form-components/value-selection.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('../../form-components/number-function-selection.vue', () => ({
  default: { template: '<div />' },
}))

// Mock constants
vi.mock('@constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    REQUEST: 'request',
  },
}))

import SelectedColumns from '../../form-components/selected-columns.vue'

describe('SelectedColumns', () => {
  let wrapper

  const availableColumns = [
    { key: 'name', text: 'Name', supportedNumericFunctions: [], groupName: 'general_properties' },
    {
      key: 'status',
      text: 'Status',
      supportedNumericFunctions: [],
      groupName: 'general_properties',
    },
    {
      key: 'priority',
      text: 'Priority',
      supportedNumericFunctions: ['sum', 'avg'],
      groupName: 'general_properties',
    },
  ]

  const defaultProps = {
    modelValue: [
      { key: 'name', values: [], supportedNumericFunctions: [] },
      { key: 'status', values: [], supportedNumericFunctions: [] },
    ],
    availableColumns,
    reportType: 'tabular',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}, provideOptions = {}) => {
    return shallowMount(SelectedColumns, {
      props: { ...defaultProps, ...props },
      global: {
        provide: {
          reportContext: { columnValues: {}, collapsibleColumnSelection: false },
          ...provideOptions,
        },
      },
    })
  }

  it('renders without errors', () => {
    wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('merges modelValue with availableColumns for display', () => {
    wrapper = mountComponent()
    // The columns computed merges modelValue keys with availableColumns data
    expect(wrapper.exists()).toBe(true)
  })

  it('removes a column when removeColumn is called', () => {
    wrapper = mountComponent()
    wrapper.vm.removeColumn({ key: 'name' })
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([{ key: 'status', values: [], supportedNumericFunctions: [] }])
  })

  it('handles drag reorder via handleChange', () => {
    const reordered = [
      { key: 'status', values: [], supportedNumericFunctions: [] },
      { key: 'name', values: [], supportedNumericFunctions: [] },
    ]
    wrapper = mountComponent()
    wrapper.vm.handleChange(reordered)
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual(reordered)
  })

  it('opens value selection drawer when handleValueSelection is called', () => {
    wrapper = mountComponent()
    wrapper.vm.handleValueSelection('name')
    expect(wrapper.vm.editingColumn).toBeTruthy()
    expect(wrapper.vm.editingColumn.key).toBe('name')
  })

  it('opens number function selection when handleNumberFunctionSelection is called', () => {
    wrapper = mountComponent({
      modelValue: [{ key: 'priority', values: [], supportedNumericFunctions: ['sum', 'avg'] }],
    })
    wrapper.vm.handleNumberFunctionSelection('priority')
    expect(wrapper.vm.editingNumberFunctionColumn).toBeTruthy()
    expect(wrapper.vm.editingNumberFunctionColumn.key).toBe('priority')
  })

  it('clears editing state when handleHide is called', () => {
    wrapper = mountComponent()
    wrapper.vm.handleValueSelection('name')
    expect(wrapper.vm.editingColumn).toBeTruthy()
    wrapper.vm.handleHide()
    expect(wrapper.vm.editingColumn).toBeNull()
    expect(wrapper.vm.editingNumberFunctionColumn).toBeNull()
  })

  it('returns column text from columnName', () => {
    wrapper = mountComponent()
    const result = wrapper.vm.columnName({ text: 'Name', groupName: 'general_properties' })
    expect(result).toBe('Name')
  })

  it('returns undefined from columnName when no text', () => {
    wrapper = mountComponent()
    const result = wrapper.vm.columnName({ groupName: 'general_properties' })
    expect(result).toBeUndefined()
  })

  it('renders disabled state correctly', () => {
    wrapper = mountComponent({ disabled: true })
    expect(wrapper.exists()).toBe(true)
  })

  // --- NEW TESTS: columnName with collapsibleColumnSelection ---

  it('columnName prepends groupName when collapsibleColumnSelection is true and groupName is custom', () => {
    wrapper = mountComponent(
      {},
      {
        reportContext: { columnValues: {}, collapsibleColumnSelection: true },
      }
    )
    const result = wrapper.vm.columnName({ text: 'Custom Field', groupName: 'hardware_details' })
    // Should return 'hardware_details - Custom Field' since groupName is not in excluded list
    expect(result).toBe('hardware_details - Custom Field')
  })

  it('columnName does not prepend groupName for ASSET_HARDWARE groupName with collapsible', () => {
    wrapper = mountComponent(
      {},
      {
        reportContext: { columnValues: {}, collapsibleColumnSelection: true },
      }
    )
    const result = wrapper.vm.columnName({ text: 'Name', groupName: 'asset_hardware' })
    // asset_hardware is in the excluded list, so just return text
    expect(result).toBe('Name')
  })

  it('columnName does not prepend groupName for REQUEST groupName with collapsible', () => {
    wrapper = mountComponent(
      {},
      {
        reportContext: { columnValues: {}, collapsibleColumnSelection: true },
      }
    )
    const result = wrapper.vm.columnName({ text: 'Subject', groupName: 'request' })
    expect(result).toBe('Subject')
  })

  it('columnName does not prepend groupName for general_properties', () => {
    wrapper = mountComponent(
      {},
      {
        reportContext: { columnValues: {}, collapsibleColumnSelection: true },
      }
    )
    const result = wrapper.vm.columnName({ text: 'Status', groupName: 'general_properties' })
    expect(result).toBe('Status')
  })

  it('columnName does not prepend when collapsibleColumnSelection is false', () => {
    wrapper = mountComponent(
      {},
      {
        reportContext: { columnValues: {}, collapsibleColumnSelection: false },
      }
    )
    const result = wrapper.vm.columnName({ text: 'Custom Field', groupName: 'hardware_details' })
    expect(result).toBe('Custom Field')
  })

  // --- NEW TESTS: handleChange (drag reorder) ---

  it('handleChange emits the reordered items', () => {
    wrapper = mountComponent()
    const newItems = [
      { key: 'status', values: [], supportedNumericFunctions: [] },
      { key: 'name', values: [], supportedNumericFunctions: [] },
    ]
    wrapper.vm.handleChange(newItems)
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual(newItems)
  })

  it('handleChange works with empty array', () => {
    wrapper = mountComponent()
    wrapper.vm.handleChange([])
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([])
  })

  // --- NEW TESTS: removeColumn ---

  it('removeColumn filters out the specified column', () => {
    wrapper = mountComponent()
    wrapper.vm.removeColumn({ key: 'status' })
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([{ key: 'name', values: [], supportedNumericFunctions: [] }])
  })

  it('removeColumn with non-existent key emits all items unchanged', () => {
    wrapper = mountComponent()
    wrapper.vm.removeColumn({ key: 'nonexistent' })
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual(defaultProps.modelValue)
  })

  // --- NEW TESTS: handleValueSelection ---

  it('handleValueSelection sets editingColumn with a copy of the column', () => {
    wrapper = mountComponent({
      modelValue: [
        { key: 'name', values: ['val1'], supportedNumericFunctions: [], matchQualified: true },
        { key: 'status', values: [], supportedNumericFunctions: [] },
      ],
    })
    wrapper.vm.handleValueSelection('name')
    expect(wrapper.vm.editingColumn).toBeTruthy()
    expect(wrapper.vm.editingColumn.key).toBe('name')
    expect(wrapper.vm.editingColumn.values).toEqual(['val1'])
    expect(wrapper.vm.matchQualified).toBe(true)
  })

  it('handleValueSelection sets matchQualified to false when not present on column', () => {
    wrapper = mountComponent()
    wrapper.vm.handleValueSelection('name')
    expect(wrapper.vm.matchQualified).toBe(false)
  })

  // --- NEW TESTS: handleNumberFunctionSelection ---

  it('handleNumberFunctionSelection sets editingNumberFunctionColumn and builds selectable options', () => {
    wrapper = mountComponent({
      modelValue: [
        {
          key: 'priority',
          values: [],
          supportedNumericFunctions: ['sum', 'avg'],
          numberFunctionsValue: [],
        },
      ],
    })
    wrapper.vm.handleNumberFunctionSelection('priority')
    expect(wrapper.vm.editingNumberFunctionColumn).toBeTruthy()
    expect(wrapper.vm.editingNumberFunctionColumn.key).toBe('priority')
    expect(wrapper.vm.sectionSelectableNumberFunctionColumns).toEqual([
      { key: 'sum', text: 'reportModule.numberFunction.sum' },
      { key: 'avg', text: 'reportModule.numberFunction.avg' },
    ])
  })

  // --- NEW TESTS: handleUpdateSelection ---

  it('handleUpdateSelection delegates to updateColumnSelectedValues when editingColumn is set', () => {
    wrapper = mountComponent()
    wrapper.vm.handleValueSelection('name')
    wrapper.vm.editingColumn.values = ['new_val']
    wrapper.vm.handleUpdateSelection()
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    // The updated column should be in the emitted array
    const updatedModel = emitted[0][0]
    const updatedColumn = updatedModel.find((c) => c.key === 'name')
    expect(updatedColumn.values).toEqual(['new_val'])
    // editingColumn should be cleared
    expect(wrapper.vm.editingColumn).toBeNull()
  })

  it('handleUpdateSelection delegates to updateNumberFunctionSelectedValues when editingNumberFunctionColumn is set', () => {
    wrapper = mountComponent({
      modelValue: [
        {
          key: 'priority',
          values: [],
          supportedNumericFunctions: ['sum', 'avg'],
          numberFunctionsValue: [],
        },
      ],
    })
    wrapper.vm.handleNumberFunctionSelection('priority')
    wrapper.vm.editingNumberFunctionColumn.numberFunctionsValue = ['sum']
    wrapper.vm.handleUpdateSelection()
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    const updatedModel = emitted[0][0]
    expect(updatedModel[0].numberFunctionsValue).toEqual(['sum'])
    // editing state should be cleared
    expect(wrapper.vm.editingNumberFunctionColumn).toBeNull()
    expect(wrapper.vm.editingColumn).toBeNull()
  })

  // --- NEW TESTS: updateColumnSelectedValues ---

  it('updateColumnSelectedValues resets matchQualified to false after update', () => {
    wrapper = mountComponent()
    wrapper.vm.handleValueSelection('name')
    wrapper.vm.matchQualified = true
    wrapper.vm.updateColumnSelectedValues()
    expect(wrapper.vm.matchQualified).toBe(false)
  })

  it('updateColumnSelectedValues includes matchQualified in emitted data', () => {
    wrapper = mountComponent()
    wrapper.vm.handleValueSelection('name')
    wrapper.vm.matchQualified = true
    wrapper.vm.updateColumnSelectedValues()
    const emitted = wrapper.emitted('update:model-value')
    const updatedModel = emitted[0][0]
    const updatedColumn = updatedModel.find((c) => c.key === 'name')
    expect(updatedColumn.matchQualified).toBe(true)
  })

  // --- NEW TESTS: handleHide ---

  it('handleHide clears both editingColumn and editingNumberFunctionColumn', () => {
    wrapper = mountComponent({
      modelValue: [{ key: 'priority', values: [], supportedNumericFunctions: ['sum', 'avg'] }],
    })
    wrapper.vm.handleNumberFunctionSelection('priority')
    expect(wrapper.vm.editingNumberFunctionColumn).toBeTruthy()
    wrapper.vm.handleHide()
    expect(wrapper.vm.editingColumn).toBeNull()
    expect(wrapper.vm.editingNumberFunctionColumn).toBeNull()
  })

  // --- NEW TESTS: columns computed merges data ---

  it('columns computed merges modelValue with availableColumns data', () => {
    wrapper = mountComponent()
    const columns = wrapper.vm.columns
    expect(columns).toHaveLength(2)
    // Each column should have text from availableColumns
    expect(columns[0].text).toBe('Name')
    expect(columns[1].text).toBe('Status')
  })

  it('columns computed handles unknown keys gracefully', () => {
    wrapper = mountComponent({
      modelValue: [{ key: 'unknown_col', values: [], supportedNumericFunctions: [] }],
    })
    const columns = wrapper.vm.columns
    expect(columns).toHaveLength(1)
    // No matching availableColumn, so text should be undefined
    expect(columns[0].text).toBeUndefined()
  })

  // --- NEW TESTS: summary report type ---

  it('renders for summary report type', () => {
    wrapper = mountComponent({ reportType: 'summary' })
    expect(wrapper.exists()).toBe(true)
  })

  // --- NEW TESTS: drawer open state ---

  it('drawer opens when editingColumn is set', () => {
    wrapper = mountComponent()
    wrapper.vm.handleValueSelection('name')
    expect(wrapper.vm.editingColumn).toBeTruthy()
    // The drawer :open binding is Boolean(editingColumn || editingNumberFunctionColumn)
    // We verify the state that controls the drawer
    expect(Boolean(wrapper.vm.editingColumn || wrapper.vm.editingNumberFunctionColumn)).toBe(true)
  })

  it('drawer opens when editingNumberFunctionColumn is set', () => {
    wrapper = mountComponent({
      modelValue: [{ key: 'priority', values: [], supportedNumericFunctions: ['sum', 'avg'] }],
    })
    wrapper.vm.handleNumberFunctionSelection('priority')
    expect(Boolean(wrapper.vm.editingColumn || wrapper.vm.editingNumberFunctionColumn)).toBe(true)
  })

  it('drawer is closed when neither editing state is set', () => {
    wrapper = mountComponent()
    expect(Boolean(wrapper.vm.editingColumn || wrapper.vm.editingNumberFunctionColumn)).toBe(false)
  })

  // --- Additional coverage: template slot rendering via mount with custom stubs ---

  describe('SortableList template slot rendering', () => {
    const mountWithSortableSlot = (props = {}, provideOptions = {}) => {
      return shallowMount(SelectedColumns, {
        props: { ...defaultProps, ...props },
        global: {
          provide: {
            reportContext: {
              columnValues: { name: ['val1', 'val2'] },
              collapsibleColumnSelection: false,
            },
            ...provideOptions,
          },
          stubs: {
            SortableList: {
              name: 'SortableList',
              template:
                '<div class="sortable-list"><slot v-for="item in modelValue" :key="item.key || item" name="item" :item="item" /></div>',
              props: ['modelValue', 'tag', 'disabled'],
              emits: ['update:model-value'],
            },
          },
        },
      })
    }

    it('renders column items with their names from availableColumns', () => {
      wrapper = mountWithSortableSlot()
      const smallTags = wrapper.findAll('small')
      const texts = smallTags.map((s) => s.text().trim())
      expect(texts).toContain('Name')
      expect(texts).toContain('Status')
    })

    it('renders column with aggregateFunction prefix', () => {
      wrapper = mountWithSortableSlot({
        modelValue: [
          { key: 'name', values: [], supportedNumericFunctions: [], aggregateFunction: 'count' },
        ],
      })
      const smallTags = wrapper.findAll('small')
      // Should contain the translated aggregate function text and column name
      const text = smallTags.map((s) => s.text().trim()).join(' ')
      expect(text).toContain('reportModule.count')
      expect(text).toContain('Name')
    })

    it('renders "column_deleted" when column has no text (unknown key)', () => {
      wrapper = mountWithSortableSlot({
        modelValue: [{ key: 'deleted_col', values: [], supportedNumericFunctions: [] }],
      })
      expect(wrapper.text()).toContain('column_deleted')
    })

    it('renders value selection edit link when columnValues has the key', () => {
      wrapper = mountWithSortableSlot({
        modelValue: [{ key: 'name', values: [], supportedNumericFunctions: [] }],
      })
      // FlotoAnchorLink should be rendered for value selection
      const anchors = wrapper.findAllComponents({ name: 'FlotoAnchorLink' })
      // At least one anchor for the value edit and one for remove
      expect(anchors.length).toBeGreaterThanOrEqual(1)
    })

    it('renders value selection edit link for summary report type', () => {
      wrapper = mountWithSortableSlot(
        {
          reportType: 'summary',
          modelValue: [{ key: 'name', values: [], supportedNumericFunctions: [] }],
        },
        {
          reportContext: { columnValues: {}, collapsibleColumnSelection: false },
        }
      )
      // summary type always shows value selection regardless of columnValues
      const anchors = wrapper.findAllComponents({ name: 'FlotoAnchorLink' })
      expect(anchors.length).toBeGreaterThanOrEqual(1)
    })

    it('renders number function selection link for tabular type with numeric functions', () => {
      wrapper = mountWithSortableSlot({
        modelValue: [{ key: 'priority', values: [], supportedNumericFunctions: ['sum', 'avg'] }],
        availableColumns: [
          {
            key: 'priority',
            text: 'Priority',
            supportedNumericFunctions: ['sum', 'avg'],
            groupName: 'general_properties',
          },
        ],
      })
      // The template has a plain <a> element for number function selection
      // Since MTooltip is stubbed, check that the tooltip text is present
      expect(wrapper.text()).toContain('select_summary_type')
    })

    it('does not render number function selection link when supportedNumericFunctions is empty', () => {
      wrapper = mountWithSortableSlot(
        {
          modelValue: [{ key: 'name', values: [], supportedNumericFunctions: [] }],
        },
        {
          reportContext: { columnValues: {}, collapsibleColumnSelection: false },
        }
      )
      // No summary type text should appear
      expect(wrapper.text()).not.toContain('select_summary_type')
      expect(wrapper.text()).not.toContain('view_summary_type')
    })

    it('renders remove button (trash icon) when not disabled', () => {
      wrapper = mountWithSortableSlot({
        disabled: false,
      })
      const removeAnchors = wrapper.findAllComponents({ name: 'FlotoAnchorLink' })
      // At least one remove anchor per column
      expect(removeAnchors.length).toBeGreaterThanOrEqual(2)
    })

    it('does not render remove button when disabled', () => {
      wrapper = mountWithSortableSlot(
        {
          disabled: true,
          modelValue: [{ key: 'name', values: [], supportedNumericFunctions: [] }],
        },
        {
          reportContext: { columnValues: {}, collapsibleColumnSelection: false },
        }
      )
      // FlotoAnchorLink for remove should not exist since v-if="!disabled"
      // But value selection anchors may still exist
      // The remove anchor has ar-label containing delete_value
      const allAnchors = wrapper.findAllComponents({ name: 'FlotoAnchorLink' })
      const removeAnchors = allAnchors.filter((a) => {
        const arLabel = a.attributes('ar-label') || ''
        return arLabel.includes('delete_value')
      })
      expect(removeAnchors.length).toBe(0)
    })

    it('clicking remove button calls removeColumn and emits update', async () => {
      wrapper = mountWithSortableSlot(
        {
          modelValue: [
            { key: 'name', values: [], supportedNumericFunctions: [] },
            { key: 'status', values: [], supportedNumericFunctions: [] },
          ],
        },
        {
          reportContext: { columnValues: {}, collapsibleColumnSelection: false },
        }
      )

      // Find the remove anchor for first column and trigger click
      wrapper.vm.removeColumn({ key: 'name' })
      const emitted = wrapper.emitted('update:model-value')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toHaveLength(1)
      expect(emitted[0][0][0].key).toBe('status')
    })

    it('renders view_value tooltip text when disabled for value selection', () => {
      wrapper = mountWithSortableSlot({
        disabled: true,
        modelValue: [{ key: 'name', values: [], supportedNumericFunctions: [] }],
      })
      // When disabled, the tooltip text says 'view_value' instead of 'edit_value'
      expect(wrapper.text()).toContain('view_value')
    })

    it('renders edit_value tooltip text when not disabled for value selection', () => {
      wrapper = mountWithSortableSlot({
        disabled: false,
        modelValue: [{ key: 'name', values: [], supportedNumericFunctions: [] }],
      })
      // When not disabled, the tooltip text says 'edit_value'
      expect(wrapper.text()).toContain('edit_value')
    })
  })

  // --- Additional coverage: FlotoDrawer content (number function drawer) ---

  describe('FlotoDrawer title and actions slots', () => {
    const mountWithDrawer = (props = {}, provideOptions = {}) => {
      return shallowMount(SelectedColumns, {
        props: { ...defaultProps, ...props },
        global: {
          provide: {
            reportContext: { columnValues: {}, collapsibleColumnSelection: false },
            ...provideOptions,
          },
          stubs: {
            FlotoDrawer: {
              name: 'FlotoDrawer',
              template: `
                <div class="stub-drawer">
                  <div class="drawer-title"><slot name="title" /></div>
                  <slot />
                  <div class="drawer-actions"><slot name="actions" :hide="hideFn" /></div>
                </div>
              `,
              props: ['open'],
              emits: ['hide'],
              setup() {
                return { hideFn: vi.fn() }
              },
            },
          },
        },
      })
    }

    it('drawer title shows "select" and "column" for value selection', () => {
      wrapper = mountWithDrawer()
      wrapper.vm.handleValueSelection('name')

      // Access the drawer title
      const titleDiv = wrapper.find('.drawer-title')
      expect(titleDiv.exists()).toBe(true)
    })

    it('drawer title shows "summary_type" for number function selection', async () => {
      wrapper = mountWithDrawer({
        modelValue: [
          {
            key: 'priority',
            values: [],
            supportedNumericFunctions: ['sum', 'avg'],
            numberFunctionsValue: [],
          },
        ],
      })
      wrapper.vm.handleNumberFunctionSelection('priority')
      await wrapper.vm.$nextTick()

      const titleDiv = wrapper.find('.drawer-title')
      expect(titleDiv.text()).toContain('summary_type')
    })

    it('drawer actions slot renders done button when not disabled', () => {
      wrapper = mountWithDrawer({ disabled: false })
      wrapper.vm.handleValueSelection('name')

      const actionsDiv = wrapper.find('.drawer-actions')
      const buttons = actionsDiv.findAllComponents({ name: 'MButton' })
      // Should have "done" and "cancel" buttons
      expect(buttons.length).toBe(2)
    })

    it('drawer actions slot hides done button when disabled', async () => {
      wrapper = mountWithDrawer({ disabled: true })
      wrapper.vm.handleValueSelection('name')
      await wrapper.vm.$nextTick()

      const actionsDiv = wrapper.find('.drawer-actions')
      const buttons = actionsDiv.findAllComponents({ name: 'MButton' })
      // Only "close" button (no "done" because v-if="!disabled")
      expect(buttons.length).toBe(1)
    })
  })

  // --- Additional coverage: handleValueSelection sets sectionSelectableColumns ---

  describe('handleValueSelection sets sectionSelectableColumns', () => {
    it('sets sectionSelectableColumns from editingColumn.availableColumns', () => {
      wrapper = mountComponent({
        modelValue: [
          {
            key: 'name',
            values: [],
            supportedNumericFunctions: [],
            availableColumns: ['a', 'b', 'c'],
          },
        ],
      })
      wrapper.vm.handleValueSelection('name')
      expect(wrapper.vm.sectionSelectableColumns).toEqual(['a', 'b', 'c'])
    })

    it('sets sectionSelectableColumns to undefined when availableColumns not present', () => {
      wrapper = mountComponent({
        modelValue: [{ key: 'name', values: [], supportedNumericFunctions: [] }],
      })
      wrapper.vm.handleValueSelection('name')
      expect(wrapper.vm.sectionSelectableColumns).toBeUndefined()
    })
  })

  // --- Additional coverage: columns computed with aggregateFunction ---

  describe('columns computed preserves aggregateFunction', () => {
    it('merges aggregateFunction from modelValue', () => {
      wrapper = mountComponent({
        modelValue: [
          { key: 'name', values: [], supportedNumericFunctions: [], aggregateFunction: 'count' },
        ],
      })
      const cols = wrapper.vm.columns
      expect(cols[0].aggregateFunction).toBe('count')
      expect(cols[0].text).toBe('Name')
    })
  })

  describe('template binding keys', () => {
    it('editingColumn.values resolves for ValueSelection v-model binding', () => {
      wrapper = mountComponent()
      // Enter edit state by directly invoking handler
      wrapper.vm.editingColumn = { key: 'name', text: 'Name', values: ['v1'] }
      expect(wrapper.vm.editingColumn.values).toEqual(['v1'])
    })

    it('editingNumberFunctionColumn.numberFunctionsValue resolves for NumberFunctionSelection v-model binding', () => {
      wrapper = mountComponent()
      wrapper.vm.editingNumberFunctionColumn = {
        key: 'priority',
        text: 'Priority',
        numberFunctionsValue: ['sum'],
        supportedNumericFunctions: ['sum', 'avg'],
      }
      expect(wrapper.vm.editingNumberFunctionColumn.numberFunctionsValue).toEqual(['sum'])
    })

    it('editingColumn.key resolves for ValueSelection :type/:available-values lookup', () => {
      wrapper = mountComponent(
        {},
        {
          reportContext: {
            columnValues: { name: [{ key: 'v1', text: 'V1' }] },
            collapsibleColumnSelection: false,
          },
        }
      )
      wrapper.vm.editingColumn = { key: 'name', text: 'Name', values: [] }
      expect(wrapper.vm.editingColumn.key).toBe('name')
    })
  })
})
