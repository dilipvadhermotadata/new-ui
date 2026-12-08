import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import AssetTypeSections from '../asset-type-sections.vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mountSections = () =>
  shallowMount(AssetTypeSections, {
    props: {
      selectable: true,
      fetchFnFor: () => () => Promise.resolve({ items: [], total: 0 }),
    },
  })

describe('AssetTypeSections selection', () => {
  it('keeps both allocations of one consumable asset selected', () => {
    const wrapper = mountSections()
    const toggleSelectItem = vi.fn()
    const handleToggle = wrapper.vm.$.setupState.handleToggleSelectItem
    const firstAllocation = { id: 7, rowKey: '7-101' }
    const secondAllocation = { id: 7, rowKey: '7-102' }

    handleToggle('asset_consumable', firstAllocation, toggleSelectItem)
    handleToggle('asset_consumable', secondAllocation, toggleSelectItem)

    const emitted = wrapper.emitted('selection-change')
    expect(emitted.at(-1)[0]).toEqual([firstAllocation, secondAllocation])
  })

  it('deselects only the allocation that was clicked again', () => {
    const wrapper = mountSections()
    const toggleSelectItem = vi.fn()
    const handleToggle = wrapper.vm.$.setupState.handleToggleSelectItem
    const firstAllocation = { id: 7, rowKey: '7-101' }
    const secondAllocation = { id: 7, rowKey: '7-102' }

    handleToggle('asset_consumable', firstAllocation, toggleSelectItem)
    handleToggle('asset_consumable', secondAllocation, toggleSelectItem)
    handleToggle('asset_consumable', firstAllocation, toggleSelectItem)

    const emitted = wrapper.emitted('selection-change')
    expect(emitted.at(-1)[0]).toEqual([secondAllocation])
  })

  it('emits the page rows when Select All is checked, and clears them when unchecked', () => {
    const wrapper = mountSections()
    const toggleSelectAll = vi.fn()
    const handleSelectAll = wrapper.vm.$.setupState.handleToggleSelectAll
    const pageRows = [
      { id: 7, rowKey: '7-101' },
      { id: 7, rowKey: '7-102' },
    ]

    handleSelectAll('asset_consumable', pageRows, true, toggleSelectAll)
    expect(toggleSelectAll).toHaveBeenLastCalledWith(true)
    expect(wrapper.emitted('selection-change').at(-1)[0]).toEqual(pageRows)

    handleSelectAll('asset_consumable', pageRows, false, toggleSelectAll)
    expect(toggleSelectAll).toHaveBeenLastCalledWith(false)
    expect(wrapper.emitted('selection-change').at(-1)[0]).toEqual([])
  })

  it('Unselect All clears every page of the section and emits an empty selection', () => {
    const wrapper = mountSections()
    const toggleSelectAll = vi.fn()
    const { handleToggleSelectAll, handleClearSelection } = wrapper.vm.$.setupState
    const pageRows = [{ id: 1 }, { id: 2 }]

    handleToggleSelectAll('asset_non_it', pageRows, true, toggleSelectAll)
    handleClearSelection('asset_non_it', toggleSelectAll)

    expect(toggleSelectAll).toHaveBeenLastCalledWith(false, true)
    expect(wrapper.emitted('selection-change').at(-1)[0]).toEqual([])
  })

  it('Unselect All on one section keeps selections from other sections', () => {
    const wrapper = mountSections()
    const toggleSelectAll = vi.fn()
    const { handleToggleSelectAll, handleClearSelection } = wrapper.vm.$.setupState
    const hardwareRow = { id: 10 }

    handleToggleSelectAll('asset_hardware', [hardwareRow], true, toggleSelectAll)
    handleToggleSelectAll('asset_non_it', [{ id: 1 }], true, toggleSelectAll)
    handleClearSelection('asset_non_it', toggleSelectAll)

    expect(wrapper.emitted('selection-change').at(-1)[0]).toEqual([hardwareRow])
  })
})

describe('AssetTypeSections selection bar', () => {
  const CrudStub = {
    props: ['selectable'],
    data: () => ({ selectedItemIds: [], toggleSelectAll: vi.fn() }),
    template: `<div><slot name="list-items" :items="[{ id: 1 }]" :page-info="{ total: 1 }"
      :selected-item-ids="selectedItemIds" :toggle-select-item="() => {}"
      :toggle-select-all="toggleSelectAll" /></div>`,
  }
  const mountWithCrud = () =>
    shallowMount(AssetTypeSections, {
      props: {
        selectable: true,
        fetchFnFor: () => () => Promise.resolve({ items: [], total: 0 }),
      },
      global: {
        stubs: {
          MCollapse: { template: '<div><slot /></div>' },
          MCollapsePanel: { template: '<div><slot /><slot name="header" /></div>' },
          FlotoCrudContainer: CrudStub,
          FlotoAnchorLink: { template: '<a v-bind="$attrs"><slot /></a>' },
        },
      },
    })

  it('hides the bar when nothing is selected', () => {
    const wrapper = mountWithCrud()
    expect(wrapper.find('[data-testid="asset-section-selection-bar"]').exists()).toBe(false)
  })

  it('shows an Unselect All action once rows are selected, which clears the selection', async () => {
    const wrapper = mountWithCrud()
    const crud = wrapper.findComponent(CrudStub)
    wrapper.vm.$.setupState.handleToggleSelectItem('asset_hardware', { id: 1 }, vi.fn())
    await wrapper.vm.$nextTick()

    const unselectAll = wrapper.find('[data-testid="asset-section-unselect-all"]')
    expect(unselectAll.exists()).toBe(true)
    expect(wrapper.find('[data-testid="asset-section-selection-bar"]').text()).toContain('(1)')
    expect(wrapper.findAll('[data-testid="asset-section-selection-bar"] a')).toHaveLength(1)

    await unselectAll.trigger('click')
    expect(crud.vm.toggleSelectAll).toHaveBeenCalledWith(false, true)
    expect(wrapper.emitted('selection-change').at(-1)[0]).toEqual([])
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-testid="asset-section-selection-bar"]').exists()).toBe(false)
  })

  it('counts two allocations of one consumable as two in the bar', async () => {
    const wrapper = mountWithCrud()
    const { handleToggleSelectItem } = wrapper.vm.$.setupState
    wrapper.vm.$.setupState.activeKeys = ['asset_consumable']
    handleToggleSelectItem('asset_consumable', { id: 7, rowKey: '7-101' }, vi.fn())
    handleToggleSelectItem('asset_consumable', { id: 7, rowKey: '7-102' }, vi.fn())
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-testid="asset-section-selection-bar"]').text()).toContain('(2)')
  })
})

describe('AssetTypeSections checkbox state (TFS-51302)', () => {
  const firstAllocation = { id: 7, rowKey: '7-101' }
  const secondAllocation = { id: 7, rowKey: '7-102' }

  it('marks only the clicked consumable allocation as selected', () => {
    const wrapper = mountSections()
    const { handleToggleSelectItem, rowSelectedIds } = wrapper.vm.$.setupState

    handleToggleSelectItem('asset_consumable', firstAllocation, vi.fn())

    expect(rowSelectedIds('asset_consumable', firstAllocation)).toEqual([7])
    expect(rowSelectedIds('asset_consumable', secondAllocation)).toEqual([])
  })

  it('reports page selection by rowKey so the header is not fully checked by one row', () => {
    const wrapper = mountSections()
    const { handleToggleSelectItem, pageSelectedKeys } = wrapper.vm.$.setupState

    handleToggleSelectItem('asset_consumable', firstAllocation, vi.fn())

    expect(pageSelectedKeys('asset_consumable', [firstAllocation, secondAllocation])).toEqual([
      '7-101',
    ])
  })

  it('ticking one of two same-id consumable rows checks only that row', async () => {
    const allocations = [
      { id: 7, rowKey: '7-101' },
      { id: 7, rowKey: '7-102' },
    ]
    // Rows only in the consumable section (the one keyed by rowKey), like real allocations.
    const CrudStub = {
      props: ['itemKeyProp'],
      template: `<div><slot name="list-items" :items="itemKeyProp === 'rowKey' ? allocations : []"
        :page-info="{ total: 2 }" :toggle-select-item="() => {}" :toggle-select-all="() => {}" /></div>`,
      data: () => ({ allocations }),
    }
    // Stand-ins that read the same props the real table and row read for checkbox state.
    const ListTableStub = {
      props: ['items', 'selectedItemIds', 'toggleSelectItem'],
      template: `<div :data-page-selected="selectedItemIds.join(',')">
        <slot v-for="item in items" :key="item.rowKey" name="row" :item="item"
          :toggle-select-item="toggleSelectItem" /></div>`,
    }
    const TableRowStub = {
      // `disabled` locks inline field editing in the real row, not the checkbox.
      props: ['item', 'selectedItemIds', 'toggleSelectItem', 'disabled'],
      template: `<input type="checkbox" class="row-check" :data-key="item.rowKey"
        :checked="selectedItemIds.includes(item.id)" @click="toggleSelectItem(item)" />`,
    }
    const wrapper = shallowMount(AssetTypeSections, {
      props: {
        selectable: true,
        fetchFnFor: () => () => Promise.resolve({ items: [], total: 0 }),
      },
      global: {
        stubs: {
          MCollapse: { template: '<div><slot /></div>' },
          MCollapsePanel: { template: '<div><slot /></div>' },
          FlotoCrudContainer: CrudStub,
          ListTable: ListTableStub,
          TableRow: TableRowStub,
        },
      },
    })
    wrapper.vm.$.setupState.activeKeys = ['asset_consumable']
    await wrapper.vm.$nextTick()

    await wrapper.find('.row-check[data-key="7-101"]').trigger('click')

    const checks = wrapper.findAll('.row-check')
    expect(checks).toHaveLength(2)
    expect(checks[0].element.checked).toBe(true)
    expect(checks[1].element.checked).toBe(false)
    const consumableTable = wrapper.findAll('[data-page-selected]').at(-1)
    expect(consumableTable.attributes('data-page-selected')).toBe('7-101')
  })

  it('keeps hardware selection keyed by id', () => {
    const wrapper = mountSections()
    const { handleToggleSelectItem, rowSelectedIds } = wrapper.vm.$.setupState
    const hw1 = { id: 1 }
    const hw2 = { id: 2 }

    handleToggleSelectItem('asset_hardware', hw1, vi.fn())

    expect(rowSelectedIds('asset_hardware', hw1)).toEqual([1])
    expect(rowSelectedIds('asset_hardware', hw2)).toEqual([])
    expect(rowSelectedIds('asset_consumable', hw1)).toEqual([])
  })
})
