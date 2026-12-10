import { rulesStory } from '../../_proposed/RulesView'
import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MDrawer from '@ui/components/Drawer/Drawer.vue'

/**
 * A panel that slides in from an edge for side work that keeps the page in view:
 * ticket quick-view, filters, bulk edit, related assets. Control it with
 * **`:open` + `@close`** — the visibility is taken straight from the `open` prop,
 * so the built-in "Open Drawer" trigger only works if you also flip `open`.
 * Default width is `45%` (right/left) and height `180` (top/bottom); content is
 * destroyed on close and nested drawers don't push their parent (`push: false`).
 * For a short blocking decision use `MModal`.
 */
const meta = {
  title: 'Components/Drawer',
  component: MDrawer,
  argTypes: {
    open: { control: 'boolean', description: 'Visibility (controlled).' },
    placement: { control: 'inline-radio', options: ['right', 'left', 'top', 'bottom'] },
    width: { control: 'text', description: 'Width for left/right (px number or CSS string).' },
    height: { control: 'text', description: 'Height for top/bottom.' },
    closable: { control: 'boolean', description: 'Show the × close button.' },
    push: { control: 'boolean', description: 'Push the parent drawer when a child opens.' },
    defaultOpen: { control: false },
    onClose: { action: 'close', description: 'Ant event (× / mask / Esc) — set `open` to false here.', table: { category: 'Events' } },
    title: { control: false, description: 'Header (default "Drawer Heading").', table: { category: 'Slots' } },
    footer: { control: false, table: { category: 'Slots' } },
    extra: { control: false, description: 'Header-right actions.', table: { category: 'Slots' } },
    trigger: { control: false, description: '`{ open, close, toggle }` — see note above.', table: { category: 'Slots' } },
  },
  args: {
    placement: 'right',
    width: '45%',
    height: 180,
    closable: true,
    onClose: fn(),
  },
  render: (args) => ({
    components: { MDrawer },
    setup() {
      const open = ref(false)
      const close = () => {
        open.value = false
        args.onClose()
      }
      // Read the args live (a copy made here would ignore later Controls changes).
      const props = V.computed(() => { const { onClose, ...rest } = args; return rest })
      return { props, open, close }
    },
    template: `
      <MDrawer v-bind="props" :open="open" @close="close">
        <template #trigger><MButton @click="open = true">Quick View</MButton></template>
        <template #title><h4 class="mb-0">INC-1042 · VPN disconnects every 10 minutes</h4></template>
        <dl class="grid gap-y-2" style="grid-template-columns: 140px 1fr">
          <dt class="text-neutral-light">Requester</dt><dd class="m-0">Priya Nair</dd>
          <dt class="text-neutral-light">Status</dt><dd class="m-0">In Progress</dd>
          <dt class="text-neutral-light">Priority</dt><dd class="m-0">High</dd>
          <dt class="text-neutral-light">Technician group</dt><dd class="m-0">Network Support</dd>
          <dt class="text-neutral-light">Due by</dt><dd class="m-0">04/12/2026 06:30 PM</dd>
        </dl>
      </MDrawer>`,
  }),
}
export default meta

export const Playground = {}

const openWith = (name) => async ({ canvasElement }) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name }))
  await waitFor(() => expect(document.querySelector('.ant-drawer-open .ant-drawer-content')).toBeTruthy())
}

export const Opened = { play: openWith('Quick View') }

export const Placements = {
  render: () => ({
    components: { MDrawer },
    setup() {
      const placement = ref(null)
      return { placement, list: ['right', 'left', 'top', 'bottom'] }
    },
    template: `
      <div class="sb-row">
        <MDrawer v-for="p in list" :key="p" :placement="p" :open="placement === p" @close="placement = null">
          <template #trigger><MButton variant="default" @click="placement = p">{{ p }}</MButton></template>
          <template #title><h4 class="mb-0">Filters ({{ p }})</h4></template>
          <p class="m-0">Status: Open, In Progress · Priority: High, Urgent · Group: Network Support</p>
        </MDrawer>
      </div>`,
  }),
  play: openWith('left'),
}

export const Widths = {
  render: () => ({
    components: { MDrawer },
    setup() {
      const width = ref(null)
      return { width, list: [360, 600, '45%', '80%'] }
    },
    template: `
      <div class="sb-row">
        <MDrawer v-for="w in list" :key="w" :width="w" :open="width === w" @close="width = null">
          <template #trigger><MButton variant="default" @click="width = w">Width {{ w }}</MButton></template>
          <template #title><h4 class="mb-0">Width {{ w }}</h4></template>
          <p class="m-0">Related assets for INC-1042.</p>
        </MDrawer>
      </div>`,
  }),
  play: openWith('Width 360'),
}

/** Footer + header `extra` slots: the bulk-edit pattern. */
export const WithFooter = {
  render: (args) => ({
    components: { MDrawer },
    setup() {
      const open = ref(false)
      return { args, open }
    },
    template: `
      <MDrawer :open="open" width="480" @close="open = false">
        <template #trigger><MButton @click="open = true">Bulk Edit (3)</MButton></template>
        <template #title><h4 class="mb-0">Edit 3 requests</h4></template>
        <template #extra><MTag :closable="false">3 selected</MTag></template>
        <MForm layout="vertical">
          <MFormItem label="Status"><MSelect :options="[{ value: 'open', text: 'Open' }, { value: 'pending', text: 'Pending' }, { value: 'resolved', text: 'Resolved' }]" placeholder="Keep current" /></MFormItem>
          <MFormItem label="Technician" :required="false"><MInput placeholder="Keep current" /></MFormItem>
          <template #submit><span /></template>
        </MForm>
        <template #footer>
          <div class="flex justify-end gap-2">
            <MButton variant="default" @click="open = false">Cancel</MButton>
            <MButton @click="open = false">Update</MButton>
          </div>
        </template>
      </MDrawer>`,
  }),
  play: openWith('Bulk Edit (3)'),
}

/** A drawer opened from inside another drawer; the parent is not pushed. */
export const Nested = {
  render: () => ({
    components: { MDrawer },
    setup() {
      const outer = ref(false)
      const inner = ref(false)
      return { outer, inner }
    },
    template: `
      <MDrawer :open="outer" width="640" @close="outer = false">
        <template #trigger><MButton @click="outer = true">Open Request</MButton></template>
        <template #title><h4 class="mb-0">INC-1042</h4></template>
        <p>Linked asset: <b>LAPTOP-PUN-0231</b></p>
        <MDrawer :open="inner" width="420" @close="inner = false">
          <template #trigger><MButton variant="default" @click="inner = true">View Asset</MButton></template>
          <template #title><h4 class="mb-0">LAPTOP-PUN-0231</h4></template>
          <p class="m-0">Dell Latitude 7440 · Assigned to Priya Nair · Warranty until 03/2028</p>
        </MDrawer>
      </MDrawer>`,
  }),
  play: async (ctx) => {
    await openWith('Open Request')(ctx)
    const body = within(document.body)
    await userEvent.click(await body.findByRole('button', { name: 'View Asset' }))
    await waitFor(() => expect(body.getByText(/Dell Latitude 7440/)).toBeVisible())
  },
}

export const NotClosable = { args: { closable: false }, play: openWith('Quick View') }

/** Open, then close with ×: `close` fires and the panel slides away. */
export const OpenAndClose = {
  play: async (ctx) => {
    await openWith('Quick View')(ctx)
    await userEvent.click(document.querySelector('.ant-drawer-close'))
    await expect(ctx.args.onClose).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(document.querySelector('.ant-drawer-open')).toBeNull())
  },
}

const VsDrawer = V.defineComponent({
  inheritAttrs: false,
  setup(_, { attrs }) {
    const open = V.ref(false)
    return () =>
      V.h(MDrawer, { ...attrs, open: open.value, onHide: () => (open.value = false), onClose: () => (open.value = false) }, {
        trigger: () => V.h(V.resolveComponent('MButton'), { variant: 'default', size: 'small', onClick: () => (open.value = true) }, () => 'Open'),
        default: () => 'Drawer content',
      })
  },
})

// CODE SUGGESTED rules (stories/_proposed/rules-code-d.js), before All variants.
export const Rules = rulesStory('Drawer')

/** Placement, width and options, with product usage. Click Open to see each one. */
export const AllVariants = allVariants({
  component: VsDrawer,
  name: 'MDrawer',
  intro: 'Click Open on any cell. 8 product drawers use 7 different widths.',
  sections: [
    { prop: 'placement', default: 'right', values: ['right', 'left', 'top', 'bottom'] },
    { prop: 'width', hint: 'default 45%', default: '45%', values: ['45%', '30%', '50%', '500px', '600px', '560', '900'] },
    { prop: 'closable', default: 'true', values: [true, false] },
  ],
})
