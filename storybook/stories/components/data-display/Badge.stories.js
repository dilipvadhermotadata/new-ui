import { rulesStory } from '../../_proposed/RulesView'
import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref } from 'vue'
import { expect, userEvent, within } from 'storybook/test'
import MBadge from '@ui/components/Badge/Badge.vue'
import MButton from '@ui/components/Button/Button.vue'

/**
 * Badges show a count or status on top of another element — unread
 * notifications, pending approvals — or a standalone status dot with text.
 * A `count` of 0 hides the badge entirely unless `showZero` is set.
 * For a labelled status chip (Open, Resolved) use `MTag` instead.
 */
const meta = {
  title: 'Components/Badge',
  component: MBadge,
  argTypes: {
    count: { control: 'number', description: 'Number to show. `0` hides the badge unless `showZero`.' },
    dot: { control: 'boolean', description: 'Show a red dot instead of a number' },
    overflowCount: { control: 'number', description: 'Counts above this render as `N+`', table: { defaultValue: { summary: '99' } } },
    showZero: { control: 'boolean' },
    status: {
      control: 'select',
      options: [undefined, 'success', 'processing', 'default', 'error', 'warning'],
      description: 'Standalone status dot',
    },
    text: { control: 'text', description: 'Text next to a status dot' },
    offset: { control: 'object', description: '`[x, y]` offset of the badge' },
    numberStyle: { control: 'object', description: 'Inline style for the count bubble' },
    title: { control: 'text', description: 'Hover title of the count' },
    default: { control: false, description: 'Element the badge sits on', table: { category: 'Slots' } },
    countSlot: { name: 'count', control: false, description: 'Custom badge content (used when `count` is empty)', table: { category: 'Slots' } },
  },
  args: {
    count: 5,
    dot: false,
    overflowCount: 99,
    showZero: false,
    title: 'Unread notifications',
  },
  render: (args) => ({
    components: { MBadge },
    setup: () => ({ args }),
    template: `
      <div style="padding:12px">
        <MBadge v-bind="args">
          <span style="display:inline-flex;width:40px;height:40px;border-radius:8px;background:#eef2f6;align-items:center;justify-content:center;color:#364658">
            <MIcon name="bell" size="lg" />
          </span>
        </MBadge>
      </div>`,
  }),
}
export default meta

export const Playground = {}

const Box = `<span style="display:inline-flex;width:40px;height:40px;border-radius:8px;background:#eef2f6;align-items:center;justify-content:center;color:#364658"><MIcon name="ICON" size="lg" /></span>`

export const Counts = {
  render: () => ({
    components: { MBadge },
    template: `
      <div class="sb-row" style="gap:32px;padding:12px">
        <MBadge :count="3" title="3 unread">${Box.replace('ICON', 'bell')}</MBadge>
        <MBadge :count="12" title="12 pending approvals">${Box.replace('ICON', 'clipboard-check')}</MBadge>
        <MBadge :count="0" title="hidden">${Box.replace('ICON', 'mail')}</MBadge>
        <MBadge :count="0" show-zero title="zero shown">${Box.replace('ICON', 'mail')}</MBadge>
      </div>`,
  }),
}

export const Overflow = {
  render: () => ({
    components: { MBadge },
    template: `
      <div class="sb-row" style="gap:32px;padding:12px">
        <MBadge :count="99">${Box.replace('ICON', 'inbox')}</MBadge>
        <MBadge :count="100">${Box.replace('ICON', 'inbox')}</MBadge>
        <MBadge :count="1250" :overflow-count="999">${Box.replace('ICON', 'inbox')}</MBadge>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('99+')).toBeInTheDocument()
    await expect(canvas.getByText('999+')).toBeInTheDocument()
  },
}

export const Dot = {
  render: () => ({
    components: { MBadge },
    template: `
      <div class="sb-row" style="gap:32px;padding:12px">
        <MBadge dot>${Box.replace('ICON', 'bell')}</MBadge>
        <MBadge dot><a href="javascript:;">New announcements</a></MBadge>
      </div>`,
  }),
}

/** Standalone status dots — no wrapped element, the text sits beside the dot. */
export const Status = {
  render: () => ({
    components: { MBadge },
    template: `
      <div class="sb-col">
        <MBadge status="success" text="Agent online" />
        <MBadge status="processing" text="Discovery scan running" />
        <MBadge status="default" text="Agent offline" />
        <MBadge status="warning" text="SLA at risk" />
        <MBadge status="error" text="SLA violated" />
      </div>`,
  }),
}

export const CustomStyleAndOffset = {
  render: () => ({
    components: { MBadge },
    template: `
      <div class="sb-row" style="gap:32px;padding:12px">
        <MBadge :count="8" :number-style="{ backgroundColor: '#14a37f' }">${Box.replace('ICON', 'circle-check')}</MBadge>
        <MBadge :count="4" :offset="[-4, 4]">${Box.replace('ICON', 'message-square')}</MBadge>
        <MBadge>
          <template #count><MIcon name="clock" style="color:#e8833a" /></template>
          ${Box.replace('ICON', 'file-text')}
        </MBadge>
      </div>`,
  }),
}

/** Interaction: the count updates live and the badge disappears at zero. */
export const LiveCount = {
  render: () => ({
    components: { MBadge, MButton },
    setup() {
      const count = ref(2)
      return { count }
    },
    template: `
      <div class="sb-row" style="gap:24px;padding:12px">
        <MBadge :count="count">${Box.replace('ICON', 'bell')}</MBadge>
        <MButton variant="default" @click="count++">New notification</MButton>
        <MButton variant="default" @click="count = 0">Mark all read</MButton>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvasElement.querySelector('.ant-scroll-number')).toBeTruthy()
    await userEvent.click(canvas.getByRole('button', { name: /new notification/i }))
    await expect(canvasElement.querySelector('.ant-scroll-number').getAttribute('title')).toBe('3')
    await userEvent.click(canvas.getByRole('button', { name: /mark all read/i }))
    await expect(canvasElement.querySelector('.ant-badge')).toBeNull()
  },
}

const vsBadgeTarget = () => V.h('span', { style: 'display:inline-block;width:36px;height:36px;border-radius:6px;background:var(--neutral-lightest)' })

/** Count, dot, status and colour, with product usage. */
export const AllVariants = allVariants({
  component: MBadge,
  name: 'MBadge',
  slot: vsBadgeTarget,
  sections: [
    {
      title: 'count',
      items: [
        { label: 'count=5', props: { count: 5 } },
        { label: 'count=120 (99+)', props: { count: 120 } },
        { label: 'overflowCount=999', props: { count: 1200, overflowCount: 999 }, count: vsUsage.components.MBadge?.props.overflowCount?.['999'] ?? 0 },
        { label: 'count=0 (hidden)', props: { count: 0 } },
        { label: 'showZero', props: { count: 0, showZero: true }, count: vsUsage.components.MBadge?.props.showZero?.true ?? 0 },
      ],
    },
    { prop: 'dot', default: 'false', values: [false, true], props: { count: 3 } },
    { prop: 'status', hint: 'renders a status dot + text, no child', values: ['success', 'processing', 'default', 'error', 'warning'], slot: () => [], props: { text: 'Status' } },
    { prop: 'color', hint: 'falls through to ant Badge', values: ['blue', 'green', 'red', 'orange', 'purple'], props: { count: 7 } },
  ],
})

/** Last on the page: which variant for which use case (CODE SUGGESTED; DEV SUGGESTED has its own page). */
export const Rules = rulesStory('Badge')
