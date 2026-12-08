import { userEvent, within } from 'storybook/test'
import FlotoRequesterEmail from '@components/data-picker/_base-requester-email.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, expectOption } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoRequesterEmail` is the requester field on the create-ticket form: type a
 * name or email and pick a match (`POST /requester/search/email`, 2+ characters).
 * An unknown value is kept as typed and, with `showHint`, offers to create the
 * requester. The funnel button opens the advanced user-selection drawer.
 * Use the Requester Picker when only existing requesters may be chosen.
 */
const meta = {
  title: 'App Components/Pickers/Requester Email',
  component: FlotoRequesterEmail,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'text', description: 'Requester name (or email when `isEmail`).' },
    requesterId: { control: 'number', description: 'Resolve the requester by id on edit.' },
    isEmail: { control: 'boolean', description: 'Value is the email address instead of the name.' },
    showHint: {
      control: 'boolean',
      description: 'Show the resolved requester / "will be created" hint.',
    },
    showFullDetails: { control: 'boolean', description: 'Options show "name (email)".' },
    advancedSearchable: {
      control: 'boolean',
      description: 'Show the advanced-search drawer button.',
    },
    disabled: { control: 'boolean' },
    autoFocus: { control: 'boolean' },
    placeholder: { control: 'text' },
    filterData: { control: 'object' },
    getPopupContainer: { control: false },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onRequesterSelected: { action: 'requesterSelected', table: { category: 'Events' } },
  },
  args: { showHint: true, advancedSearchable: true, placeholder: 'Type a name or email' },
  render: renderPicker(FlotoRequesterEmail, 320),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 'Emma Wilson' } }
export const EmailMode = {
  args: { isEmail: true, modelValue: 'omar.haddad@example.com', showFullDetails: true },
}
export const Disabled = { args: { disabled: true, modelValue: 'Emma Wilson' } }

/** Typing two or more characters searches requesters and lists matches. */
export const SearchAndSee = {
  play: async ({ canvasElement }) => {
    // The component swaps its input while it finishes loading; let it settle and
    // always type into the current, visible one.
    const canvas = within(canvasElement)
    await canvas.findAllByPlaceholderText('Type a name or email')
    await new Promise((r) => setTimeout(r, 1000))
    const input = () => {
      const all = canvas.getAllByPlaceholderText('Type a name or email')
      return all.find((n) => n.offsetParent !== null) || all[0]
    }
    // The product throttles the search (650 ms), so a burst of keys searches a
    // stale term. Pause before the last key, like a person.
    // userEvent.type() clicks first, and the click toggles the popover, which
    // takes focus; focus the field and type with the keyboard instead.
    input().focus()
    await userEvent.keyboard('lu')
    await new Promise((r) => setTimeout(r, 1500))
    input().focus()
    await userEvent.keyboard('c')
    await expectOption(/Lucia Gomez/, 6000)
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoRequesterEmail')
