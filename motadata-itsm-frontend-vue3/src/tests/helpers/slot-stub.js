/**
 * Opt-in stubs that render named and scoped slots.
 *
 * The global stubs in setup.js render only the default slot, and
 * FlotoCrudContainer / AdminPage / FlotoAdminPage render no slot at all, so
 * code inside `#columnKey="{ item }"`, `#trigger`, `#add-controls` etc. never
 * runs. Turning that on globally would feed empty slot props to thousands of
 * tests, which is why these are per-test.
 *
 *   import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'
 *
 *   const crud = crudContainerStub({ items: [{ id: 1, name: 'Laptop' }] })
 *   const wrapper = mount(ListPage, {
 *     global: { stubs: { AdminPage: slotStub('AdminPage'), FlotoCrudContainer: crud.stub } },
 *   })
 *   await wrapper.find('[data-test="delete"]').trigger('click')
 *   expect(crud.spies.remove).toHaveBeenCalledWith({ id: 1, name: 'Laptop' })
 */

import { h, defineComponent } from 'vue'
import { vi } from 'vitest'

/**
 * A stub that renders every slot its parent provides.
 *
 * `slotProps` is either an object keyed by slot name, or a function
 * `(slotName, props) => slotPropsObject`. Slots with no entry get `{}`.
 */
export function slotStub(name, { slotProps = {}, tag = 'div' } = {}) {
  const propsFor =
    typeof slotProps === 'function' ? slotProps : (slotName) => slotProps[slotName] || {}

  return defineComponent({
    name,
    inheritAttrs: false,
    setup(_, { slots, attrs }) {
      return () =>
        h(
          tag,
          { class: `stub-${name}`, 'data-testid': `stub-${name}` },
          Object.keys(slots).map((slotName) =>
            h('div', { 'data-slot': slotName }, slots[slotName](propsFor(slotName, attrs)))
          )
        )
    },
  })
}

/**
 * FlotoCrudContainer stub that mirrors the real slot contract of
 * src/components/crud/_base-crud-container.vue and its defineExpose API.
 *
 * Every callback handed to a slot is a vi.fn in `spies`, and every exposed
 * method is a vi.fn in `exposed`, so tests can assert the page wired them up.
 * In `as-table` mode each item renders one named slot per `columns[].key`;
 * otherwise the default slot renders once per item, as the real one does.
 */
export function crudContainerStub({ items = [{ id: 1 }], editingItem = null } = {}) {
  const spies = {
    create: vi.fn(),
    edit: vi.fn(),
    remove: vi.fn(() => Promise.resolve()),
    update: vi.fn(() => Promise.resolve()),
    submit: vi.fn(() => Promise.resolve()),
    cancel: vi.fn(),
    resetForm: vi.fn(),
    refreshList: vi.fn(),
    activateItem: vi.fn(),
    resetActiveItem: vi.fn(),
    appendItem: vi.fn(),
    prependItem: vi.fn(),
    replaceItem: vi.fn(),
    removeItem: vi.fn(),
    replaceAllItems: vi.fn(),
    applySort: vi.fn(),
    toggleSelectAll: vi.fn(),
    toggleSelectItem: vi.fn(),
  }
  const exposed = {
    refresh: vi.fn(),
    refreshCurrentPage: vi.fn(),
    backgroundRefresh: vi.fn(),
    startLoading: vi.fn(),
    showCreateForm: vi.fn(),
    editItem: vi.fn(),
    setActiveItem: vi.fn(),
    deleteItem: vi.fn(),
    addItem: vi.fn(),
  }

  const listProps = {
    items,
    activeItem: null,
    selectedItemIds: [],
    selectedItemFullDetails: [],
    sortedColumn: null,
    processing: false,
    loading: false,
    currentCursorPosition: 0,
    currentOffset: 0,
    refresh: spies.refreshList,
    refreshList: spies.refreshList,
    reset: spies.refreshList,
    ...spies,
  }

  const rowProps = (item, index) => ({
    ...listProps,
    item,
    index,
    isFirstItem: index === 0,
    isLastItem: index === items.length - 1,
    edit: () => spies.edit(item),
    remove: () => spies.remove(item),
    update: (payload) => spies.update(payload, item),
    toggleSelectItem: () => spies.toggleSelectItem(item),
  })

  const formProps = { ...listProps, item: editingItem, editingItem, defaultItem: {} }

  const stub = defineComponent({
    name: 'FlotoCrudContainer',
    inheritAttrs: false,
    props: {
      columns: { type: Array, default: () => [] },
      asTable: { type: Boolean, default: false },
    },
    setup(props, { slots, expose }) {
      expose({ ...exposed, items })

      const renderSlot = (slotName, slotProps) =>
        slots[slotName] ? h('div', { 'data-slot': slotName }, slots[slotName](slotProps)) : null

      return () => {
        const children = [
          renderSlot('add-controls', listProps),
          renderSlot('before-list', {}),
          renderSlot('bulk-action-section', listProps),
          renderSlot('bulk-actions', listProps),
          renderSlot('list-items', listProps),
        ]

        if (editingItem) {
          children.push(
            renderSlot('form', formProps),
            renderSlot('form-header', formProps),
            renderSlot('form-items', formProps),
            renderSlot('form-actions', formProps)
          )
        }

        if (props.asTable) {
          props.columns.forEach((column) => {
            children.push(renderSlot(`header-${column.key}`, { column }))
          })
        }

        items.forEach((item, index) => {
          if (props.asTable) {
            props.columns.forEach((column) => {
              children.push(renderSlot(column.key, rowProps(item, index)))
            })
          } else {
            children.push(renderSlot('default', rowProps(item, index)))
          }
        })

        if (!items.length) children.push(renderSlot('no-data', {}))
        children.push(
          renderSlot('pagination', { pageInfo: {} }),
          renderSlot('after-list', listProps)
        )

        return h(
          'div',
          { class: 'stub-FlotoCrudContainer', 'data-testid': 'floto-crud-container' },
          children
        )
      }
    },
  })

  return { stub, spies, exposed }
}
