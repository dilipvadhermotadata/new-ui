import { ref, h } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { itemsFor } from '../../_shared/variant-items'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import { waitForIcons } from '@sb/wait-for-icons'
import MSteps from '@ui/components/Steps/Steps.vue'
import MStep from '@ui/components/Steps/Step.vue'

/**
 * Steps shows progress through a multi-step flow — CSV import, template
 * wizards, approval stages. `active` is the zero-based current step and
 * `status` the state of that step (`error` when validation fails). Each
 * `MStep` takes `title`, `description`, `subTitle`, `disabled` and an optional
 * per-step `status`, plus `#title` / `#description` / `#icon` slots.
 * Other attrs (`type`, `progressDot`, `labelPlacement`, `@change`) pass through
 * to Ant's Steps; `@change` makes steps clickable.
 * For simple page sections use `MTab` instead.
 */
const meta = {
  title: 'Components/Steps',
  component: MSteps,
  subcomponents: { MStep },
  loaders: [waitForIcons],
  argTypes: {
    active: { control: { type: 'number', min: 0, max: 3 }, description: 'Zero-based index of the current step' },
    initialActive: { control: 'number', description: 'Number shown on the first step (Ant `initial`)' },
    direction: { control: 'inline-radio', options: [undefined, 'horizontal', 'vertical'] },
    size: { control: 'inline-radio', options: [undefined, 'default', 'small'] },
    status: { control: 'inline-radio', options: [undefined, 'wait', 'process', 'finish', 'error'], description: 'Status of the current step' },
    type: { control: 'inline-radio', options: [undefined, 'default', 'navigation'], description: 'Ant attr' },
    labelPlacement: { control: 'inline-radio', options: [undefined, 'horizontal', 'vertical'], description: 'Ant attr' },
    progressDot: { control: 'boolean', description: 'Ant attr: dot style' },
    onChange: { action: 'change', description: '`(current)` — makes steps clickable', table: { category: 'Events' } },
  },
  args: { active: 1 },
  render: (args) => ({
    components: { MSteps, MStep },
    setup: () => ({ args }),
    template: `
      <MSteps v-bind="args">
        <MStep title="Upload CSV" description="requests.csv · 248 rows" />
        <MStep title="Map Fields" description="Match columns to request fields" />
        <MStep title="Preview" description="Review before import" />
        <MStep title="Import" />
      </MSteps>`,
  }),
}
export default meta

export const Playground = {}

export const Vertical = { args: { direction: 'vertical', active: 2 } }

export const Small = { args: { size: 'small' } }

export const Statuses = {
  render: () => ({
    components: { MSteps, MStep },
    template: `
      <div class="sb-col" style="gap:28px">
        <div><div class="sb-label">active=1 status="process" (default)</div>
          <MSteps :active="1"><MStep title="Upload" /><MStep title="Map Fields" /><MStep title="Preview" /></MSteps></div>
        <div><div class="sb-label">active=1 status="error" — mapping failed</div>
          <MSteps :active="1" status="error"><MStep title="Upload" /><MStep title="Map Fields" description="2 required fields unmapped" /><MStep title="Preview" /></MSteps></div>
        <div><div class="sb-label">active=2 status="finish" — all done</div>
          <MSteps :active="2" status="finish"><MStep title="Upload" /><MStep title="Map Fields" /><MStep title="Preview" /></MSteps></div>
        <div><div class="sb-label">per-step status + disabled</div>
          <MSteps :active="1">
            <MStep title="Requested" status="finish" />
            <MStep title="Manager Approval" status="process" description="Waiting on Rahul Mehta" />
            <MStep title="IT Approval" status="wait" disabled />
          </MSteps></div>
      </div>`,
  }),
}

export const ProgressDot = { args: { progressDot: true, active: 2 } }

export const WithIcons = {
  render: () => ({
    components: { MSteps, MStep },
    template: `
      <MSteps :active="1">
        <MStep title="Submitted"><template #icon><MIcon name="check-circle" size="xl" /></template></MStep>
        <MStep title="In Progress"><template #icon><MIcon name="circle-notch" size="xl" spin /></template></MStep>
        <MStep title="Resolved"><template #icon><MIcon name="lucide-ticket" size="xl" /></template></MStep>
      </MSteps>`,
  }),
}

/** Clickable wizard steps, like the document-template wizard (`@change` → go to step). */
const clickableRender = (args) => ({
  components: { MSteps, MStep },
  setup() {
    const current = ref(0)
    const onChange = (v) => {
      current.value = v
      args.onChange(v)
    }
    return { current, onChange }
  },
  template: `
    <div style="max-width:560px">
      <MSteps :active="current" @change="onChange">
        <MStep title="Template Details" />
        <MStep title="Document Setup" />
        <MStep title="Review" />
      </MSteps>
      <p class="mt-3" data-testid="current">Current step: {{ current + 1 }}</p>
    </div>`,
})

export const Clickable = { args: { onChange: fn() }, render: clickableRender }

/** Interaction test: clicking a step title emits `change` with its index. */
export const ClickStep = {
  args: { onChange: fn() },
  render: clickableRender,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByText('Review'))
    await expect(args.onChange).toHaveBeenCalledWith(2)
    await waitFor(() => expect(canvas.getByTestId('current')).toHaveTextContent('Current step: 3'))
  },
}

// ---- All variants -----------------------------------------------------------
/** Three steps; the second one is current. */
const StepsSample = (props, { attrs }) =>
  h('div', { style: attrs.direction === 'vertical' ? 'width:200px' : 'width:420px' }, [
    h(MSteps, { active: 1, ...attrs }, () => [
      h(MStep, { title: 'Upload', status: props.stepStatus }),
      h(MStep, { title: 'Map', status: props.stepStatus }),
      h(MStep, { title: 'Import' }),
    ]),
  ])
StepsSample.props = ['stepStatus']
const stItems = (prop, values, def) => itemsFor('MSteps', prop, values, { default: def })

/** Every option, with how often the product uses each one (usage.json). */
export const AllVariants = allVariants({
  component: StepsSample,
  name: 'MSteps',
  intro: 'Grey chip = uses in the product code. Red = offered but never used. Amber = written in the product but not an MSteps prop.',
  sections: [
    { title: 'direction', items: stItems('direction', ['horizontal', 'vertical'], 'horizontal') },
    { title: 'size', items: stItems('size', ['default', 'small'], 'default') },
    { title: 'status (current step)', items: stItems('status', ['wait', 'process', 'finish', 'error'], 'process') },
    {
      title: 'MStep status (one step)',
      items: itemsFor('MStep', 'status', ['wait', 'process', 'finish', 'error'], { propsFor: (v) => ({ stepStatus: v }) }),
    },
    { title: 'Ant attrs passed through', items: [
      { label: 'progressDot', props: { progressDot: true }, count: 0 },
      { label: "type='navigation'", props: { type: 'navigation' }, count: 0 },
      { label: "labelPlacement='vertical'", props: { labelPlacement: 'vertical' }, count: 0 },
    ] },
    {
      title: 'current',
      hint: 'not an MSteps prop: it falls through to Ant and overrides active (two ways to say the same thing)',
      items: [{ label: 'current', props: { current: 2 }, count: usageOf('MSteps').props.current?.['(dynamic)'] || 0, invalid: true }],
    },
  ],
})
