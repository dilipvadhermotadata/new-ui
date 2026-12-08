/**
 * Test type: Component — provider-list-table-row.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import Row from '../provider-list-table-row.vue'

const baseColumns = [
  { key: 'name', name: 'Name', sortable: true, width: 200 },
  { key: 'description', name: 'Description', sortable: false, width: 300 },
  { key: 'provider', name: 'Provider', sortable: true, width: 150 },
  { key: 'enabled', name: 'Enabled', sortable: true, width: 100 },
  { key: 'action', name: 'Action', sortable: false, width: 100, align: 'left' },
]

function buildProps(overrides = {}) {
  return {
    item: {
      id: 1,
      name: 'Acme',
      description: 'desc',
      provider: 'docusign',
      enabled: true,
    },
    columns: baseColumns,
    columnWidths: [200, 300, 150, 100, 100],
    onRowClick: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    edit: vi.fn(),
    clone: vi.fn(),
    ...overrides,
  }
}

describe('provider-list-table-row', () => {
  it('renders a tr with one td per column', () => {
    const wrapper = mount(Row, { props: buildProps() })
    expect(wrapper.find('tr').exists()).toBe(true)
    expect(wrapper.findAll('td')).toHaveLength(baseColumns.length)
  })

  it('clicking the name span calls edit(item)', async () => {
    const props = buildProps()
    const wrapper = mount(Row, { props })
    await wrapper.find('span.\\!text-\\[var\\(--page-text-color\\)\\]').trigger('click')
    expect(props.edit).toHaveBeenCalledWith(props.item)
  })

  it('clicking the row calls onRowClick(item)', async () => {
    const props = buildProps()
    const wrapper = mount(Row, { props })
    await wrapper.find('tr').trigger('click')
    expect(props.onRowClick).toHaveBeenCalledWith(props.item)
  })

  it('toggling MSwitch update:model-value emits update with new enabled flag', async () => {
    const props = buildProps()
    const wrapper = mount(Row, { props })
    const sw = wrapper.findComponent({ name: 'MSwitch' })
    sw.vm.$emit('update:model-value', false)
    expect(props.update).toHaveBeenCalledWith(expect.objectContaining({ id: 1, enabled: false }))
  })

  it('renders selectable checkbox cell when selectable=true', () => {
    const wrapper = mount(Row, {
      props: buildProps({
        selectable: true,
        selectedItemIds: [1],
        toggleSelectItem: vi.fn(),
      }),
    })
    // 1 selectable td prefix + columns
    expect(wrapper.findAll('td')).toHaveLength(baseColumns.length + 1)
    expect(wrapper.findComponent({ name: 'MCheckbox' }).exists()).toBe(true)
  })

  it('selectable checkbox toggles call toggleSelectItem(item)', async () => {
    const toggle = vi.fn()
    const props = buildProps({
      selectable: true,
      selectedItemIds: [],
      toggleSelectItem: toggle,
    })
    const wrapper = mount(Row, { props })
    wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change')
    expect(toggle).toHaveBeenCalledWith(props.item)
  })

  it('hides clone icon when showClone=false', () => {
    const wrapper = mount(Row, { props: buildProps({ showClone: false }) })
    // When showClone is false, only the pencil tooltip and the delete button render
    const tooltips = wrapper.findAllComponents({ name: 'MTooltip' })
    expect(tooltips.length).toBe(1) // edit tooltip only
  })

  it('renders clone icon when showClone=true', () => {
    const wrapper = mount(Row, { props: buildProps({ showClone: true }) })
    // edit + clone
    expect(wrapper.findAllComponents({ name: 'MTooltip' }).length).toBe(2)
  })
})

/** The action-cell icons, the checkbox column and the tooltip triggers. */
describe('provider-list-table-row action cell and selection', () => {
  const stubs = {
    MTooltip: {
      name: 'MTooltip',
      template: '<div class="tt"><slot name="trigger" /><slot /></div>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MSwitch: {
      name: 'MSwitch',
      props: { checked: { type: Boolean, default: false } },
      emits: ['update:model-value'],
      template: '<div class="sw" />',
    },
    MCheckbox: {
      name: 'MCheckbox',
      props: { checked: { type: Boolean, default: false } },
      emits: ['change'],
      template: '<div class="cb" />',
    },
    FlotoDeleteBtn: {
      name: 'FlotoDeleteBtn',
      props: ['message'],
      emits: ['confirm'],
      template: '<button class="del" />',
    },
  }

  const mountRow = (overrides = {}) =>
    mount(Row, { props: buildProps(overrides), global: { stubs } })

  const iconNamed = (w, name) =>
    w.findAllComponents({ name: 'MIcon' }).find((i) => i.props('name') === name)

  it('edits from the pencil without triggering the row click', async () => {
    const props = buildProps()
    const wrapper = mount(Row, { props, global: { stubs } })

    await iconNamed(wrapper, 'pencil').trigger('click')

    expect(props.edit).toHaveBeenCalledWith(props.item)
    expect(props.onRowClick).not.toHaveBeenCalled()
  })

  it('hides the clone icon when the list does not offer cloning', () => {
    expect(iconNamed(mountRow({ showClone: false }), 'copy')).toBeUndefined()
    expect(iconNamed(mountRow({ showClone: true }), 'copy')).toBeDefined()
  })

  it('clones from the copy icon without triggering the row click', async () => {
    const props = buildProps({ showClone: true })
    const wrapper = mount(Row, { props, global: { stubs } })

    await iconNamed(wrapper, 'copy').trigger('click')

    expect(props.clone).toHaveBeenCalledWith(props.item)
    expect(props.onRowClick).not.toHaveBeenCalled()
  })

  it('names the provider in the delete confirmation', () => {
    expect(mountRow().findComponent({ name: 'FlotoDeleteBtn' }).props('message')).toBe(
      'confirm_delete_item'
    )
  })

  it('removes the provider on confirmation', async () => {
    const props = buildProps()
    const wrapper = mount(Row, { props, global: { stubs } })

    await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')

    expect(props.remove).toHaveBeenCalledWith(props.item)
  })

  it('translates the provider name but shows plain columns verbatim', () => {
    const wrapper = mountRow()
    const tds = wrapper.findAll('td').map((td) => td.text())
    expect(tds[1]).toBe('desc')
    expect(tds[2]).toBe('docusign')
  })

  it('reflects the enabled flag on the switch', () => {
    expect(mountRow().findComponent({ name: 'MSwitch' }).props('checked')).toBe(true)
    expect(
      mountRow({ item: { ...buildProps().item, enabled: false } })
        .findComponent({ name: 'MSwitch' })
        .props('checked')
    ).toBe(false)
  })

  it('hides the selection checkbox unless the list is selectable', () => {
    expect(mountRow().findComponent({ name: 'MCheckbox' }).exists()).toBe(false)
    expect(mountRow({ selectable: true }).findComponent({ name: 'MCheckbox' }).exists()).toBe(true)
  })

  it('ticks the checkbox only for a selected row', () => {
    const selected = mountRow({ selectable: true, selectedItemIds: [1] })
    expect(selected.findComponent({ name: 'MCheckbox' }).props('checked')).toBe(true)

    const unselected = mountRow({ selectable: true, selectedItemIds: [99] })
    expect(unselected.findComponent({ name: 'MCheckbox' }).props('checked')).toBe(false)
  })

  it('toggles selection without triggering the row click', async () => {
    const toggleSelectItem = vi.fn()
    const props = buildProps({ selectable: true, toggleSelectItem })
    const wrapper = mount(Row, { props, global: { stubs } })

    await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change')

    expect(toggleSelectItem).toHaveBeenCalledWith(props.item)
    expect(props.onRowClick).not.toHaveBeenCalled()
  })

  it('sizes each cell from the supplied column widths', () => {
    const wrapper = mountRow()
    expect(wrapper.findAll('td')[0].attributes('style')).toContain('200px')
  })
})
