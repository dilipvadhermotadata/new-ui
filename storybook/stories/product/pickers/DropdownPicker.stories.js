import { ref } from 'vue'
import { expect, fn, userEvent, within, waitFor } from 'storybook/test'
import FlotoDropdownPicker from '@components/layouts/dropdown/_base-dropdown_picker.vue'
import { autoVariants } from '../../_shared/AutoVariants'

const OPTIONS = [
  { key: 1, text: 'Service Desk', color: '#1E88E5' },
  { key: 2, text: 'Network Team', color: '#8E44AD' },
  { key: 3, text: 'Database Team', color: '#F5A623' },
  { key: 4, text: 'Field Support', color: '#3BB273' },
  { key: 5, text: 'Security Operations', color: '#E5484D' },
  { key: 6, text: 'Application Support (Finance & HR Systems)' },
]

const MANY = Array.from({ length: 40 }, (_, i) => ({
  key: i + 1,
  text: `Asset ${String(i + 1).padStart(3, '0')} — Laptop`,
}))

const openTrigger = async (canvasElement) => {
  const el =
    canvasElement.querySelector(
      '.dropdown-trigger, [role="button"], .ant-input, .ant-select, input'
    ) || canvasElement.querySelector('[data-picker] *')
  await userEvent.click(el)
}

/**
 * `FlotoDropdownPicker` is the base every product picker is built on: a click-
 * popover with an option list, optional search, single or multiple selection,
 * keyboard navigation (↑ ↓ Enter) and a replaceable trigger. Use it for a
 * short-to-medium list of choices (lookups, enums). For hierarchical data use
 * the tree pickers (category, department, location); for free text use `MInput`.
 *
 * Options are `{ key, text, color?, disabled?, archived? }` (`id`/`value` and
 * `name`/`label` also work). Archived options are hidden from the list.
 */
const meta = {
  title: 'App Components/Pickers/Dropdown Picker',
  component: FlotoDropdownPicker,
  argTypes: {
    options: { control: 'object', description: 'Option list: `{ key, text, color?, disabled? }`.' },
    modelValue: {
      control: 'object',
      description: 'Selected key (or array of keys when `multiple`).',
    },
    multiple: {
      control: 'boolean',
      description: 'Allow several selections (renders tags in the trigger).',
    },
    searchable: {
      control: 'boolean',
      description: 'Show a search box above the list (local filtering).',
    },
    searchFn: {
      control: false,
      description: '`(term, selectedItems) => Promise<options>` for server search.',
    },
    transformOptionsFn: { control: false, description: 'Maps the `searchFn` result to options.' },
    immediateSearch: { control: 'boolean', description: 'Call `searchFn` on mount.' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    asTag: { control: 'boolean', description: 'Render the selected value as a tag.' },
    textOnly: { control: 'boolean', description: 'Plain-text trigger (no border/pill).' },
    coloredText: {
      control: 'boolean',
      description: 'Colour the trigger text with the option colour.',
    },
    bordered: { control: 'boolean' },
    allowClear: { control: 'boolean', description: 'Show a clear (×) action on the trigger.' },
    placeholder: { control: 'text', description: 'Defaults to the translated “Select”.' },
    size: { control: 'select', options: [undefined, 'small', 'default', 'large'] },
    showCheckbox: {
      control: 'boolean',
      description: 'Checkbox list with “Select all” (multiple only).',
    },
    maxVisibleTags: {
      control: 'number',
      description: 'Tags shown in a multiple trigger before “+N”.',
    },
    showNoData: {
      control: 'boolean',
      description: 'Show the empty-state illustration when there are no options.',
    },
    mandatorySelection: {
      control: 'boolean',
      description: 'Hide the “unassigned” (key 0) option.',
    },
    hiddenOptionsKeys: { control: 'object' },
    visibleOptionsKeys: { control: 'object' },
    avoidKeyboardNavigation: { control: 'boolean' },
    isLargeDataSet: {
      control: 'boolean',
      description: 'Virtualised list for thousands of options.',
    },
    popoverPlacement: {
      control: 'select',
      options: [undefined, 'bottomLeft', 'bottomRight', 'topLeft', 'topRight'],
    },
    overlayClassName: { control: 'text' },
    unassignedValue: { control: 'text' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onSelected: {
      action: 'selected',
      table: { category: 'Events' },
      description: 'Emits the full selected option(s).',
    },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    trigger: {
      control: false,
      table: { category: 'Slots' },
      description: 'Custom trigger. Props: `toggle, show, hide, currentItem, isOpen`.',
    },
    'menu-item': {
      control: false,
      table: { category: 'Slots' },
      description: 'Custom option row. Props: `item, selectItem`.',
    },
    'before-menu': { control: false, table: { category: 'Slots' } },
    'after-menu': { control: false, table: { category: 'Slots' } },
    'no-data': { control: false, table: { category: 'Slots' } },
  },
  args: {
    options: OPTIONS,
    asInput: true,
    multiple: false,
    searchable: false,
    disabled: false,
    allowClear: true,
  },
  render: (args) => ({
    components: { FlotoDropdownPicker },
    setup() {
      const value = ref(args.modelValue)
      return { args, value }
    },
    template:
      '<div style="width:280px"><FlotoDropdownPicker v-bind="args" v-model="value" /></div>',
  }),
}
export default meta

export const Playground = {}
export const Default = {}
export const Preselected = { args: { modelValue: 2 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 3] } }
export const MultipleWithCheckboxes = {
  args: { multiple: true, showCheckbox: true, modelValue: [2] },
}
export const Searchable = { args: { searchable: true } }
export const Disabled = { args: { disabled: true, modelValue: 1 } }
export const PillTrigger = {
  name: 'Pill trigger (not as input)',
  args: { asInput: false, modelValue: 4 },
}
export const LongContent = { args: { modelValue: 6 } }
export const LargeList = { args: { options: MANY, searchable: true } }

/** No options: the list shows the shared empty state. */
export const Empty = { args: { options: [] } }

/** Server-side search via `searchFn` (here a fake 400 ms lookup). */
export const ServerSearch = {
  args: {
    options: [],
    immediateSearch: true,
    searchFn: (term) =>
      new Promise((resolve) =>
        setTimeout(
          () =>
            resolve(
              OPTIONS.filter((o) => o.text.toLowerCase().includes((term || '').toLowerCase()))
            ),
          400
        )
      ),
  },
}

/** Any element can be the trigger: the slot receives `toggle` and `currentItem`. */
export const CustomTrigger = {
  render: (args) => ({
    components: { FlotoDropdownPicker },
    setup() {
      const value = ref(3)
      return { args, value }
    },
    template: `
      <FlotoDropdownPicker v-bind="args" v-model="value">
        <template #trigger="{ toggle, currentItem }">
          <MButton variant="default" @click="toggle">
            Assign group: {{ currentItem ? currentItem.text : 'None' }}
          </MButton>
        </template>
      </FlotoDropdownPicker>`,
  }),
  args: { asInput: false },
}

export const OpenAndSelect = {
  args: { 'onUpdate:modelValue': fn() },
  play: async ({ canvasElement, args }) => {
    await openTrigger(canvasElement)
    const body = within(document.body)
    const option = await body.findByText('Database Team')
    await userEvent.click(option)
    await waitFor(() => expect(args['onUpdate:modelValue']).toHaveBeenCalledWith(3))
    // The trigger shows the choice as text or in an input, depending on the mode.
    const shown = () => [canvasElement.innerText, ...[...canvasElement.querySelectorAll('input')].map((i) => i.value)].join(' ')
    await waitFor(() => expect(shown()).toContain('Database Team'))
  },
}

export const SearchFilters = {
  args: { searchable: true },
  play: async ({ canvasElement }) => {
    await openTrigger(canvasElement)
    const body = within(document.body)
    const search = await body.findByPlaceholderText(/search/i)
    await userEvent.type(search, 'net')
    await waitFor(() => expect(body.getByText('Network Team')).toBeVisible())
    await waitFor(() => expect(body.queryByText('Database Team')).toBeNull())
  },
}

export const KeyboardSelect = {
  name: 'Keyboard (↓ ↓ Enter)',
  args: { 'onUpdate:modelValue': fn() },
  play: async ({ canvasElement, args }) => {
    await openTrigger(canvasElement)
    await within(document.body).findByText('Service Desk')
    await userEvent.keyboard('{ArrowDown}')
    await new Promise((r) => setTimeout(r, 50))
    await userEvent.keyboard('{ArrowDown}')
    await new Promise((r) => setTimeout(r, 50))
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(args['onUpdate:modelValue']).toHaveBeenCalledWith(3))
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDropdownPicker', {
  only: ['asInput', 'searchable', 'multiple', 'allowClear', 'disabled', 'size', 'textOnly', 'asTag'],
})
