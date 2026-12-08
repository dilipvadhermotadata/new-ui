import { ref, h, resolveComponent } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { itemsFor } from '../../_shared/variant-items'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import { waitForIcons } from '@sb/wait-for-icons'
import MFloatButton from '@ui/components/FloatButton/FloatButton.vue'
import MFloatButtonGroup from '@ui/components/FloatButton/FloatButtonGroup.vue'

/**
 * Floating action button pinned to a page corner, for the one global action on
 * a canvas-like page (e.g. "Create" on dashboards). `MFloatButtonGroup` fans out
 * related actions; `backdrop` dims the page while it is open and `Esc` closes it.
 * Inside a normal list/form page use a regular `MButton` instead.
 *
 * Both wrap Ant Design Vue's `FloatButton` and pass every attribute through.
 * A button with a `description` becomes a labelled pill (square shape).
 * The buttons are `position: fixed`; stories place them in a framed area.
 */
const meta = {
  title: 'Components/FloatButton',
  loaders: [waitForIcons],
  component: MFloatButton,
  subcomponents: { MFloatButtonGroup },
  argTypes: {
    type: { control: 'inline-radio', options: ['default', 'primary'], description: 'Ant attr: colour style' },
    shape: { control: 'inline-radio', options: [undefined, 'circle', 'square'], description: 'Defaults to `circle`, or `square` when labelled' },
    description: { control: 'text', description: 'Label text. When set the button renders as a pill.' },
    tooltip: { control: 'text', description: 'Ant attr: hover tooltip' },
    href: { control: 'text', description: 'Ant attr: render as a link' },
    badge: { control: 'object', description: 'Ant attr: `{ count, dot }`' },
    icon: { control: false, description: 'Icon slot', table: { category: 'Slots' } },
    onClick: { action: 'click', table: { category: 'Events' } },
  },
  args: { type: 'primary', tooltip: 'Create request', onClick: fn() },
  decorators: [
    // The All variants sheet lays the buttons out inline, so it skips the pinned-corner frame.
    (story, context) => (context.name === 'All variants' ? { template: '<story />' } : {
      template: `
        <div class="sb-frame" style="position:relative;height:320px;transform:translateZ(0);overflow:hidden">
          <div style="color:var(--neutral-regular)">Dashboard canvas — the float button is pinned to the bottom-right corner.</div>
          <story />
        </div>`,
    }),
  ],
  render: (args) => ({
    components: { MFloatButton },
    setup: () => ({ args }),
    template: `
      <MFloatButton v-bind="args">
        <template #icon><MIcon name="plus" /></template>
      </MFloatButton>`,
  }),
}
export default meta

export const Playground = {}

export const Labelled = { args: { description: 'Create Dashboard', tooltip: undefined } }

export const DefaultType = { args: { type: 'default', tooltip: 'Help' }, render: (args) => ({
  components: { MFloatButton },
  setup: () => ({ args }),
  template: '<MFloatButton v-bind="args"><template #icon><MIcon name="info-circle" /></template></MFloatButton>',
}) }

export const WithBadge = {
  args: { type: 'default', tooltip: 'Notifications', badge: { count: 5 } },
  render: (args) => ({
    components: { MFloatButton },
    setup: () => ({ args }),
    template: '<MFloatButton v-bind="args"><template #icon><MIcon name="bell" /></template></MFloatButton>',
  }),
}

/** Group of actions laid out vertically (always visible, no trigger). */
export const Group = {
  render: () => ({
    components: { MFloatButton, MFloatButtonGroup },
    template: `
      <MFloatButtonGroup shape="circle">
        <MFloatButton tooltip="Refresh"><template #icon><MIcon name="sync" /></template></MFloatButton>
        <MFloatButton tooltip="Export"><template #icon><MIcon name="download" /></template></MFloatButton>
        <MFloatButton type="primary" tooltip="Create"><template #icon><MIcon name="plus" /></template></MFloatButton>
      </MFloatButtonGroup>`,
  }),
}

const menuRender = (args) => ({
  components: { MFloatButton, MFloatButtonGroup },
  setup() {
    const open = ref(args.open ?? false)
    return { args, open }
  },
  template: `
    <MFloatButtonGroup v-model:open="open" trigger="click" type="primary" :backdrop="args.backdrop" @update:open="args['onUpdate:open']">
      <template #icon><MIcon name="plus" /><span class="sr-only">Create</span></template>
      <MFloatButton description="Create Dashboard" @click="args.onPick('dashboard')">
        <template #icon><MIcon name="lucide-blocks" /></template>
      </MFloatButton>
      <MFloatButton description="Create Widget" @click="args.onPick('widget')">
        <template #icon><MIcon name="lucide-activity" /></template>
      </MFloatButton>
    </MFloatButtonGroup>`,
})

/** Click-triggered menu with labelled actions, as on the Dashboard page. Open by default. */
export const MenuWithBackdrop = {
  args: { open: true, backdrop: true, onPick: fn(), 'onUpdate:open': fn() },
  render: menuRender,
}

/** Interaction test: the trigger opens the menu, and Esc closes it again. */
export const OpenAndClose = {
  args: { open: false, backdrop: true, onPick: fn(), 'onUpdate:open': fn() },
  render: menuRender,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvasElement.querySelector('.m-float-btn-group > .ant-float-btn')
    await userEvent.click(trigger)
    await waitFor(() => expect(canvas.getByText('Create Widget')).toBeVisible())
    await expect(args['onUpdate:open']).toHaveBeenCalledWith(true)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(canvasElement.querySelector('.m-float-btn-backdrop')).toBeNull())
  },
}

// Float buttons are position:fixed; on the sheet they sit inline instead.
// Small wrappers put the glyph in the #icon slot (the sheet only fills the default slot).
const icon = (name) => h(resolveComponent("MIcon"), { name })
const FB = (props, { attrs }) => h(MFloatButton, { style: "position:static", ...attrs }, { icon: () => icon(props.iconName || "plus") })
FB.props = ["iconName"]
const FBG = (props, { attrs }) =>
  h(MFloatButtonGroup, { style: "position:static", type: "primary", ...attrs }, {
    icon: () => icon("plus"),
    default: () => [h(FB, { iconName: "download" }), h(FB, { iconName: "sync" })],
  })
const groupCount = (prop, v, def) => itemsFor("MFloatButtonGroup", prop, [v], { default: def, showInvalid: false })[0].count

/** Every type, shape and option, with how often the product uses each one (usage.json). */
export const AllVariants = allVariants({
  component: FB,
  name: "MFloatButton",
  intro:
    "Shown inline here; in the product they are pinned to a page corner. Grey chip = uses in the product code. Red = offered but never used.",
  sections: [
    { title: "type", items: itemsFor("MFloatButton", "type", ["default", "primary"], { default: "default" }) },
    {
      title: "shape",
      hint: "circle unless a description is set; both product uses have a description, so they render square",
      items: [
        { label: "circle", props: { shape: "circle" }, count: 0 },
        { label: "square", props: { shape: "square" }, count: usageOf("MFloatButton").props.description?.["(dynamic)"] || 0 },
      ],
    },
    {
      title: "Labelled (description)",
      hint: "a description turns the button into a square pill",
      items: [
        { label: "default", props: { description: "Create Dashboard", iconName: "lucide-blocks" }, count: usageOf("MFloatButton").props.description?.["(dynamic)"] || 0 },
        { label: "primary", props: { type: "primary", description: "Create Widget", iconName: "lucide-activity" }, count: 0 },
      ],
    },
    {
      title: "With badge",
      items: [
        { label: "count", props: { badge: { count: 5 }, iconName: "bell" }, count: 0 },
        { label: "dot", props: { badge: { dot: true }, iconName: "bell" }, count: 0 },
      ],
    },
    {
      title: "MFloatButtonGroup",
      hint: "group of related actions (used once in the product)",
      component: FBG,
      items: [
        { label: "trigger=click", props: { trigger: "click" }, count: groupCount("trigger", "click") },
        { label: "trigger=hover", props: { trigger: "hover" }, count: groupCount("trigger", "hover") },
        { label: "backdrop", props: { trigger: "click", backdrop: true }, count: groupCount("backdrop", "true") },
        { label: "always open (no trigger)", props: {}, count: 0 },
      ],
    },
  ],
})
