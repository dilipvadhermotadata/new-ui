import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import MInputGroup from '@ui/components/Input/InputGroup.vue'
import { muteKnownAntWarnings } from './_known-ant-warnings'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

muteKnownAntWarnings()

/**
 * Lays several inputs out as one control, e.g. an operator + value pair in a
 * filter row, or "country code + phone". Use `compact` to join the borders.
 * For a single field with a fixed label use the `addonBefore` / `addonAfter`
 * slots of **Input** instead.
 */
const meta = {
  title: 'Components/Input Group',
  component: MInputGroup,
  argTypes: {
    compact: { control: 'boolean', description: 'Joins children into one bordered control (no gaps).' },
    size: { control: 'inline-radio', options: [undefined, 'small', 'default', 'large'], description: 'Size applied to the group.' },
    default: { control: false, description: 'Inputs / selects to group.', table: { category: 'Slots' } },
  },
  args: { compact: true, size: 'default' },
  render: (args) => ({
    components: { MInputGroup },
    setup() {
      const operator = ref('greater_than')
      const hours = ref('4')
      return { args, operator, hours }
    },
    template: `
      <div style="width:420px">
        <MInputGroup :key="JSON.stringify(args)" v-bind="args">
          <MSelect v-model:value="operator" style="width:45%" :allow-clear="false" :options="[
            { value: 'greater_than', label: 'Greater than' },
            { value: 'less_than', label: 'Less than' },
            { value: 'equal', label: 'Equal to' },
          ]" />
          <MInput v-model="hours" style="width:55%" placeholder="Hours since last update" />
        </MInputGroup>
        <div class="sb-label" style="margin-top:8px">Rule: <code data-testid="rule">{{ operator }} {{ hours }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

const groupSlot = () => [
  hVs(rcVs('MInput'), { placeholder: 'Host', style: 'width:60%' }),
  hVs(rcVs('MInput'), { placeholder: 'Port', style: 'width:40%' }),
]
/** MInputGroup: compact on or off, and sizes. */
export const Compact = {
  render: () => ({
    components: { MInputGroup },
    template: `
      <div class="sb-col" style="width:420px">
        <MInputGroup compact>
          <MInput style="width:30%" model-value="+91" />
          <MInput style="width:70%" model-value="98250 12345" placeholder="Phone number" />
        </MInputGroup>
        <MInputGroup compact>
          <MInput style="width:50%" placeholder="Start IP" model-value="10.20.0.1" />
          <MInput style="width:50%" placeholder="End IP" model-value="10.20.0.254" />
        </MInputGroup>
      </div>`,
  }),
}

/** Without `compact` the children keep their own borders and spacing comes from the grid. */
export const NotCompact = {
  render: () => ({
    components: { MInputGroup },
    template: `
      <div style="width:420px">
        <MInputGroup>
          <MRow :gutter="8">
            <MCol :size="6"><MInput placeholder="First name" model-value="Priya" /></MCol>
            <MCol :size="6"><MInput placeholder="Last name" model-value="Sharma" /></MCol>
          </MRow>
        </MInputGroup>
      </div>`,
  }),
}

/** Interaction test: typing into the grouped input updates its own value independently. */
export const EditGroupedValue = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByPlaceholderText('Hours since last update')
    await userEvent.clear(input)
    await userEvent.type(input, '24')
    await waitFor(() => expect(canvas.getByTestId('rule')).toHaveTextContent('greater_than 24'))
  },
}

export const AllVariants = allVariants({
  component: MInputGroup,
  name: 'MInputGroup',
  slot: groupSlot,
  wrap: width(260),
  sections: [
    section('MInputGroup', 'compact', [false, true], { default: false }),
    section('MInputGroup', 'size', ['small', 'default', 'large'], { default: 'default', props: { compact: true } }),
  ],
})
