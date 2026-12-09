import { rulesStory } from '../../_proposed/RulesView'
import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import { MCollapse, MCollapsePanel } from '@ui/components/Collapse'

/**
 * Collapse shows and hides grouped content — ticket detail sections, form
 * groups in a drawer, FAQ answers. It is an **accordion by default** (one panel
 * open at a time); pass `:accordion="false"` to allow several. Every
 * `MCollapsePanel` needs a `key`, which `defaultActiveKey` refers to.
 * For tabbed switching between peers use `MTab` instead.
 */
const meta = {
  title: 'Components/Collapse',
  component: MCollapse,
  subcomponents: { MCollapsePanel },
  argTypes: {
    accordion: { control: 'boolean', description: 'Only one panel open at a time', table: { defaultValue: { summary: 'true' } } },
    bordered: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    destroyInactivePanel: { control: 'boolean', description: 'Unmount collapsed panel content', table: { defaultValue: { summary: 'false' } } },
    defaultActiveKey: { control: 'object', description: 'Key (or keys) of panels open on mount' },
    ghost: { control: 'boolean', description: 'Transparent, borderless (passed through to Ant)' },
    onChange: { action: 'change', table: { category: 'Events' } },
    expandIcon: { control: false, description: 'Custom expand icon. Receives `{ isActive }`. Default: chevron that rotates.', table: { category: 'Slots' } },
    default: { control: false, description: '`MCollapsePanel` children. Panel props: `header`, `collapsible` (`header` | `icon` | `disabled`), `showArrow`, `forceRender`; slots `default`, `extra`.', table: { category: 'Slots' } },
  },
  args: {
    accordion: true,
    bordered: true,
    destroyInactivePanel: false,
    ghost: false,
    defaultActiveKey: 'details',
  },
  render: (args) => ({
    components: { MCollapse, MCollapsePanel },
    setup: () => ({ args }),
    template: `
      <div style="width:520px">
        <MCollapse :key="String(JSON.stringify(args.defaultActiveKey)) + '-' + String(args.accordion)" v-bind="args">
          <MCollapsePanel key="details" header="Request details">
            Requester Meera Iyer reports that the VPN client disconnects every 10 minutes on Windows 11.
          </MCollapsePanel>
          <MCollapsePanel key="asset" header="Linked asset">
            LAPTOP-AHM-0381 · Dell Latitude 7440 · Ahmedabad HQ
          </MCollapsePanel>
          <MCollapsePanel key="sla" header="SLA">
            Response due in 45 minutes · Resolution due today at 18:00
          </MCollapsePanel>
        </MCollapse>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const MultipleOpen = {
  args: { accordion: false, defaultActiveKey: ['details', 'sla'] },
}

export const AllCollapsed = { args: { defaultActiveKey: undefined } }

export const DisabledPanel = {
  render: () => ({
    components: { MCollapse, MCollapsePanel },
    template: `
      <div style="width:520px">
        <MCollapse default-active-key="notes">
          <MCollapsePanel key="notes" header="Resolution notes">Restarted the VPN service and updated the client to 7.4.2.</MCollapsePanel>
          <MCollapsePanel key="approval" header="Approvals (none required)" collapsible="disabled">Not shown</MCollapsePanel>
          <MCollapsePanel key="icon" header="Only the arrow toggles this panel" collapsible="icon">Clicking the header text does nothing.</MCollapsePanel>
        </MCollapse>
      </div>`,
  }),
}

export const Borderless = {
  render: () => ({
    components: { MCollapse, MCollapsePanel },
    template: `
      <div class="sb-col" style="width:520px">
        <div class="sb-label">bordered = false</div>
        <MCollapse :bordered="false" default-active-key="a">
          <MCollapsePanel key="a" header="How do I reset my password?">Use the "Forgot password" link on the portal login page.</MCollapsePanel>
          <MCollapsePanel key="b" header="How do I request new software?">Open the Service Catalog and choose "Software Installation".</MCollapsePanel>
        </MCollapse>
        <div class="sb-label">ghost</div>
        <MCollapse ghost default-active-key="a">
          <MCollapsePanel key="a" header="How do I reset my password?">Use the "Forgot password" link on the portal login page.</MCollapsePanel>
          <MCollapsePanel key="b" header="How do I request new software?">Open the Service Catalog and choose "Software Installation".</MCollapsePanel>
        </MCollapse>
      </div>`,
  }),
}

export const WithExtraAndNoArrow = {
  render: () => ({
    components: { MCollapse, MCollapsePanel },
    template: `
      <div style="width:520px">
        <MCollapse default-active-key="tasks">
          <MCollapsePanel key="tasks" header="Tasks">
            <template #extra><MIcon name="plus" aria-label="Add task" /></template>
            2 of 3 tasks completed.
          </MCollapsePanel>
          <MCollapsePanel key="worklog" header="Work log (no arrow)" :show-arrow="false">
            1h 30m logged by Priya Sharma.
          </MCollapsePanel>
        </MCollapse>
      </div>`,
  }),
}

/** Interaction: clicking a header opens it and (accordion) closes the other one. */
export const ExpandBehaviour = {
  args: { defaultActiveKey: 'details' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText(/VPN client disconnects/)).toBeVisible())
    await userEvent.click(canvas.getByText('SLA'))
    await waitFor(() => expect(canvas.getByText(/Response due in 45 minutes/)).toBeVisible())
    const panels = canvasElement.querySelectorAll('.ant-collapse-item')
    await waitFor(() => expect(panels[0]).not.toHaveClass('ant-collapse-item-active'))
    await expect(panels[2]).toHaveClass('ant-collapse-item-active')
  },
}

const vsPanels = () => [
  V.h(MCollapsePanel, { header: 'Panel one' }, () => 'Panel one content'),
  V.h(MCollapsePanel, { header: 'Panel two' }, () => 'Panel two content'),
]

/** Bordered, accordion, icon position and ghost, with product usage. */
export const Rules = rulesStory('Collapse')

export const AllVariants = allVariants({
  component: MCollapse,
  name: 'MCollapse',
  slot: vsPanels,
  base: { defaultActiveKey: 'Panel one' },
  wrap: box(260),
  sections: [
    { prop: 'bordered', default: 'true', values: [true, false] },
    { prop: 'accordion', hint: 'one panel open at a time', default: 'true', values: [true, false] },
    { prop: 'expandIconPosition', default: 'start', values: ['start', 'end'] },
    { prop: 'ghost', hint: 'no background', default: 'false', values: [false, true] },
    { prop: 'destroyInactivePanel', default: 'false', values: [false, true] },
  ],
})

// Last story: CODE SUGGESTED rules (stories/_proposed/rules-code-c.js).
