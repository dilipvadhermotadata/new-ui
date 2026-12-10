import { ref, computed, watch } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MSelect from '@ui/components/Select/Select.vue'
import MSelectOption from '@ui/components/Select/Option.vue'
import MSelectOptGroup from '@ui/components/Select/OptGroup.vue'
import { PRIORITIES, STATUSES, USERS, DEPARTMENTS } from '@sb/fixtures'
import { muteKnownAntWarnings } from './_known-ant-warnings'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

muteKnownAntWarnings()

const priorityOptions = PRIORITIES.map((p) => ({ value: p.id, label: p.name }))
const statusOptions = STATUSES.map((s) => ({ value: s.id, label: s.name }))
const technicianOptions = USERS.map((u) => ({ value: u.id, label: u.name }))
const departmentOptions = DEPARTMENTS.map((d) => ({ value: d.id, label: d.name }))

const optionContent = (text) =>
  within(document.body).findByText(text, { selector: '.ant-select-item-option-content' })
const openSelect = async (root) => userEvent.click(root.querySelector('.ant-select-selector'))

/**
 * Picks one or more values from a known list (priority, status, technician …).
 * Bind with **`v-model:value`** (not `v-model`). Options come from the `options`
 * prop (`{ value, label | text | name, disabled }`) or from `MSelectOption` /
 * `MSelectOptGroup` children. Note `allowClear` defaults to **true** and
 * `showSearch` to **false**. Entity lookups backed by the API should use the
 * product pickers (`FlotoDropdownPicker`, Priority Picker …) instead; for a
 * small set of always-visible choices use **Radio**.
 */
const meta = {
  title: 'Components/Select',
  component: MSelect,
  subcomponents: { MSelectOption, MSelectOptGroup },
  argTypes: {
    value: { control: 'object', description: 'Selected value (`v-model:value`). Array for `multiple` / `tags`.' },
    options: { control: 'object', description: 'Option objects. Label is read from `text`, `label`, `title` or `name`.' },
    mode: { control: 'inline-radio', options: ['default', 'multiple', 'tags'], table: { defaultValue: { summary: 'default' } } },
    placeholder: { control: 'text', table: { defaultValue: { summary: 'Select...' } } },
    size: { control: 'inline-radio', options: ['small', 'default', 'large'], table: { defaultValue: { summary: 'default' } } },
    allowClear: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    showSearch: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    showArrow: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean', description: 'Swaps the arrow for a spinner.' },
    maxTagCount: { control: 'number', description: 'Collapse extra tags into `+N` (multiple / tags).' },
    autoFocus: { control: 'boolean' },
    autoClearSearchValue: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    defaultActiveFirstOption: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    dropdownMatchSelectWidth: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    labelInValue: { control: 'boolean' },
    optionFilterProp: { control: 'text', table: { defaultValue: { summary: 'label' } } },
    optionLabelProp: { control: 'text', table: { defaultValue: { summary: 'label' } } },
    tokenSeparators: { control: 'object', description: 'Characters that split typed text into tags (tags mode).' },
    filterOption: { control: false, description: 'Boolean or `(input, option) => boolean`. Default: case-insensitive match on the label.' },
    dropdownClassName: { control: 'text' },
    dropdownStyle: { control: 'object' },
    getPopupContainer: { control: false, description: 'Defaults to `.__panel` or `document.body`.' },
    'onUpdate:value': { action: 'update:value', table: { category: 'Events' } },
    onChange: { action: 'change', table: { category: 'Events' } },
    onSelect: { action: 'select', table: { category: 'Events' } },
    onDeselect: { action: 'deselect', table: { category: 'Events' } },
    onSearch: { action: 'search', table: { category: 'Events' } },
    onShow: { action: 'show', description: 'Dropdown opened.', table: { category: 'Events' } },
    onHide: { action: 'hide', description: 'Dropdown closed.', table: { category: 'Events' } },
    default: { control: false, description: '`MSelectOption` / `MSelectOptGroup` children (replaces `options`).', table: { category: 'Slots' } },
    option: { control: false, description: 'Custom option content, scoped `{ option }` (with `options` prop).', table: { category: 'Slots' } },
    notFoundContent: { control: false, description: 'Empty state (default `MNoData`).', table: { category: 'Slots' } },
    dropdownRender: { control: false, description: 'Wraps the whole dropdown menu.', table: { category: 'Slots' } },
  },
  args: {
    options: priorityOptions,
    placeholder: 'Select priority',
    mode: 'default',
    size: 'default',
    allowClear: true,
    showSearch: false,
    disabled: false,
    loading: false,
    onChange: fn(),
    onSelect: fn(),
    'onUpdate:value': fn(),
  },
  render: (args) => ({
    components: { MSelect },
    setup() {
      const value = ref(args.value)
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { value: _v, ...r } = args; return r })
      watch(() => args.value, (v) => (value.value = v))
      return { rest, value }
    },
    template: `
      <div style="width:320px">
        <MSelect v-bind="rest" v-model:value="value" style="width:100%" />
        <div class="sb-label" style="margin-top:8px">Value: <code data-testid="value">{{ JSON.stringify(value) }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

const SEL_OPTIONS = [
  { value: 1, label: 'Low' },
  { value: 2, label: 'Medium' },
  { value: 3, label: 'High' },
  { value: 4, label: 'Urgent' },
]
/** MSelect modes, sizes and states, with product usage. */
export const Preselected = { args: { value: 3 } }

export const Sizes = {
  render: () => ({
    components: { MSelect },
    setup: () => ({ options: statusOptions }),
    template: `
      <div class="sb-col" style="width:280px">
        <MSelect size="small" :options="options" :value="1" />
        <MSelect :options="options" :value="2" />
        <MSelect size="large" :options="options" :value="3" />
      </div>`,
  }),
}

export const Multiple = {
  args: { mode: 'multiple', options: technicianOptions, value: [100, 101], placeholder: 'Select technicians' },
}

/** `maxTagCount` keeps a multi-select on one line. */
export const MultipleCollapsed = {
  args: { mode: 'multiple', options: technicianOptions, value: [100, 101, 102, 103, 104], maxTagCount: 2 },
}

/** `tags` mode lets the user add free values (e.g. labels on a request); `,` splits entries. */
export const Tags = {
  args: {
    mode: 'tags',
    options: ['vpn', 'hardware', 'network', 'onboarding', 'email'].map((t) => ({ value: t, label: t })),
    value: ['vpn', 'network'],
    tokenSeparators: [','],
    placeholder: 'Add tags',
  },
}

export const Searchable = {
  args: { showSearch: true, options: technicianOptions, placeholder: 'Search technician' },
}

/** Children API: `MSelectOption` with a custom label, and disabled options. */
export const OptionChildren = {
  render: () => ({
    components: { MSelect, MSelectOption },
    setup: () => ({ value: ref(2), statuses: STATUSES }),
    template: `
      <div style="width:280px">
        <MSelect v-model:value="value" style="width:100%" placeholder="Select status">
          <MSelectOption v-for="s in statuses" :key="s.id" :value="s.id" :label="s.name" :disabled="s.name === 'Closed'">
            <span style="display:inline-flex;align-items:center;gap:8px">
              <span :style="{ width: '8px', height: '8px', borderRadius: '50%', background: s.colourCode }" />
              {{ s.name }}{{ s.name === 'Closed' ? ' (needs resolution first)' : '' }}
            </span>
          </MSelectOption>
        </MSelect>
      </div>`,
  }),
}

export const DisabledOptions = {
  args: {
    options: statusOptions.map((o) => ({ ...o, disabled: ['Resolved', 'Closed'].includes(o.label) })),
    placeholder: 'Change status',
  },
  play: async ({ canvasElement }) => {
    await openSelect(canvasElement)
    const closed = await optionContent('Closed')
    await expect(closed.closest('.ant-select-item-option')).toHaveClass('ant-select-item-option-disabled')
  },
}

/** Grouped options with `MSelectOptGroup` (technicians by support group). */
export const Groups = {
  render: () => ({
    components: { MSelect, MSelectOption, MSelectOptGroup },
    setup: () => ({
      value: ref(),
      groups: [
        { name: 'Service Desk', members: USERS.slice(0, 2) },
        { name: 'Network Team', members: USERS.slice(2, 4) },
        { name: 'Database Team', members: USERS.slice(4) },
      ],
    }),
    template: `
      <div style="width:280px">
        <MSelect v-model:value="value" style="width:100%" placeholder="Assign to">
          <MSelectOptGroup v-for="g in groups" :key="g.name">
            <template #label>{{ g.name }}</template>
            <MSelectOption v-for="u in g.members" :key="u.id" :value="u.id" :label="u.name">{{ u.name }}</MSelectOption>
          </MSelectOptGroup>
        </MSelect>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    await openSelect(canvasElement)
    await waitFor(() => expect(within(document.body).getByText('Network Team')).toBeVisible())
  },
}

/** Custom option rendering through the scoped `option` slot. */
export const CustomOptionSlot = {
  render: () => ({
    components: { MSelect },
    setup: () => ({ value: ref(101), options: USERS.map((u) => ({ value: u.id, label: u.name, email: u.email })) }),
    template: `
      <div style="width:300px">
        <MSelect v-model:value="value" :options="options" style="width:100%">
          <template #option="{ option }">
            <div style="display:flex;flex-direction:column;line-height:1.3">
              <span>{{ option.label }}</span>
              <small class="text-neutral-light">{{ option.email }}</small>
            </div>
          </template>
        </MSelect>
      </div>`,
  }),
}

export const Loading = { args: { loading: true, options: [], placeholder: 'Loading departments…' } }

/** No options: the dropdown shows `MNoData`. */
export const Empty = {
  args: { options: [], placeholder: 'Select department' },
  play: async ({ canvasElement }) => {
    await openSelect(canvasElement)
    await waitFor(() => expect(document.body.querySelector('.ant-select-dropdown')).toBeVisible())
  },
}

export const ManyOptions = {
  args: {
    showSearch: true,
    placeholder: 'Select CI / asset',
    options: Array.from({ length: 200 }, (_, i) => ({
      value: i + 1,
      label: `${['LAPTOP', 'DESKTOP', 'SERVER', 'SWITCH'][i % 4]}-${String(1000 + i)}`,
    })),
  },
}

export const States = {
  render: () => ({
    components: { MSelect },
    setup: () => ({ options: departmentOptions }),
    template: `
      <div class="sb-col" style="width:280px">
        <div class="sb-label">Empty</div>
        <MSelect :options="options" placeholder="Select department" />
        <div class="sb-label">Selected</div>
        <MSelect :options="options" :value="2" />
        <div class="sb-label">Disabled</div>
        <MSelect :options="options" :value="1" disabled />
        <div class="sb-label">Error</div>
        <MSelect :options="options" status="error" placeholder="Department is required" />
        <div class="sb-label">No clear / no arrow</div>
        <MSelect :options="options" :value="3" :allow-clear="false" :show-arrow="false" />
      </div>`,
  }),
}

/** Interaction test: open the dropdown, choose "High", value + events update. */
export const OpenAndSelect = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await openSelect(canvasElement)
    await userEvent.click(await optionContent('High'))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('3'))
    await expect(canvasElement.querySelector('.ant-select-selection-item')).toHaveTextContent('High')
    await expect(args.onChange).toHaveBeenLastCalledWith(3)
    await expect(args['onUpdate:value']).toHaveBeenLastCalledWith(3)
  },
}

/** Interaction test: type to filter, then pick two technicians in multiple mode. */
export const SearchAndMultiSelect = {
  args: { mode: 'multiple', showSearch: true, options: technicianOptions, placeholder: 'Select technicians' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await openSelect(canvasElement)
    const search = canvasElement.querySelector('.ant-select-selection-search-input')
    await userEvent.type(search, 'pri')
    await userEvent.click(await optionContent('Priya Nair'))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('[101]'))
    await userEvent.type(search, 'ken')
    await userEvent.click(await optionContent('Kenji Tanaka'))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('[101,104]'))
  },
}

export const AllVariants = allVariants({
  component: MSelect,
  name: 'MSelect',
  base: { options: SEL_OPTIONS, placeholder: 'Select priority' },
  wrap: width(200),
  sections: compact([
    section('MSelect', 'mode', ['default', 'multiple', 'tags'], {
      default: 'default',
      itemProps: (v) => (v === 'default' ? { mode: v, value: 3 } : { mode: v, value: [2, 3] }),
    }),
    section('MSelect', 'size', ['small', 'default', 'large'], { default: 'default', props: { value: 3 } }),
    section('MSelect', 'allowClear', [true, false], { default: true, props: { value: 3 } }),
    section('MSelect', 'showSearch', [false, true], { default: false }),
    section('MSelect', 'loading', [false, true], { default: false }),
    section('MSelect', 'disabled', [false, true], { default: false, props: { value: 3 } }),
    notProps('MSelect', ['asInput', 'inputClasses']),
  ]),
})
