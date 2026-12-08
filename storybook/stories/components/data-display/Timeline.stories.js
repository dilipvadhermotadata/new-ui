import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import { MTimeline, MTimelineItem } from '@ui/components/Timeline'
import MButton from '@ui/components/Button/Button.vue'
import { AGENTS } from '@sb/fixtures/data-display.js'

/**
 * A vertical sequence of events — ticket activity/audit history, asset
 * location history, approval steps. **`mode` defaults to `alternate`** in
 * `MTimeline`; the product's audit trail uses `mode="left"`.
 * For a step-by-step process with a current step use `MSteps`.
 */
const meta = {
  title: 'Components/Timeline',
  component: MTimeline,
  subcomponents: { MTimelineItem },
  argTypes: {
    mode: { control: 'inline-radio', options: ['left', 'alternate', 'right'], table: { defaultValue: { summary: 'alternate' } } },
    reverse: { control: 'boolean', description: 'Reverse item order' },
    pending: { control: 'text', description: 'Trailing "in progress" item', table: { category: 'Slots' } },
    pendingDot: { control: false, description: 'Custom dot for the pending item', table: { category: 'Slots' } },
    default: { control: false, description: '`MTimelineItem` children. Item prop: `color` (`blue` | `red` | `green` | `gray` | any CSS colour); slot `dot`.', table: { category: 'Slots' } },
  },
  args: { mode: 'left', reverse: false, pending: '' },
  render: (args) => ({
    components: { MTimeline, MTimelineItem },
    setup: () => ({ args }),
    template: `
      <div style="width:560px;padding-top:8px">
        <MTimeline :key="args.mode + args.reverse + !!args.pending" :mode="args.mode" :reverse="args.reverse">
          <MTimelineItem color="green">Request created by Meera Iyer · 10:15 AM</MTimelineItem>
          <MTimelineItem>Assigned to Priya Sharma (Service Desk) · 10:16 AM</MTimelineItem>
          <MTimelineItem color="red">Priority changed Medium → High · 10:30 AM</MTimelineItem>
          <MTimelineItem color="gray">Status changed Open → In Progress · 10:42 AM</MTimelineItem>
          <template v-if="args.pending" #pending>{{ args.pending }}</template>
        </MTimeline>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Default `mode` (`alternate`) when none is passed. */
export const Alternate = { args: { mode: 'alternate' } }
export const Right = { args: { mode: 'right' } }
export const Reversed = { args: { reverse: true } }
export const Pending = { args: { pending: 'Waiting for requester confirmation…' } }

export const Colours = {
  render: () => ({
    components: { MTimeline, MTimelineItem },
    template: `
      <MTimeline mode="left">
        <MTimelineItem color="blue">blue — informational update</MTimelineItem>
        <MTimelineItem color="green">green — completed / approved</MTimelineItem>
        <MTimelineItem color="red">red — SLA violated / rejected</MTimelineItem>
        <MTimelineItem color="gray">gray — system / inactive</MTimelineItem>
        <MTimelineItem color="#8e5ad6">#8e5ad6 — custom colour</MTimelineItem>
      </MTimeline>`,
  }),
}

/** Product pattern: ticket activity history with custom dots and field diffs. */
export const TicketActivityHistory = {
  render: () => ({
    components: { MTimeline, MTimelineItem },
    setup: () => ({
      a: AGENTS,
      events: [
        { icon: 'circle-plus', color: '#14a37f', who: 'Meera Iyer', what: 'created the request', when: 'Today, 10:15 AM', detail: 'Via Self-Service Portal' },
        { icon: 'user-check', color: '#2b7de9', who: 'System', what: 'assigned the request to Priya Sharma', when: 'Today, 10:16 AM', detail: 'Rule: Round-robin · Service Desk' },
        { icon: 'flag', color: '#d64550', who: 'Priya Sharma', what: 'updated Priority', when: 'Today, 10:30 AM', from: 'Medium', to: 'High' },
        { icon: 'message-square', color: '#2b7de9', who: 'Priya Sharma', what: 'replied to the requester', when: 'Today, 10:42 AM', detail: 'Pushed VPN client 7.4.2…' },
        { icon: 'circle-check', color: '#14a37f', who: 'Priya Sharma', what: 'updated Status', when: 'Today, 11:35 AM', from: 'In Progress', to: 'Resolved' },
      ],
    }),
    template: `
      <div style="width:600px">
        <MTimeline mode="left">
          <MTimelineItem v-for="(e, i) in events" :key="i">
            <template #dot><MIcon :name="e.icon" :style="{ color: e.color }" /></template>
            <div><b>{{ e.who }}</b> {{ e.what }} <small class="text-neutral">· {{ e.when }}</small></div>
            <div v-if="e.from" style="margin-top:2px">
              <del class="text-neutral">{{ e.from }}</del> <MIcon name="arrow-right" size="sm" /> <b>{{ e.to }}</b>
            </div>
            <div v-else class="text-neutral" style="margin-top:2px">{{ e.detail }}</div>
          </MTimelineItem>
        </MTimeline>
      </div>`,
  }),
}

/** Interaction: logging a new activity appends an item to the timeline. */
export const AppendActivity = {
  render: () => ({
    components: { MTimeline, MTimelineItem, MButton },
    setup() {
      const items = ref(['Request created by Meera Iyer', 'Assigned to Priya Sharma'])
      const add = () => items.value.push(`Work log added (${items.value.length - 1}h)`)
      return { items, add }
    },
    template: `
      <div style="width:480px">
        <MButton size="small" style="margin-bottom:16px" @click="add">Add work log</MButton>
        <MTimeline mode="left">
          <MTimelineItem v-for="(t, i) in items" :key="i">{{ t }}</MTimelineItem>
        </MTimeline>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvasElement.querySelectorAll('.ant-timeline-item')).toHaveLength(2)
    await userEvent.click(canvas.getByRole('button', { name: /add work log/i }))
    await waitFor(async () => expect(await canvas.findByText('Work log added (1h)')).toBeVisible())
    await expect(canvasElement.querySelectorAll('.ant-timeline-item')).toHaveLength(3)
  },
}

const vsItems = () => [
  V.h(MTimelineItem, null, () => 'Request created'),
  V.h(MTimelineItem, { color: 'green' }, () => 'Assigned to Priya'),
  V.h(MTimelineItem, { color: 'red' }, () => 'SLA breached'),
]
const vsColorTimeline = (color) => V.defineComponent({
  setup: () => () => V.h(MTimeline, { mode: 'left' }, () => [V.h(MTimelineItem, { color }, () => color), V.h(MTimelineItem, { color }, () => color)]),
})

/** Modes and item colours, with product usage. */
export const AllVariants = allVariants({
  component: MTimeline,
  name: 'MTimeline',
  slot: vsItems,
  wrap: box(300),
  sections: [
    { prop: 'mode', hint: 'MTimeline defaults to alternate', default: 'alternate', values: ['alternate', 'left', 'right'] },
    { prop: 'reverse', default: 'false', values: [false, true] },
    {
      title: 'MTimelineItem color',
      items: ['blue', 'green', 'red', 'gray'].map((c) => ({ label: c, component: vsColorTimeline(c), count: c === 'blue' ? vsUsage.components.MTimelineItem?.props.color?.['(not set)'] ?? 0 : 0 })),
    },
  ],
})
