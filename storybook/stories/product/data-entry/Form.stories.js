import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoForm from '@components/_base-form.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Validated form (`FlotoForm`): a vee-validate observer around `MForm`. Submit
 * validates every `FlotoFormItem` inside and emits `submit` only when all pass;
 * otherwise an error notification is shown. A rapid double click submits once.
 * Every slot receives `{ validate, validateSilently, submit, reset }`; override
 * `#submit` for your own buttons. Use this for any create/edit form; a plain
 * `MForm` has no validation.
 */
const meta = {
  title: 'App Components/Forms/Form',
  component: FlotoForm,
  argTypes: {
    layout: { control: 'inline-radio', options: ['vertical', 'horizontal', 'inline'] },
    showNotification: { control: 'boolean', description: 'Error notification when validation fails' },
    onSubmit: { action: 'submit', description: 'All fields valid', table: { category: 'Events' } },
    onReset: { action: 'reset', table: { category: 'Events' } },
    default: { control: false, description: 'Fields', table: { category: 'Slots' } },
    submit: { control: false, description: 'Footer; receives `{ submit, reset, validate }`', table: { category: 'Slots' } },
  },
  args: { layout: 'vertical', showNotification: true, onSubmit: fn(), onReset: fn() },
  render: (args) => ({
    components: { FlotoForm },
    setup() {
      const form = ref({ subject: '', email: '', description: '' })
      return { args, form }
    },
    template: `
      <div style="width:520px">
        <FlotoForm v-bind="args">
          <FlotoFormItem v-model="form.subject" label="Subject" rules="required|max:100" placeholder="Briefly describe the issue" />
          <FlotoFormItem v-model="form.email" label="Requester Email" rules="required|email" placeholder="name@example.com" />
          <FlotoFormItem v-model="form.description" label="Description" type="textarea" rows="3" placeholder="Steps to reproduce, error messages…" />
        </FlotoForm>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Custom footer through `#submit`, using its `submit`/`reset` slot props. */
export const CustomFooter = {
  name: 'Custom footer',
  render: (args) => ({
    components: { FlotoForm },
    setup: () => ({ args, form: ref({ name: 'Network Team', description: 'Routers, switches, VPN' }) }),
    template: `
      <div style="width:520px">
        <FlotoForm v-bind="args">
          <FlotoFormItem v-model="form.name" label="Group Name" rules="required" />
          <FlotoFormItem v-model="form.description" label="Description" />
          <template #submit="{ submit, reset }">
            <MDivider />
            <div class="flex justify-end gap-2">
              <MButton variant="default" @click="reset">Reset</MButton>
              <MButton @click="submit">Update Group</MButton>
            </div>
          </template>
        </FlotoForm>
      </div>`,
  }),
}

/** Submitting empty shows field errors and does not emit `submit`. */
export const ValidationErrors = {
  name: 'Validation errors',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(canvasElement.querySelectorAll('.ant-form-item-explain-error').length).toBeGreaterThan(0))
    expect(args.onSubmit).not.toHaveBeenCalled()
  },
}

/** Filling the required fields and submitting emits `submit` once. */
export const SuccessfulSubmit = {
  name: 'Successful submit',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByPlaceholderText('Briefly describe the issue'), 'Outlook keeps asking for password')
    await userEvent.type(canvas.getByPlaceholderText('name@example.com'), 'sofia.rossi@example.com')
    await userEvent.click(canvas.getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1))
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoForm')
