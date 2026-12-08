import { ref, h } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { itemsFor } from '../../_shared/variant-items'
import { fn, expect, within, waitFor } from 'storybook/test'
import MAffix from '@ui/components/Affix/Affix.vue'

/**
 * Affix pins its content (a tab bar, a section title, a toolbar) when the
 * scroll container scrolls past it. By default it attaches to the product's
 * scroll panel (`.__panel`, `.ps-container` or `.main-detail-scroll`, else
 * `document.body`); pass `getAffixContainer` to use another element.
 * For a permanently fixed bar use CSS `position: sticky` instead.
 */
const meta = {
  title: 'Layout/Affix',
  component: MAffix,
  argTypes: {
    offsetTop: { control: 'number', description: 'Pin when this many px from the container top' },
    offsetBottom: { control: 'number', description: 'Pin when this many px from the container bottom' },
    getAffixContainer: { control: false, description: '`() => HTMLElement` — the scroll container' },
    onChange: { action: 'change', description: '`(affixed: boolean)`', table: { category: 'Events' } },
    default: { control: false, description: 'Content to pin', table: { category: 'Slots' } },
  },
  args: { offsetTop: 0, onChange: fn() },
  render: (args) => ({
    components: { MAffix },
    setup() {
      const scroller = ref(null)
      const affixed = ref(false)
      const onChange = (v) => {
        affixed.value = v
        args.onChange(v)
      }
      const worklogs = Array.from({ length: 14 }, (_, i) => ({
        id: i,
        who: ['Aarav Shah', 'Priya Nair', 'Rahul Mehta'][i % 3],
        text: ['Checked VPN client logs', 'Reset user certificate', 'Escalated to Network Team', 'Updated firewall rule'][i % 4],
      }))
      return { args, scroller, affixed, onChange, worklogs, getContainer: () => scroller.value }
    },
    template: `
      <div ref="scroller" data-testid="scroller" class="sb-frame" style="height:340px;overflow:auto;padding:0">
        <div style="padding:16px">
          <h4>INC-1042 · VPN disconnects every 10 minutes</h4>
          <p style="color:var(--neutral-regular)">Scroll this panel — the Work Log toolbar pins to the top.</p>
        </div>
        <MAffix v-bind="args" :get-affix-container="getContainer" @change="onChange">
          <div data-testid="toolbar" style="display:flex;align-items:center;gap:8px;padding:8px 16px;background:var(--page-background-color);border-bottom:1px solid var(--border-color)">
            <b>Work Log</b>
            <span style="font-size:12px;color:var(--neutral-regular)">{{ affixed ? '(pinned)' : '' }}</span>
            <div style="flex:1" />
            <MButton size="small"><template #icon><MIcon name="plus" class="mr-1" /></template>Add Work Log</MButton>
          </div>
        </MAffix>
        <div v-for="w in worklogs" :key="w.id" style="padding:12px 16px;border-bottom:1px solid var(--border-color)">
          <b>{{ w.who }}</b> — {{ w.text }}
        </div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const WithOffsetTop = { args: { offsetTop: 24 } }

/** Interaction test: scrolling the container fires `change(true)` and pins the toolbar. */
export const PinsOnScroll = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const scroller = canvas.getByTestId('scroller')
    await new Promise((r) => setTimeout(r, 200))
    scroller.scrollTop = 300
    scroller.dispatchEvent(new Event('scroll'))
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith(true))
    await waitFor(() => expect(canvas.getByText('(pinned)')).toBeInTheDocument())
  },
}

// ---- All variants -----------------------------------------------------------
/** A toolbar inside MAffix. On the sheet nothing scrolls, so it shows the resting state. */
const AffixSample = (props, { attrs }) =>
  h('div', { style: 'width:220px;border:1px dashed var(--border-color)' }, [
    h(MAffix, attrs, () =>
      h('div', { style: 'display:flex;gap:8px;align-items:center;padding:6px 8px;border-bottom:1px solid var(--border-color);font-size:12px' }, [h('b', null, 'Work Log'), h('span', { style: 'color:var(--neutral-regular)' }, 'toolbar')]),
    ),
  ])

/** Every option, with how often the product uses each one (usage.json). Scroll behaviour: see "Pins On Scroll". */
export const AllVariants = allVariants({
  component: AffixSample,
  name: 'MAffix',
  intro: 'Affix only changes on scroll, so each sample shows the resting toolbar. Grey chip = uses in the product code. Red = offered but never used.',
  sections: [
    { title: 'offsetTop (px)', prop: 'offsetTop', values: [0, 24, 48] },
    { title: 'offsetBottom (px)', items: itemsFor('MAffix', 'offsetBottom', [0, 24]) },
    {
      title: 'scroll container',
      hint: 'default finds the product panel (.__panel / .ps-container / .main-detail-scroll)',
      items: [
        { label: 'default lookup', props: {}, count: usageOf('MAffix').props.getAffixContainer?.['(not set)'] || 0 },
        { label: 'getAffixContainer', props: { getAffixContainer: () => document.body }, count: usageOf('MAffix').props.getAffixContainer?.['(dynamic)'] || 0 },
      ],
    },
  ],
})
