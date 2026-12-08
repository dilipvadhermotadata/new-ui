import { ref } from 'vue'
import { expect, fn, userEvent, within, waitFor } from 'storybook/test'
import FlotoDrawerForm from '@components/crud/_base-drawer-form.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoDrawerForm` is a `FlotoDrawer` wrapped in a validating `FlotoForm`:
 * `submit` only fires once every `FlotoFormItem` rule passes. It is the default
 * create/edit form of `FlotoCrudContainer`, and is used standalone for quick
 * side-panel forms. For a full-page form use `FlotoForm` inside `FlotoFixedView`;
 * for a confirmation use `FlotoConfirmModal`.
 */
const meta = {
  title: 'App Components/Data/Drawer Form',
  component: FlotoDrawerForm,
  argTypes: {
    open: { control: 'boolean', description: 'Controlled open state (alternatively open via the `trigger` slot).' },
    width: { control: 'text', description: 'Drawer width (px number or CSS string).' },
    onSubmit: { action: 'submit', table: { category: 'Events' }, description: 'Form validated successfully.' },
    onCancel: { action: 'cancel', table: { category: 'Events' }, description: 'Drawer closed without saving.' },
    onShow: { action: 'show', table: { category: 'Events' } },
    trigger: { control: false, table: { category: 'Slots' }, description: '`{ open, toggle }` — element that opens the drawer.' },
    header: { control: false, table: { category: 'Slots' } },
    subtitle: { control: false, table: { category: 'Slots' } },
    default: { control: false, table: { category: 'Slots' }, description: 'Form fields. `{ submit }`' },
    actions: { control: false, table: { category: 'Slots' }, description: '`{ submit, hide, validate, reset }`' },
  },
  args: { open: false, width: '480px', onSubmit: fn(), onCancel: fn(), onShow: fn() },
  render: (args) => ({
    setup() {
      const form = ref({ subject: '', requester: '', description: '' })
      return { args, form }
    },
    template: `
      <FlotoDrawerForm v-bind="args">
        <template #trigger="{ open }">
          <MButton id="open-drawer-btn" @click="open">New Incident</MButton>
        </template>
        <template #header>Log an Incident</template>
        <template #subtitle>Raised on behalf of a requester</template>
        <FlotoFormItem v-model="form.subject" label="Subject" rules="required" placeholder="e.g. VPN disconnects every 10 minutes" />
        <FlotoFormItem v-model="form.requester" label="Requester Email" rules="required|email" placeholder="name@example.com" />
        <FlotoFormItem v-model="form.description" label="Description" type="textarea" :rows="4" />
        <template #actions="{ submit, hide }">
          <MButton id="drawer-submit-btn" class="mr-2" @click="submit">Create</MButton>
          <MButton variant="default" @click="hide">Cancel</MButton>
        </template>
      </FlotoDrawerForm>`,
  }),
}
export default meta

const openDrawer = async (canvasElement) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'New Incident' }))
  return waitFor(() => {
    const el = document.querySelector('.ant-drawer-open .ant-drawer-content')
    expect(el).toBeTruthy()
    expect(within(el).getByText('Log an Incident')).toBeVisible()
    return el
  })
}

export const Playground = {}

/** Opened through the `open` prop instead of the trigger. */
export const OpenByProp = {
  args: { open: true },
  play: async () => {
    await waitFor(() => expect(within(document.body).getByText('Log an Incident')).toBeVisible())
  },
}

export const Wide = { args: { open: true, width: '70%' } }

/** Empty submit is blocked by validation; a valid form emits `submit`. */
export const ValidateAndSubmit = {
  play: async ({ canvasElement, args }) => {
    const drawer = await openDrawer(canvasElement)
    const d = within(drawer)
    await userEvent.click(d.getByRole('button', { name: 'Create' }))
    await waitFor(() => expect(drawer.querySelectorAll('.ant-form-item-has-error, .ant-form-item-explain-error').length).toBeGreaterThan(0))
    await expect(args.onSubmit).not.toHaveBeenCalled()

    const [subject, email] = drawer.querySelectorAll('input')
    await userEvent.type(subject, 'Outlook not syncing shared calendar')
    await userEvent.type(email, 'priya.nair@example.com')
    await userEvent.click(d.getByRole('button', { name: 'Create' }))
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1))
  },
}

export const CancelCloses = {
  play: async ({ canvasElement, args }) => {
    const drawer = await openDrawer(canvasElement)
    await userEvent.click(within(drawer).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(args.onCancel).toHaveBeenCalled())
    await waitFor(() => expect(document.querySelector('.ant-drawer-open')).toBeNull())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDrawerForm')
