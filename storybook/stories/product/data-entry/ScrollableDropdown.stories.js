import { ref, computed } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoScrollDropdown from '@components/_base-scrollable-dropdown.vue'
import { autoVariants } from '../../_shared/AutoVariants'

const SAVED_SEARCHES = [
  { key: 'my_open', text: 'My Open Incidents' },
  { key: 'unassigned', text: 'Unassigned Incidents' },
  { key: 'sla_breached', text: 'SLA Breached' },
  { key: 'due_today', text: 'Due Today' },
  { key: 'awaiting_approval', text: 'Awaiting My Approval' },
  { key: 'major', text: 'Major Incidents' },
  { key: 'vip', text: 'VIP Requesters' },
  { key: 'reopened', text: 'Reopened This Week' },
  { key: 'network', text: 'Network Team Queue' },
  { key: 'hardware', text: 'Hardware Requests' },
  { key: 'onboarding', text: 'Onboarding Requests' },
  { key: 'all', text: 'All Incidents' },
]

/**
 * Low-level popover menu behind most product pickers (registered as
 * `FlotoScrollDropdown`): a trigger slot, a scrollable menu of `options`
 * (`{ key, text }`), keyboard navigation (↑/↓/Enter), `before-menu` /
 * `after-menu` slots (search box, footer action) and a `no-data` state.
 * Single selection emits the item `key` and closes; `multiple` toggles values.
 *
 * Prefer `FlotoDropdownPicker` (search, tags, async options) for form fields;
 * use this only for custom triggers such as header selectors.
 */
const meta = {
  title: 'App Components/Forms/Scrollable Dropdown',
  component: FlotoScrollDropdown,
  argTypes: {
    modelValue: { control: 'text', description: 'Selected key (or array with `multiple`).' },
    options: { control: 'object', description: '`[{ key, text }]`.' },
    filteredOptions: { control: 'object', description: 'Overrides the displayed list (host-side filtering).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    avoidKeyboardNavigation: { control: 'boolean', description: 'Disable ↑/↓/Enter handling.' },
    showNoData: { control: 'boolean', description: 'Show `FlotoNoData` when there are no options.' },
    trigger: { control: 'inline-radio', options: ['click', 'hover'] },
    overlayClassName: { control: 'text' },
    'onUpdate:model-value': { action: 'update:model-value', table: { category: 'Events' } },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    'trigger-slot': { name: 'trigger (slot)', control: false, description: '`{ show, hide, toggle }`.', table: { category: 'Slots' } },
    'before-menu': { control: false, table: { category: 'Slots' } },
    'after-menu': { control: false, table: { category: 'Slots' } },
    'menu-item': { control: false, description: '`{ item, selectItem }`.', table: { category: 'Slots' } },
    'no-data': { control: false, table: { category: 'Slots' } },
  },
  args: {
    modelValue: 'my_open',
    options: SAVED_SEARCHES,
    multiple: false,
    disabled: false,
    avoidKeyboardNavigation: false,
    showNoData: true,
    trigger: 'click',
    overlayClassName: 'picker-overlay',
    'onUpdate:model-value': fn(),
    onShow: fn(),
    onHide: fn(),
  },
  render: (args) => ({
    components: { FlotoScrollDropdown },
    setup() {
      const value = ref(args.modelValue)
      const label = computed(() => (args.options.find((o) => o.key === value.value) || {}).text || 'Select a view')
      const onUpdate = (v) => {
        value.value = v
        args['onUpdate:model-value']?.(v)
      }
      // Vue calls only one handler per event, so keep the args listener out of
      // v-bind; onUpdate() calls it after updating the label.
      const { 'onUpdate:model-value': _omit, ...rest } = args
      return { args: rest, value, label, onUpdate }
    },
    template: `
      <div style="min-height:380px">
        <FlotoScrollDropdown v-bind="args" :model-value="value" @update:model-value="onUpdate">
          <template #trigger>
            <MButton variant="neutral-lightest" :shadow="false" data-testid="trigger">
              {{ label }} <MIcon name="chevron-down" class="ml-1" />
            </MButton>
          </template>
        </FlotoScrollDropdown>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Click the trigger, pick an item: emits the key and closes. */
export const SelectItem = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    await userEvent.click(await canvas.findByTestId('trigger'))
    await userEvent.click(await body.findByText('SLA Breached'))
    await waitFor(() => expect(args['onUpdate:model-value']).toHaveBeenCalledWith('sla_breached'))
    // The label re-renders just after the event; wait for it.
    await waitFor(() => expect(canvas.getByTestId('trigger')).toHaveTextContent('SLA Breached'))
  },
}

/** Search box in `before-menu`, host-side filtering via `filteredOptions`, footer in `after-menu`. */
export const WithSearchAndFooter = {
  render: (args) => ({
    components: { FlotoScrollDropdown },
    setup() {
      const value = ref('my_open')
      const term = ref('')
      const filtered = computed(() =>
        SAVED_SEARCHES.filter((o) => o.text.toLowerCase().includes(term.value.toLowerCase()))
      )
      const label = computed(() => (SAVED_SEARCHES.find((o) => o.key === value.value) || {}).text)
      return { args, value, term, filtered, label, SAVED_SEARCHES }
    },
    template: `
      <div style="min-height:420px">
        <FlotoScrollDropdown v-model="value" :options="SAVED_SEARCHES" :filtered-options="filtered" avoid-keyboard-navigation>
          <template #trigger>
            <MButton variant="neutral-lightest" :shadow="false" data-testid="trigger">{{ label }} <MIcon name="chevron-down" class="ml-1" /></MButton>
          </template>
          <template #before-menu>
            <div class="p-2"><MInput v-model="term" placeholder="Search views" /></div>
          </template>
          <template #after-menu>
            <div class="p-2 border-t border-[var(--border-color)]"><a class="cursor-pointer"><MIcon name="cog" class="mr-1" />Manage views</a></div>
          </template>
        </FlotoScrollDropdown>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const body = within(document.body)
    await userEvent.click(await within(canvasElement).findByTestId('trigger'))
    await userEvent.type(await body.findByPlaceholderText('Search views'), 'request')
    await waitFor(() => expect(body.queryByText('Due Today')).toBeNull())
    await expect(body.getByText('Hardware Requests')).toBeInTheDocument()
  },
}

export const Empty = { args: { options: [], modelValue: undefined } }

export const Disabled = { args: { disabled: true } }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoScrollDropdown')
