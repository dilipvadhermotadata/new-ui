import { ref } from 'vue'
import { expect, fn, userEvent, within, waitFor } from 'storybook/test'
import FlotoTreePicker from '@components/tree-picker/_base-tree-picker.vue'
import { CATEGORY_TREE, COLOURED_OPTIONS, LARGE_LOCATION_TREE } from '@sb/fixtures/categories.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoTreePicker` picks one or many nodes from a hierarchy (`{ id, name,
 * children, color? }`) in a popover — the base of the category, department,
 * location and CI-type pickers. Large trees render through a virtualised list
 * (`is-larg-data-set`, default on). For a flat list use `FlotoDropdownPicker`;
 * for a domain picker use the specific `Floto*Picker` which loads its own tree.
 */
const meta = {
  title: 'App Components/Forms/Tree Picker',
  component: FlotoTreePicker,
  argTypes: {
    options: { control: 'object', description: 'Tree nodes `{ id, name, children?, color? }`.' },
    modelValue: { control: 'object', description: 'Selected id (or id[] when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
    asInput: { control: 'boolean', description: 'Input-style trigger instead of a pill.' },
    textOnly: { control: 'boolean', description: 'Read-only text trigger.' },
    allowClear: { control: 'boolean' },
    size: { control: 'select', options: [undefined, 'small', 'default', 'large'] },
    searchable: { control: 'boolean', description: 'Search box inside the popover (debounced 300ms).' },
    onlyLeafNodeSelectable: { control: 'boolean' },
    fullPath: { control: 'boolean', description: 'Show the full ancestor path under the input.' },
    isLargDataSet: { control: 'boolean', description: 'Virtualised tree (default) vs. simple nested list.' },
    showNoData: { control: 'boolean' },
    levelMargin: { control: 'number' },
    unassignedValue: { control: 'text' },
    hiddenOptionsKeys: { control: 'object' },
    visibleOptionsKeys: { control: 'object' },
    maxVisibleTags: { control: 'number' },
    validateArchivedValue: { control: 'boolean' },
    focusEventBrodcast: { control: 'boolean' },
    inputClasses: { control: 'text' },
    value: { control: false, description: 'Legacy alias of `modelValue`.' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onSelected: { action: 'selected', table: { category: 'Events' }, description: 'Selected node object(s).' },
    onChange: { action: 'change', table: { category: 'Events' } },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    trigger: { control: false, table: { category: 'Slots' }, description: '`{ show, hide, toggle, currentItem, isOpen }`' },
    item: { control: false, table: { category: 'Slots' }, description: 'Custom node renderer `{ item }`.' },
    'before-menu': { control: false, table: { category: 'Slots' } },
    'after-menu': { control: false, table: { category: 'Slots' } },
  },
  args: {
    options: CATEGORY_TREE,
    placeholder: 'Select Category',
    asInput: true,
    allowClear: true,
    searchable: true,
    'onUpdate:modelValue': fn(),
    onSelected: fn(),
    onShow: fn(),
  },
  render: (args) => ({
    setup() {
      const value = ref(args.modelValue)
      const onUpdate = (v) => {
        value.value = v
        args['onUpdate:modelValue']?.(v)
      }
      return { args, value, onUpdate }
    },
    template: `<div style="width: 300px; min-height: 380px">
      <FlotoTreePicker v-bind="args" :model-value="value" @update:model-value="onUpdate" />
    </div>`,
  }),
}
export default meta

const trigger = (el) => el.querySelector('.ant-input, input, [role="button"], .ant-select-selector, .dropdown-pill-trigger')
const popover = () =>
  waitFor(() => {
    const el = document.querySelector('.tree-picker-overlay:not(.ant-popover-hidden)')
    expect(el).toBeTruthy()
    return el
  })

export const Playground = {}
export const Preselected = { args: { modelValue: 31 } }
export const WithFullPath = { args: { modelValue: 211, fullPath: true } }
export const Multiple = { args: { multiple: true, modelValue: [12, 31, 41] } }
export const PillTrigger = { args: { asInput: false, modelValue: 13 } }
export const TextOnly = { args: { textOnly: true, asInput: false, modelValue: 22 } }
export const Disabled = { args: { disabled: true, modelValue: 32 } }
export const ColouredNodes = { args: { options: COLOURED_OPTIONS, modelValue: 2, placeholder: 'Select Status' } }
export const LeafOnly = { args: { onlyLeafNodeSelectable: true } }
export const Empty = { args: { options: [] } }
export const LargeTree = { args: { options: LARGE_LOCATION_TREE, placeholder: 'Select Location' } }
/** Non-virtualised nested list (small option sets). */
export const SimpleList = { args: { isLargDataSet: false } }

/** Open → pick a top-level leaf → value + `selected` emitted, popover closes. */
export const OpenAndSelect = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(trigger(canvasElement))
    const pop = await popover()
    await expect(args.onShow).toHaveBeenCalled()
    await userEvent.click(within(pop).getByText('Facilities'))
    await waitFor(() => expect(args['onUpdate:modelValue']).toHaveBeenCalledWith(5))
    await expect(args.onSelected).toHaveBeenCalledWith(expect.objectContaining({ id: 5, name: 'Facilities' }))
  },
}

/** Search box filters the tree after its 300ms debounce, revealing nested matches. */
export const SearchInTree = {
  play: async ({ canvasElement }) => {
    await userEvent.click(trigger(canvasElement))
    const pop = await popover()
    await userEvent.type(pop.querySelector('input'), 'Outlook')
    await waitFor(() => expect(within(pop).getByText(/Outlook/)).toBeVisible(), { timeout: 3000 })
    await waitFor(() => expect(within(pop).queryByText('Facilities')).toBeNull(), { timeout: 3000 })
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTreePicker')
