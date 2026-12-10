import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger, PLAYGROUND_STAGE } from '../../_shared/variant-helpers'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import MTooltip from '@ui/components/Tooltip/Tooltip.vue'
import MButton from '@ui/components/Button/Button.vue'

/**
 * A short, plain-text hint shown on hover/focus — icon-button labels,
 * truncated text, why an action is disabled. The **default slot is the tooltip
 * text** and the `#trigger` slot is the element it attaches to.
 * For interactive or rich content use `MPopover`.
 */
const meta = {
  title: 'Components/Tooltip',
  component: MTooltip,
  argTypes: {
    placement: {
      control: 'select',
      options: [undefined, 'top', 'topLeft', 'topRight', 'bottom', 'bottomLeft', 'bottomRight', 'left', 'leftTop', 'leftBottom', 'right', 'rightTop', 'rightBottom'],
      description: 'Ant default: `top`',
    },
    trigger: { control: 'inline-radio', options: [undefined, 'hover', 'click', 'focus'], description: 'Ant default: `hover`' },
    disabled: { control: 'boolean', description: 'Never show (read once at mount)', table: { defaultValue: { summary: 'false' } } },
    mouseEnterDelay: { control: 'number' },
    mouseLeaveDelay: { control: 'number' },
    overlayClassName: { control: 'text' },
    overlayStyle: { control: 'object' },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    default: { control: 'text', description: 'Tooltip text', table: { category: 'Slots' } },
    triggerSlot: { name: 'trigger', control: false, description: 'Element the tooltip attaches to. Receives `{ show, hide, toggle }`.', table: { category: 'Slots' } },
  },
  args: {
    placement: 'top',
    disabled: false,
    default: 'Assign to me',
  },
  render: (args) => ({
    components: { MTooltip, MButton },
    setup: () => ({ args, stage: PLAYGROUND_STAGE }),
    template: `
      <div :style="stage">
        <MTooltip :key="String(args.disabled) + args.trigger + args.placement" v-bind="args">
          <template #trigger><MButton variant="default" shape="circle" aria-label="Assign to me"><MIcon name="user-check" /></MButton></template>
          {{ args.default }}
        </MTooltip>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Placements = {
  render: () => ({
    components: { MTooltip, MButton },
    setup: () => ({ placements: ['topLeft', 'top', 'topRight', 'left', 'right', 'bottomLeft', 'bottom', 'bottomRight'] }),
    template: `
      <div style="padding:60px 120px;display:grid;grid-template-columns:repeat(4,110px);gap:12px">
        <MTooltip v-for="p in placements" :key="p" :placement="p">
          <template #trigger><MButton variant="default" block>{{ p }}</MButton></template>
          {{ p }}
        </MTooltip>
      </div>`,
  }),
}

/** Truncated ticket subject with the full text in a tooltip. */
export const LongText = {
  render: () => ({
    components: { MTooltip },
    template: `
      <div style="padding:100px 20px 20px">
        <MTooltip :overlay-style="{ maxWidth: '320px' }">
          <template #trigger>
            <div style="width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" tabindex="0">
              INC-1045: Payroll database running slow during month-end batch processing for all regions
            </div>
          </template>
          INC-1045: Payroll database running slow during month-end batch processing for all regions — impacting Finance in Ahmedabad, London and New York.
        </MTooltip>
      </div>`,
  }),
}

/**
 * Disabled buttons don't fire mouse events, so wrap them in a `span` and attach
 * the tooltip to the wrapper to explain *why* the action is unavailable.
 */
export const OnDisabledButton = {
  render: () => ({
    components: { MTooltip, MButton },
    template: `
      <div style="padding:80px 160px">
        <MTooltip>
          <template #trigger>
            <span data-testid="disabled-wrapper" style="display:inline-block;cursor:not-allowed">
              <MButton disabled style="pointer-events:none">Close Request</MButton>
            </span>
          </template>
          Resolve all open tasks before closing this request
        </MTooltip>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.hover(canvas.getByTestId('disabled-wrapper'))
    await waitFor(() => expect(within(document.body).getByRole('tooltip')).toHaveTextContent(/Resolve all open tasks/))
  },
}

export const Disabled = {
  args: { disabled: true, default: 'You should never see this' },
}

export const ClickTrigger = {
  args: { trigger: 'click', default: 'Opened on click' },
}

/** Interaction: hovering the icon button shows the tooltip; leaving hides it. */
export const HoverBehaviour = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    const button = canvas.getByRole('button', { name: /assign to me/i })
    await userEvent.hover(button)
    await waitFor(() => expect(body.getByRole('tooltip')).toHaveTextContent('Assign to me'))
    await userEvent.unhover(button)
    await waitFor(() => expect(body.queryByRole('tooltip')).toBeNull(), { timeout: 3000 })
  },
}

const VsTip = V.defineComponent({
  inheritAttrs: false,
  setup: (_, { attrs }) => () => V.h(MTooltip, attrs, { trigger: () => V.h(MButton, { variant: 'default', size: 'small' }, () => 'Hover'), default: () => 'Tooltip text' }),
})
const PLACEMENTS = ['top', 'topLeft', 'topRight', 'bottom', 'bottomLeft', 'bottomRight', 'left', 'leftTop', 'leftBottom', 'right', 'rightTop', 'rightBottom']

/** Every placement (opened) and trigger, with product usage. */
export const AllVariants = allVariants({
  component: VsTip,
  name: 'MTooltip',
  intro: 'Placements are opened automatically. 846 of 1,061 product tooltips use the default placement (top).',
  sections: [
    { prop: 'placement', default: 'top', values: PLACEMENTS, wrap: autoOpen('hover', '48px 64px') },
    { prop: 'trigger', default: 'hover', values: ['hover', 'click', 'focus'] },
    { title: 'States', items: [{ label: 'disabled', props: { disabled: true }, count: vsUsage.components.MTooltip?.props.disabled?.['(dynamic)'] ?? 0 }] },
  ],
})
