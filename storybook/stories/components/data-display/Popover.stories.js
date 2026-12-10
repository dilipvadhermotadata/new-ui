import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger, PLAYGROUND_STAGE } from '../../_shared/variant-helpers'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MPopover from '@ui/components/Popover/Popover.vue'
import MButton from '@ui/components/Button/Button.vue'
import { AGENTS } from '@sb/fixtures/data-display.js'

/**
 * A floating card anchored to a trigger, for richer content than a tooltip —
 * a user's contact card, a quick action menu, a short form. Opens on **click**
 * by default. For plain one-line hints use `MTooltip`; for full forms use a
 * drawer or modal.
 *
 * Slots `trigger`, `title`, `content` (and `default`) receive `{ hide, show, toggle }`.
 * The popup renders in `.__panel` when present, otherwise `document.body`.
 */
const meta = {
  title: 'Components/Popover',
  component: MPopover,
  argTypes: {
    trigger: { control: 'inline-radio', options: ['click', 'hover', 'focus', 'contextmenu'], table: { defaultValue: { summary: 'click' } } },
    placement: {
      control: 'select',
      options: ['top', 'topLeft', 'topRight', 'bottom', 'bottomLeft', 'bottomRight', 'left', 'leftTop', 'leftBottom', 'right', 'rightTop', 'rightBottom'],
      table: { defaultValue: { summary: 'bottom' } },
    },
    mouseEnterDelay: { control: 'number' },
    mouseLeaveDelay: { control: 'number' },
    overlayClassName: { control: 'text' },
    overlayStyle: { control: 'object' },
    autoAdjustOverflow: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    destroyTooltipOnHide: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    getPopupContainer: { control: false },
    transitionName: { control: 'text' },
    visible: { control: false, description: 'Declared but unused — open state is internal' },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    triggerSlot: { name: 'trigger', control: false, description: 'Element that opens the popover', table: { category: 'Slots' } },
    title: { control: 'text', description: 'Popover heading', table: { category: 'Slots' } },
    content: { control: 'text', description: 'Popover body', table: { category: 'Slots' } },
  },
  args: {
    trigger: 'click',
    placement: 'bottom',
    autoAdjustOverflow: true,
    destroyTooltipOnHide: true,
    title: 'SLA details',
    content: 'Response due in 45 minutes. Resolution due today at 18:00.',
    onShow: fn(),
    onHide: fn(),
  },
  render: (args) => ({
    components: { MPopover, MButton },
    setup: () => ({ args, stage: PLAYGROUND_STAGE }),
    template: `
      <div :style="stage">
        <MPopover :key="args.trigger + args.placement" v-bind="args">
          <template #trigger><MButton variant="default">View SLA</MButton></template>
          <template #title>{{ args.title }}</template>
          <template #content><div style="max-width:260px">{{ args.content }}</div></template>
        </MPopover>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const HoverTrigger = { args: { trigger: 'hover' } }

export const Placements = {
  render: () => ({
    components: { MPopover, MButton },
    setup: () => ({ placements: ['topLeft', 'top', 'topRight', 'left', 'right', 'bottomLeft', 'bottom', 'bottomRight'] }),
    template: `
      <div style="padding:60px 120px;display:grid;grid-template-columns:repeat(4,110px);gap:12px">
        <MPopover v-for="p in placements" :key="p" :placement="p" trigger="hover">
          <template #trigger><MButton variant="default" block>{{ p }}</MButton></template>
          <template #title>{{ p }}</template>
          <template #content>Placement: {{ p }}</template>
        </MPopover>
      </div>`,
  }),
}

/** Product pattern: user contact card that can close itself via the `hide` slot prop. */
export const UserCard = {
  render: () => ({
    components: { MPopover, MButton },
    setup: () => ({ a: AGENTS[0] }),
    template: `
      <div style="padding:20px 20px 200px">
        Assigned to
        <MPopover placement="bottomLeft">
          <template #trigger><a href="javascript:;">{{ a.name }}</a></template>
          <template #content="{ hide }">
            <div style="display:flex;gap:12px;width:280px">
              <MAvatar :size="48" :src="a.avatar" :alt="a.name" />
              <div style="flex:1">
                <div style="font-weight:600">{{ a.name }}</div>
                <div class="text-neutral">{{ a.role }} · {{ a.group }}</div>
                <div style="margin-top:4px"><MIcon name="mail" size="sm" /> priya.sharma@example.com</div>
                <div style="margin-top:12px;display:flex;gap:8px">
                  <MButton size="small">Reassign</MButton>
                  <MButton size="small" variant="default" @click="hide">Close</MButton>
                </div>
              </div>
            </div>
          </template>
        </MPopover>
      </div>`,
  }),
}

/** Interaction: click opens the popover in document.body; the slot `hide()` closes it. */
export const ClickToOpen = {
  ...UserCard,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    await userEvent.click(canvas.getByText(AGENTS[0].name))
    await waitFor(() => expect(body.getByText(/Service Desk Analyst/)).toBeVisible())
    await userEvent.click(body.getByRole('button', { name: /close/i }))
    await waitFor(() => expect(body.queryByText(/Service Desk Analyst/)).toBeNull())
  },
}

const vsPopTrigger = { trigger: () => V.h(MButton, { variant: 'default', size: 'small' }, () => 'Trigger'), default: () => 'Popover content' }
const VsPopover = V.defineComponent({
  inheritAttrs: false,
  setup: (_, { attrs }) => () => V.h(MPopover, attrs, vsPopTrigger),
})
const PLACEMENTS = ['top', 'topLeft', 'topRight', 'bottom', 'bottomLeft', 'bottomRight', 'left', 'leftTop', 'leftBottom', 'right', 'rightTop', 'rightBottom']

/** Every placement (opened) and trigger, with product usage. */
export const AllVariants = allVariants({
  component: VsPopover,
  name: 'MPopover',
  intro: 'Placements are opened automatically so you can see them. Triggers are interactive: use each one.',
  sections: [
    { prop: 'placement', default: 'bottom', values: PLACEMENTS, wrap: autoOpen('click', '56px 72px') },
    { prop: 'trigger', default: 'click', values: ['click', 'hover', 'focus', 'contextmenu'] },
    { prop: 'arrow', default: 'true', values: [true, false] },
  ],
})
