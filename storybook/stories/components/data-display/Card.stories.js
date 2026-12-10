import { rulesStory } from '../../_proposed/RulesView'
import { PEOPLE } from '../../_proposed/samples'
import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import { MCard, MCardGrid, MCardMeta } from '@ui/components/Card'
import MTag from '@ui/components/Tags/Tag.vue'
import MAvatar from '@ui/components/Avatar/Avatar.vue'
import { AGENTS, TICKETS, STATUS_TAG } from '@sb/fixtures/data-display.js'

/**
 * Cards group related content (a ticket summary, a KPI, an asset) in a bordered
 * container with an optional header, extra area, cover and action bar.
 * Use `MCardGrid` for tile layouts inside one card and `MCardMeta` for an
 * avatar + title + description block. For collapsible sections use `MCollapse`.
 *
 * Note: `MCard` reads its props once at mount — changing `loading`/`bordered`
 * later does not update it, so re-key the card when they must change.
 */
const meta = {
  title: 'Components/Card',
  component: MCard,
  subcomponents: { MCardGrid, MCardMeta },
  argTypes: {
    bordered: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    hoverable: { control: 'boolean', description: 'Lift on hover' },
    loading: { control: 'boolean', description: 'Show a skeleton instead of the body' },
    shadow: { control: 'boolean', description: 'Adds the `card-shadow` class' },
    type: { control: 'inline-radio', options: [undefined, 'inner'], description: '`inner` for a nested card' },
    headStyle: { control: 'object' },
    bodyStyle: { control: 'object' },
    header: { control: 'text', description: 'Card title', table: { category: 'Slots' } },
    extra: { control: 'text', description: 'Top-right area of the header', table: { category: 'Slots' } },
    actions: { control: false, description: 'Action bar at the bottom (one element per action)', table: { category: 'Slots' } },
    cover: { control: false, description: 'Media above the header', table: { category: 'Slots' } },
    default: { control: 'text', description: 'Card body', table: { category: 'Slots' } },
  },
  args: {
    bordered: true,
    hoverable: false,
    loading: false,
    shadow: false,
    header: 'Open incidents',
    extra: 'View all',
    default: '18 incidents are open, 4 of them breaching SLA in the next hour.',
  },
  render: (args) => ({
    components: { MCard },
    setup: () => ({ args }),
    template: `
      <div style="width:360px">
        <MCard :key="JSON.stringify(args)" v-bind="args">
          <template #header>{{ args.header }}</template>
          <template #extra><a href="javascript:;">{{ args.extra }}</a></template>
          {{ args.default }}
        </MCard>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const BorderedAndBorderless = {
  render: () => ({
    components: { MCard },
    template: `
      <div class="sb-row" style="align-items:stretch;background:#f2f5f8;padding:16px">
        <MCard style="width:260px"><template #header>Bordered</template>Default card with a 1px border.</MCard>
        <MCard :bordered="false" style="width:260px"><template #header>Borderless</template>Use on a tinted background.</MCard>
        <MCard shadow style="width:260px"><template #header>Shadow</template>Elevated with <code>card-shadow</code>.</MCard>
      </div>`,
  }),
}

export const Hoverable = {
  render: () => ({
    components: { MCard },
    template: `
      <div class="sb-row">
        <MCard hoverable style="width:260px">
          <template #header>Knowledge article</template>
          How to configure VPN on Windows 11 — hover to see the lift.
        </MCard>
      </div>`,
  }),
}

export const Loading = {
  render: () => ({
    components: { MCard },
    template: `
      <div style="width:360px">
        <MCard loading><template #header>Ticket summary</template>Loaded content</MCard>
      </div>`,
  }),
}

export const WithActionsAndCover = {
  render: () => ({
    components: { MCard, MCardMeta },
    setup: () => ({ a: AGENTS[0] }),
    template: `
      <div style="width:300px">
        <MCard hoverable>
          <template #cover>
            <div style="height:120px;background:linear-gradient(135deg,#2b7de9,#14a37f);display:flex;align-items:center;justify-content:center;color:#fff">
              <MIcon name="book-open" size="2x" />
            </div>
          </template>
          <MCardMeta :avatar="a.avatar">
            <template #header>Reset your domain password</template>
            Self-service guide · updated 3 days ago by {{ a.name }}
          </MCardMeta>
          <template #actions>
            <MIcon name="thumbs-up" aria-label="Helpful" />
            <MIcon name="pencil" aria-label="Edit" />
            <MIcon name="ellipsis" aria-label="More" />
          </template>
        </MCard>
      </div>`,
  }),
}

export const Inner = {
  render: () => ({
    components: { MCard },
    template: `
      <div style="width:480px">
        <MCard>
          <template #header>Change CHG-1047</template>
          <MCard type="inner" style="margin-bottom:12px"><template #header>Implementation plan</template>Upgrade standby switch first, fail over, then upgrade primary.</MCard>
          <MCard type="inner"><template #header>Rollback plan</template>Restore previous firmware image from TFTP and reboot.</MCard>
        </MCard>
      </div>`,
  }),
}

export const Grid = {
  render: () => ({
    components: { MCard, MCardGrid },
    setup: () => ({
      tiles: [
        { label: 'Open', value: 18, color: '#2b7de9' },
        { label: 'Overdue', value: 4, color: '#d64550' },
        { label: 'Pending', value: 7, color: '#e8833a' },
        { label: 'Resolved today', value: 23, color: '#14a37f' },
      ],
    }),
    template: `
      <div style="width:560px">
        <MCard>
          <template #header>My request summary</template>
          <MCardGrid v-for="t in tiles" :key="t.label" style="width:25%;text-align:center">
            <div :style="{ fontSize: '24px', fontWeight: 600, color: t.color }">{{ t.value }}</div>
            <div class="text-neutral">{{ t.label }}</div>
          </MCardGrid>
        </MCard>
      </div>`,
  }),
}

/** Product pattern: a compact ticket card as used in kanban / list views. */
export const TicketCard = {
  render: () => ({
    components: { MCard, MTag, MAvatar },
    // Assignees as the product names them: two with a photo, one without (shows the letter).
    setup: () => ({ tickets: TICKETS.slice(0, 3), agents: [PEOPLE[0], PEOPLE[7], PEOPLE[1]], STATUS_TAG }),
    template: `
      <div class="sb-row" style="align-items:stretch">
        <MCard v-for="(t, i) in tickets" :key="t.id" hoverable style="width:280px" :body-style="{ padding: '12px 16px' }">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <a href="javascript:;" style="font-weight:600">{{ t.displayName }}</a>
            <MTag :closable="false" :variant="STATUS_TAG[t.status]" rounded>{{ t.status }}</MTag>
          </div>
          <div style="font-weight:500;margin-bottom:10px;min-height:40px">{{ t.subject }}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px" class="text-neutral">
            <span><MIcon name="flag" size="sm" /> {{ t.priority }} · {{ t.createdAt }}</span>
            <MAvatar :size="24" shape="square" :src="agents[i].src" :alt="agents[i].name" :title="'Assigned to ' + agents[i].name">{{ agents[i].src ? '' : agents[i].name[0] }}</MAvatar>
          </div>
        </MCard>
      </div>`,
  }),
}

/** Interaction: re-keying the card switches it from loading skeleton to content. */
export const LoadThenShow = {
  render: () => ({
    components: { MCard },
    setup() {
      const loading = ref(true)
      return { loading }
    },
    template: `
      <div style="width:360px">
        <button type="button" class="ant-btn ant-btn-default" style="margin-bottom:12px" @click="loading = !loading">Toggle loading</button>
        <MCard :key="String(loading)" :loading="loading">
          <template #header>INC-1042</template>
          VPN disconnects every 10 minutes on Windows 11
        </MCard>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvasElement.querySelector('.ant-card-loading-content, .ant-skeleton')).toBeTruthy()
    await userEvent.click(canvas.getByRole('button', { name: /toggle loading/i }))
    await waitFor(async () => expect(await canvas.findByText(/VPN disconnects/)).toBeVisible())
  },
}

/** Bordered, shadow, type and states, with product usage. */
export const Rules = rulesStory('Card')

export const AllVariants = allVariants({
  component: MCard,
  name: 'MCard',
  slot: 'Card body content',
  wrap: box(220),
  sections: [
    { prop: 'bordered', default: 'true', values: [true, false] },
    { prop: 'shadow', default: 'false', values: [false, true] },
    { prop: 'type', default: 'default', values: ['default', 'inner'] },
    { prop: 'hoverable', default: 'false', values: [false, true] },
    { title: 'States', items: [{ label: 'loading', props: { loading: true } }] },
  ],
})

// Last story: CODE SUGGESTED rules (stories/_proposed/rules-code-c.js).
