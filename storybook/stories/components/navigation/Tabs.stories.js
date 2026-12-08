import { ref, h } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { itemsFor } from '../../_shared/variant-items'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import { waitForIcons } from '@sb/wait-for-icons'
import MTab from '@ui/components/Tabs/Tab.vue'
import MTabPane from '@ui/components/Tabs/TabPane.vue'

/**
 * Tabs switch between views of the same object (request detail sections,
 * settings pages, picker categories). Bind with **`v-model:activeKey`** —
 * `v-model` does nothing. Each `MTabPane` needs a `key` and a `tab` label (or a
 * `#tab` slot for icons/badges); panes can be empty when the content is
 * rendered outside, as most product pages do. Attrs such as `disabled` /
 * `closable` on a pane and `@edit` / `hideAdd` on `MTab` pass through to Ant.
 * Use `MSteps` for a sequential flow and `MRadioGroup` buttons for a small toggle.
 */
const meta = {
  title: 'Components/Tabs',
  component: MTab,
  subcomponents: { MTabPane },
  loaders: [waitForIcons],
  argTypes: {
    activeKey: { control: false, description: 'Ant attr — bind with `v-model:activeKey`' },
    type: { control: 'inline-radio', options: ['line', 'card', 'editable-card'] },
    position: { control: 'inline-radio', options: ['top', 'bottom', 'left', 'right'], description: 'Tab bar position (Ant `tabPosition`)' },
    size: { control: 'inline-radio', options: ['small', 'default', 'large'] },
    animated: { control: 'boolean' },
    tabBarGutter: { control: 'number', description: 'Gap between tabs in px' },
    tabBarStyle: { control: 'object' },
    variant: { control: 'text', description: 'Passed to Ant as-is (no built-in values)' },
    value: { control: 'text', description: 'Legacy: forces `activeKey` (prefer v-model:activeKey)' },
    defaultActive: { control: 'text', description: 'Legacy: forces `activeKey` when `value` is empty' },
    'onUpdate:activeKey': { action: 'update:activeKey', table: { category: 'Events' } },
    onChange: { action: 'change', description: '`(key)`', table: { category: 'Events' } },
    onEdit: { action: 'edit', description: 'editable-card: `(targetKey, "add" | "remove")`', table: { category: 'Events' } },
  },
  args: {
    type: 'line',
    position: 'top',
    size: 'default',
    animated: false,
    onChange: fn(),
    'onUpdate:activeKey': fn(),
  },
  render: (args) => ({
    components: { MTab, MTabPane },
    setup() {
      const active = ref('details')
      return { args, active }
    },
    template: `
      <div style="max-width:720px">
        <MTab v-bind="args" v-model:activeKey="active">
          <MTabPane key="details" tab="Details">Subject, requester, priority and SLA for <b>INC-1042</b>.</MTabPane>
          <MTabPane key="worklog" tab="Work Log">3 work logs · 2h 15m logged.</MTabPane>
          <MTabPane key="approvals" tab="Approvals">Manager approval pending with Rahul Mehta.</MTabPane>
          <MTabPane key="relations" tab="Relations">Linked to PRB-118 and CHG-204.</MTabPane>
        </MTab>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Card = { args: { type: 'card' } }

export const Small = { args: { size: 'small' } }

export const PositionLeft = { args: { position: 'left' } }

export const PositionBottom = { args: { position: 'bottom' } }

/** `#tab` slot for icons and counts (as in the technician/agent picker). */
export const WithIconsAndCounts = {
  render: () => ({
    components: { MTab, MTabPane },
    setup: () => ({ active: ref('team') }),
    template: `
      <MTab v-model:activeKey="active">
        <MTabPane key="team">
          <template #tab><span class="flex items-center gap-1"><MIcon name="users" />Team</span></template>
          Service Desk · 12 technicians
        </MTabPane>
        <MTabPane key="agent">
          <template #tab><span class="flex items-center gap-1"><MIcon name="user" />Agents <MBadge :count="4" /></span></template>
          4 agents online
        </MTabPane>
      </MTab>`,
  }),
}

export const DisabledTab = {
  render: () => ({
    components: { MTab, MTabPane },
    setup: () => ({ active: ref('profile') }),
    template: `
      <MTab v-model:activeKey="active">
        <MTabPane key="profile" tab="Profile">Name, email and contact numbers.</MTabPane>
        <MTabPane key="preference" tab="Preferences">Language, time zone, notifications.</MTabPane>
        <MTabPane key="security" tab="Security" disabled>Requires admin rights.</MTabPane>
      </MTab>`,
  }),
}

/** Many tabs: the bar scrolls and collapses the overflow into a "more" menu. */
export const ManyTabsOverflow = {
  render: () => ({
    components: { MTab, MTabPane },
    setup: () => ({
      active: ref('t0'),
      tabs: ['Details', 'Work Log', 'Approvals', 'Tasks', 'Relations', 'Conversations', 'Audit Trail', 'SLA', 'Attachments', 'Assets', 'Change Impact', 'Release Notes', 'Feedback'],
    }),
    template: `
      <div style="width:520px">
        <MTab v-model:activeKey="active">
          <MTabPane v-for="(t, i) in tabs" :key="'t' + i" :tab="t">{{ t }} content</MTabPane>
        </MTab>
      </div>`,
  }),
}

/** `type="editable-card"`: closable tabs with an add button; handle `@edit`. */
export const EditableCard = {
  args: { onEdit: fn() },
  render: (args) => ({
    components: { MTab, MTabPane },
    setup() {
      let n = 3
      const panes = ref([
        { key: 'v1', title: 'Open Requests' },
        { key: 'v2', title: 'My Group' },
        { key: 'v3', title: 'Overdue', closable: false },
      ])
      const active = ref('v1')
      const onEdit = (targetKey, action) => {
        args.onEdit(targetKey, action)
        if (action === 'add') {
          n += 1
          panes.value.push({ key: 'v' + n, title: 'New View ' + n })
          active.value = 'v' + n
        } else {
          panes.value = panes.value.filter((p) => p.key !== targetKey)
          if (active.value === targetKey) active.value = panes.value[0]?.key
        }
      }
      return { panes, active, onEdit }
    },
    template: `
      <div style="max-width:720px">
        <MTab v-model:activeKey="active" type="editable-card" @edit="onEdit">
          <MTabPane v-for="p in panes" :key="p.key" :tab="p.title" :closable="p.closable">Saved view: {{ p.title }}</MTabPane>
        </MTab>
      </div>`,
  }),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvasElement.querySelector('.ant-tabs-nav-add'))
    await expect(args.onEdit).toHaveBeenCalledWith(expect.anything(), 'add')
    await waitFor(() => expect(canvas.getByText('New View 4')).toBeInTheDocument())
  },
}

/** Interaction test: clicking a tab updates `v-model:activeKey`, fires `change` and shows its pane. */
export const SwitchTab = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('tab', { name: 'Approvals' }))
    await expect(args.onChange).toHaveBeenCalledWith('approvals')
    await expect(args['onUpdate:activeKey']).toHaveBeenCalledWith('approvals')
    await waitFor(() => expect(canvas.getByText(/Manager approval pending/)).toBeVisible())
    await expect(canvas.getByRole('tab', { name: 'Approvals' })).toHaveAttribute('aria-selected', 'true')
  },
}

// ---- All variants -----------------------------------------------------------
/** Three tabs with short content. */
const TabsSample = (props, { attrs }) =>
  h('div', { style: ['left', 'right'].includes(attrs.position) ? 'width:320px;height:130px' : 'width:320px' }, [
    h(MTab, { defaultActive: 'details', ...attrs }, () => [
      h(MTabPane, { key: 'details', tab: 'Details' }, () => 'Details'),
      h(MTabPane, { key: 'worklog', tab: 'Work Log' }, () => 'Work Log'),
      h(MTabPane, { key: 'relations', tab: 'Relations' }, () => 'Relations'),
    ]),
  ])
const tbItems = (prop, values, def) => itemsFor('MTab', prop, values, { default: def })

/** Every option, with how often the product uses each one (usage.json). */
export const AllVariants = allVariants({
  component: TabsSample,
  name: 'MTab',
  intro: `MTab is used ${usageOf('MTab').uses} times with ${usageOf('MTabPane').uses} MTabPane panes. Grey chip = uses in the product code. Red = offered but never used. Amber = written in the product but not an MTab prop.`,
  sections: [
    { title: 'type', items: tbItems('type', ['line', 'card', 'editable-card'], 'line') },
    { title: 'size', items: tbItems('size', ['small', 'default', 'large'], 'default') },
    { title: 'position (tab bar)', items: tbItems('position', ['top', 'bottom', 'left', 'right'], 'top') },
    {
      title: 'tabPosition',
      hint: 'not an MTab prop: the Ant name for position falls through and also works, so the same thing is written two ways',
      items: itemsFor('MTab', 'tabPosition', [], { propsFor: (v) => ({ tabPosition: v }) }),
    },
    { title: 'tabBarGutter (px)', items: tbItems('tabBarGutter', [4, 16, 32]).map((i) => ({ ...i, props: { tabBarGutter: Number(i.label) } })) },
    { title: 'animated', items: tbItems('animated', [false, true], 'false') },
    {
      title: 'States',
      items: [
        {
          label: 'disabled pane',
          component: () =>
            h('div', { style: 'width:320px' }, [
              h(MTab, { defaultActive: 'a' }, () => [h(MTabPane, { key: 'a', tab: 'Details' }, () => 'Details'), h(MTabPane, { key: 'b', tab: 'Approvals', disabled: true }, () => '')]),
            ]),
          props: {},
          count: usageOf('MTabPane').props.disabled?.['(dynamic)'] || 0,
        },
      ],
    },
  ],
})
