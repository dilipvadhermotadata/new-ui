import { ref, reactive } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MForm from '@ui/components/Form/Form.vue'
import MFormItem from '@ui/components/Form/FormItem.vue'
import { muteKnownAntWarnings } from './_known-ant-warnings'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

// MSelect's known ant-design-vue deprecation warnings (see _known-ant-warnings.js).
muteKnownAntWarnings()

const PRIORITY_OPTIONS = [
  { value: 'low', text: 'Low' },
  { value: 'medium', text: 'Medium' },
  { value: 'high', text: 'High' },
  { value: 'urgent', text: 'Urgent' },
]
const CATEGORY_OPTIONS = [
  { value: 'network', text: 'Network' },
  { value: 'hardware', text: 'Hardware' },
  { value: 'software', text: 'Software' },
  { value: 'access', text: 'Access Management' },
]

// vee-validate rules as plain functions (the product's string rules come from
// src/validations.js and need the API-loaded translations).
const required = (label) => (v) =>
  (v !== undefined && v !== null && String(v).trim() !== '') || `${label} is required`
const email = (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Enter a valid email address'
const minLength = (label, n) => (v) => !v || String(v).length >= n || `${label} must be at least ${n} characters`

/**
 * `MForm` lays out fields and renders the submit / reset row; `MFormItem` gives
 * each field its label, required mark and help / error text. Neither validates
 * on its own: the product wraps them in **FlotoForm / FlotoFormItem**, which add
 * vee-validate (`VForm` / `VField`). Use those in product screens; use `MForm`
 * directly only for simple, non-validated layouts.
 *
 * Note: `MFormItem` is **required by default** (`required: true`) — pass
 * `:required="false"` for optional fields. `layout` is read once on mount.
 */
const meta = {
  title: 'Components/Form',
  component: MForm,
  subcomponents: { MFormItem },
  argTypes: {
    layout: { control: 'inline-radio', options: ['vertical', 'horizontal', 'inline'], description: 'Label position. Read once when the form mounts.' },
    submitText: { control: 'text' },
    allowReset: { control: 'boolean', description: 'Show the Reset button next to Submit.' },
    resetText: { control: 'text' },
    loading: { control: 'boolean', description: 'Spinner on the Submit button.' },
    hideRequiredMark: { control: 'boolean', description: 'Declared; Ant renders marks from each `MFormItem`.' },
    prefixCls: { control: 'text', table: { defaultValue: { summary: 'ant-form' } } },
    onSubmit: { action: 'submit', table: { category: 'Events' } },
    onReset: { action: 'reset', table: { category: 'Events' } },
    default: { control: false, description: 'Form items.', table: { category: 'Slots' } },
    submit: { control: false, description: '`{ reset }` — replaces the whole Submit / Reset row.', table: { category: 'Slots' } },
    reset: { control: false, description: 'Replaces only the Reset button.', table: { category: 'Slots' } },
  },
  args: {
    layout: 'vertical',
    submitText: 'Submit',
    allowReset: true,
    resetText: 'Reset',
    loading: false,
    onSubmit: fn(),
    onReset: fn(),
  },
  render: (args) => ({
    components: { MForm, MFormItem },
    setup() {
      const form = reactive({ subject: 'Outlook keeps asking for password', requester: 'priya.nair@example.com', priority: 'medium' })
      return { args, form, PRIORITY_OPTIONS }
    },
    template: `
      <div style="max-width:560px">
        <MForm :key="args.layout" v-bind="args">
          <MFormItem label="Subject"><MInput v-model="form.subject" /></MFormItem>
          <MFormItem label="Requester email"><MInput v-model="form.requester" /></MFormItem>
          <MFormItem label="Priority"><MSelect v-model:value="form.priority" :options="PRIORITY_OPTIONS" /></MFormItem>
          <MFormItem label="Notes" :required="false"><MInput type="textarea" :rows="3" placeholder="Optional" /></MFormItem>
        </MForm>
      </div>`,
  }),
}
export default meta

export const Playground = {}

const formSlot = () =>
  hVs(MFormItem, { label: 'Subject' }, { default: () => hVs(rcVs('MInput'), { placeholder: 'Short summary' }) })
const fi = usageOf('MFormItem')
/** MForm layouts and options, plus MFormItem states, with product usage. */
export const AllVariants = allVariants({
  component: MForm,
  name: 'MForm',
  slot: formSlot,
  wrap: width(380),
  sections: [
    section('MForm', 'layout', ['vertical', 'horizontal', 'inline'], { default: 'vertical' }),
    section('MForm', 'hideRequiredMark', [false, true], { default: false }),
    section('MForm', 'allowReset', [false, true], { default: false }),
    section('MForm', 'loading', [false, true], { default: false }),
    {
      ...section('MFormItem', 'validateStatus', ['(none)', 'success', 'warning', 'error', 'validating'], {
        title: 'MFormItem validateStatus',
        default: '(none)',
        itemProps: (v) => (v === '(none)' ? {} : { validateStatus: v, error: v === 'error' ? 'Subject is required' : undefined, hasFeedback: true }),
      }),
      component: MFormItem,
      props: { label: 'Subject' },
      slot: () => hVs(rcVs('MInput'), { placeholder: 'Short summary' }),
      wrap: width(260),
      hint: `MFormItem: ${fi.uses} uses`,
    },
    {
      ...section('MFormItem', 'required', [true, false], { default: true }),
      component: MFormItem,
      props: { label: 'Subject' },
      slot: () => hVs(rcVs('MInput'), { placeholder: 'Short summary' }),
      wrap: width(260),
    },
  ],
})

export const Layouts = {
  render: () => ({
    components: { MForm, MFormItem },
    setup: () => ({ PRIORITY_OPTIONS }),
    template: `
      <div class="sb-col" style="max-width:640px">
        <div class="sb-label">Vertical (default) — label above field</div>
        <div class="sb-frame">
          <MForm layout="vertical">
            <MFormItem label="Subject"><MInput placeholder="Short summary of the issue" /></MFormItem>
            <MFormItem label="Priority"><MSelect :options="PRIORITY_OPTIONS" placeholder="Select priority" /></MFormItem>
          </MForm>
        </div>
        <div class="sb-label">Horizontal — label 25%, field 75%</div>
        <div class="sb-frame">
          <MForm layout="horizontal">
            <MFormItem label="Subject"><MInput placeholder="Short summary of the issue" /></MFormItem>
            <MFormItem label="Priority"><MSelect :options="PRIORITY_OPTIONS" placeholder="Select priority" /></MFormItem>
          </MForm>
        </div>
      </div>`,
  }),
}

export const LabelsAndRequiredMarks = {
  render: () => ({
    components: { MForm, MFormItem },
    template: `
      <div style="max-width:480px">
        <MForm>
          <MFormItem label="Required (default)"><MInput placeholder="Subject" /></MFormItem>
          <MFormItem label="Optional" :required="false"><MInput placeholder="Reference number" /></MFormItem>
          <MFormItem label="With colon" colon :required="false"><MInput placeholder="Asset tag" /></MFormItem>
          <MFormItem :required="false">
            <template #label>
              <span>Custom label slot</span>
              <MTooltip title="Shown to the requester on the portal"><MIcon name="info-circle" class="ml-1 text-neutral-light" /></MTooltip>
            </template>
            <MInput placeholder="Display name" />
          </MFormItem>
          <template #submit><span /></template>
        </MForm>
      </div>`,
  }),
}

export const ValidationStates = {
  render: () => ({
    components: { MForm, MFormItem },
    template: `
      <div style="max-width:480px">
        <MForm>
          <MFormItem label="Error" validate-status="error" error="Subject is required" has-feedback><MInput /></MFormItem>
          <MFormItem label="Warning" validate-status="warning" error="This email is not in the user directory" has-feedback><MInput model-value="j.doe@contractor.io" /></MFormItem>
          <MFormItem label="Success" validate-status="success" has-feedback><MInput model-value="INC-1042" /></MFormItem>
          <MFormItem label="Validating" validate-status="validating" error="Checking for duplicate tickets…" has-feedback><MInput model-value="VPN not connecting" /></MFormItem>
          <template #submit><span /></template>
        </MForm>
      </div>`,
  }),
}

export const CustomSubmitRow = {
  render: (args) => ({
    components: { MForm, MFormItem },
    setup: () => ({ args }),
    template: `
      <div style="max-width:480px">
        <MForm @submit="args.onSubmit">
          <MFormItem label="Reason for closing"><MInput type="textarea" :rows="3" /></MFormItem>
          <template #submit="{ reset }">
            <div class="flex justify-end gap-2">
              <MButton variant="default" @click="reset">Cancel</MButton>
              <MButton type="submit">Close Ticket</MButton>
            </div>
          </template>
        </MForm>
      </div>`,
  }),
}

export const Submitting = { args: { loading: true, submitText: 'Saving' } }

/**
 * A realistic **New Incident** form, validated with vee-validate the same way
 * `FlotoForm` does it (`VForm` + `VField` → `MFormItem :error`).
 */
export const NewIncident = {
  render: (args) => ({
    components: { MForm, MFormItem },
    setup() {
      const submitted = ref(null)
      const rules = {
        subject: (v) => required('Subject')(v) === true ? minLength('Subject', 5)(v) : required('Subject')(v),
        requester: (v) => required('Requester email')(v) === true ? email(v) : required('Requester email')(v),
        priority: required('Priority'),
        category: required('Category'),
        description: required('Description'),
      }
      const onSubmit = (validate, values) =>
        validate().then((r) => {
          if (r.valid) {
            submitted.value = { ...values }
            args.onSubmit(values)
          }
        })
      return { args, rules, onSubmit, submitted, PRIORITY_OPTIONS, CATEGORY_OPTIONS }
    },
    template: `
      <div style="max-width:640px">
        <h4 class="mb-4">New Incident</h4>
        <VForm as="div" v-slot="{ validate, values, resetForm }">
          <MForm submit-text="Create Incident" allow-reset reset-text="Clear" @submit="onSubmit(validate, values)" @reset="resetForm(); submitted = null">
            <VField name="subject" label="Subject" :rules="rules.subject" v-slot="{ value, handleChange, handleBlur, errorMessage }">
              <MFormItem label="Subject" :error="errorMessage" :validate-status="errorMessage ? 'error' : ''">
                <MInput :model-value="value" placeholder="e.g. VPN disconnects every 10 minutes" @update:model-value="handleChange" @blur="handleBlur" />
              </MFormItem>
            </VField>
            <VField name="requester" label="Requester email" :rules="rules.requester" v-slot="{ value, handleChange, handleBlur, errorMessage }">
              <MFormItem label="Requester email" :error="errorMessage" :validate-status="errorMessage ? 'error' : ''">
                <MInput :model-value="value" placeholder="name@company.com" @update:model-value="handleChange" @blur="handleBlur" />
              </MFormItem>
            </VField>
            <MRow :gutter="16">
              <MCol :span="12">
                <VField name="priority" label="Priority" :rules="rules.priority" v-slot="{ value, handleChange, errorMessage }">
                  <MFormItem label="Priority" :error="errorMessage" :validate-status="errorMessage ? 'error' : ''">
                    <MSelect :value="value" :options="PRIORITY_OPTIONS" placeholder="Select priority" @update:value="handleChange" />
                  </MFormItem>
                </VField>
              </MCol>
              <MCol :span="12">
                <VField name="category" label="Category" :rules="rules.category" v-slot="{ value, handleChange, errorMessage }">
                  <MFormItem label="Category" :error="errorMessage" :validate-status="errorMessage ? 'error' : ''">
                    <MSelect :value="value" :options="CATEGORY_OPTIONS" placeholder="Select category" @update:value="handleChange" />
                  </MFormItem>
                </VField>
              </MCol>
            </MRow>
            <VField name="description" label="Description" :rules="rules.description" v-slot="{ value, handleChange, handleBlur, errorMessage }">
              <MFormItem label="Description" :error="errorMessage" :validate-status="errorMessage ? 'error' : ''">
                <MInput type="textarea" :rows="4" :model-value="value" placeholder="What happened, when, and who is affected?" @update:model-value="handleChange" @blur="handleBlur" />
              </MFormItem>
            </VField>
            <VField name="watchers" v-slot="{ value, handleChange }">
              <MFormItem label="Notify (CC)" :required="false">
                <MInput :model-value="value" placeholder="Optional — comma-separated emails" @update:model-value="handleChange" />
              </MFormItem>
            </VField>
          </MForm>
        </VForm>
        <MAlert v-if="submitted" type="success" :closable="false" class="mt-4">
          <template #message>Incident created</template>
          <template #description>{{ submitted.subject }}</template>
        </MAlert>
      </div>`,
  }),
}

/** Submitting the empty form shows an error under every required field. */
export const NewIncidentValidation = {
  ...NewIncident,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Create Incident' }))
    for (const msg of ['Subject is required', 'Requester email is required', 'Priority is required', 'Category is required', 'Description is required']) {
      await waitFor(() => expect(canvas.getByText(msg)).toBeVisible())
    }
    await expect(args.onSubmit).not.toHaveBeenCalled()

    // Fixing a field with a bad value swaps the message.
    const inputs = canvasElement.querySelectorAll('input.ant-input')
    await userEvent.type(inputs[1], 'priya.nair@')
    await userEvent.click(canvas.getByRole('button', { name: 'Create Incident' }))
    await waitFor(() => expect(canvas.getByText('Enter a valid email address')).toBeVisible())
  },
}

/** Filling every required field and submitting creates the incident. */
export const NewIncidentSubmit = {
  ...NewIncident,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    const inputs = canvasElement.querySelectorAll('input.ant-input')
    await userEvent.type(inputs[0], 'VPN disconnects every 10 minutes')
    await userEvent.type(inputs[1], 'priya.nair@example.com')

    const selects = canvasElement.querySelectorAll('.ant-select-selector')
    await userEvent.click(selects[0])
    await userEvent.click(await body.findByText('High', { selector: '.ant-select-item-option-content' }))
    await userEvent.click(selects[1])
    await userEvent.click(await body.findByText('Network', { selector: '.ant-select-item-option-content' }))

    await userEvent.type(canvasElement.querySelector('textarea'), 'Since this morning the GlobalProtect client drops the tunnel. Affects the Pune office.')
    await userEvent.click(canvas.getByRole('button', { name: 'Create Incident' }))
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1))
    await expect(args.onSubmit.mock.calls[0][0]).toMatchObject({ subject: 'VPN disconnects every 10 minutes', priority: 'high', category: 'network' })
    await waitFor(() => expect(canvas.getByText('Incident created')).toBeVisible())
  },
}
