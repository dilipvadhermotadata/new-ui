import { ref, h, resolveComponent } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { itemsFor } from '../../_shared/variant-items'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import { waitForIcons } from '@sb/wait-for-icons'
import MLayout from '@ui/components/Layout/Layout.vue'
import MLayoutHeader from '@ui/components/Layout/Header.vue'
import MLayoutSider from '@ui/components/Layout/Sider.vue'
import MLayoutContent from '@ui/components/Layout/Content.vue'
import MLayoutFooter from '@ui/components/Layout/Footer.vue'

/**
 * Page-level layout frame: `MLayout` holds an `MLayoutHeader`, an optional
 * `MLayoutSider` (the left nav) and `MLayoutContent`. The product's app shell
 * (`views/layouts/main.vue`) is `MLayout > Header + MLayout(contentContainer) > NavBar(MLayoutSider) + MLayout > MLayoutContent`.
 * Use it only for full-page shells — for sections inside a page use `MRow`/`MCol` or flex.
 *
 * Note: in the current library `MLayoutHeader`, `MLayoutContent` and `MLayoutFooter`
 * import Ant's root `Layout`, so they render as a nested `.ant-layout` (a flex column)
 * rather than `.ant-layout-header/-content/-footer`. Height, padding and colours
 * come from the classes the product puts on them (shown inline here).
 * `MLayoutSider` is the real `Layout.Sider` and passes every attr through
 * (`collapsed`, `width`, `trigger`, `v-model:collapsed`…).
 */
const meta = {
  title: 'Layout/Layout',
  component: MLayoutSider,
  subcomponents: { MLayout, MLayoutHeader, MLayoutContent, MLayoutFooter },
  loaders: [waitForIcons],
  parameters: { layout: 'fullscreen' },
  argTypes: {
    theme: { control: 'inline-radio', options: ['dark', 'light'], description: 'Sider theme (default `dark`)' },
    collapsible: { control: 'boolean', description: 'Shows Ant’s collapse trigger at the bottom of the sider' },
    collapsed: { control: 'boolean', description: 'Attr passed to Ant Sider (supports `v-model:collapsed`)' },
    collapsedWidth: { control: 'number', description: 'Width when collapsed; the product uses 54' },
    width: { control: 'number', description: 'Attr: expanded width; the product uses 170' },
    reverseArrow: { control: 'boolean' },
    breakpoint: { control: false, description: 'Declared as Object in the wrapper (Ant expects a breakpoint name)' },
    trigger: { control: false, description: 'Named slot to replace the collapse trigger', table: { category: 'Slots' } },
    'onUpdate:collapsed': { action: 'update:collapsed', table: { category: 'Events' } },
  },
  args: { theme: 'light', collapsible: true, collapsed: false, collapsedWidth: 54, width: 170, reverseArrow: false },
  render: (args) => ({
    components: { MLayout, MLayoutHeader, MLayoutSider, MLayoutContent, MLayoutFooter },
    setup() {
      const collapsed = ref(args.collapsed)
      const selected = ref(['requests'])
      const nav = [
        { key: 'dashboard', icon: 'lucide-blocks', label: 'Dashboard' },
        { key: 'requests', icon: 'lucide-ticket', label: 'Requests' },
        { key: 'problems', icon: 'exclamation-triangle', label: 'Problems' },
        { key: 'changes', icon: 'sync', label: 'Changes' },
        { key: 'assets', icon: 'archive', label: 'Assets' },
        { key: 'knowledge', icon: 'lucide-book-open', label: 'Knowledge' },
      ]
      return { args, collapsed, selected, nav }
    },
    template: `
      <MLayout style="height:560px">
        <MLayoutHeader style="flex:0 0 52px;flex-direction:row;align-items:center;gap:12px;padding:0 16px;background:var(--page-background-color);border-bottom:1px solid var(--border-color)">
          <a href="javascript:;" aria-label="Toggle navigation" data-testid="toggle-nav" @click="collapsed = !collapsed">
            <MIcon :name="collapsed ? 'panel-left-open' : 'panel-left-close'" size="xl" />
          </a>
          <b style="font-size:15px">ServiceOps</b>
          <div style="flex:1" />
          <MIcon name="search" size="lg" />
          <MIcon name="bell" size="lg" />
          <MAvatar size="small">AS</MAvatar>
        </MLayoutHeader>
        <MLayout style="flex-direction:row">
          <MLayoutSider :key="[args.breakpoint, args.collapsedWidth, args.collapsible, args.reverseArrow, args.theme].join('|')" v-bind="args" v-model:collapsed="collapsed" @update:collapsed="args['onUpdate:collapsed']"
                        style="border-inline-end:1px solid var(--border-color)">
            <MMenu v-model:selectedKeys="selected" mode="inline" :theme="args.theme" style="border-inline-end:0">
              <MMenuItem v-for="item in nav" :key="item.key">
                <template #icon><MIcon :name="item.icon" /></template>
                {{ item.label }}
              </MMenuItem>
            </MMenu>
          </MLayoutSider>
          <MLayout>
            <MLayoutContent style="flex:1;padding:16px;overflow:auto">
              <h4 class="mb-2">All Requests</h4>
              <div class="sb-frame" style="height:300px;color:var(--neutral-regular)">
                Page content for <b>{{ selected[0] }}</b> renders here.
              </div>
            </MLayoutContent>
            <MLayoutFooter style="flex:0 0 36px;justify-content:center;padding:0 16px;font-size:12px;color:var(--neutral-regular);border-top:1px solid var(--border-color)">
              ServiceOps · Motadata ITSM
            </MLayoutFooter>
          </MLayout>
        </MLayout>
      </MLayout>`,
  }),
}
export default meta

/** The app shell: header, collapsible left nav and content. */
export const AppShell = {}

export const DarkSider = { args: { theme: 'dark' } }

export const CollapsedSider = { args: { collapsed: true } }

/** Header + content + footer, no sider (e.g. the support-portal and login layouts). */
export const HeaderContentFooter = {
  render: () => ({
    components: { MLayout, MLayoutHeader, MLayoutContent, MLayoutFooter },
    template: `
      <MLayout style="height:420px">
        <MLayoutHeader style="flex:0 0 52px;flex-direction:row;align-items:center;padding:0 16px;background:var(--primary);color:#fff">
          <b>Support Portal</b>
        </MLayoutHeader>
        <MLayoutContent style="flex:1;padding:24px">
          <h4>How can we help you today?</h4>
          <p style="color:var(--neutral-regular)">Search the knowledge base or raise a new request.</p>
        </MLayoutContent>
        <MLayoutFooter style="flex:0 0 40px;justify-content:center;align-items:center;font-size:12px;border-top:1px solid var(--border-color)">
          © Motadata
        </MLayoutFooter>
      </MLayout>`,
  }),
}

/** Interaction test: the header toggle collapses the sider to its 54px rail. */
export const ToggleSider = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const sider = canvasElement.querySelector('.ant-layout-sider')
    await expect(sider).not.toHaveClass('ant-layout-sider-collapsed')
    await userEvent.click(canvas.getByTestId('toggle-nav'))
    await waitFor(() => expect(sider).toHaveClass('ant-layout-sider-collapsed'))
    await waitFor(() => expect(sider.getBoundingClientRect().width).toBe(args.collapsedWidth))
  },
}

// ---- All variants -----------------------------------------------------------
const NAV = [['lucide-blocks', 'Dashboard'], ['lucide-ticket', 'Requests'], ['archive', 'Assets']]
/** A small shell: header, sider with a menu, content. */
const ShellSample = (props) =>
  h(MLayout, { style: 'width:280px;border:1px solid var(--border-color)' }, () => [
    h(MLayoutHeader, { style: 'flex:0 0 28px;padding:0 8px;justify-content:center;font-size:12px;border-bottom:1px solid var(--border-color)' }, () => 'Header'),
    h(MLayout, { style: 'flex-direction:row' }, () => [
      h(MLayoutSider, { width: 110, collapsedWidth: 40, ...props.sider }, () =>
        h(resolveComponent('MMenu'), { mode: 'inline', theme: props.sider?.theme || 'dark', style: 'border-inline-end:0' }, () =>
          NAV.map(([icon, label]) =>
            // MMenuItem has no #icon slot (it only forwards the default slot), so the icon goes inline.
            h(resolveComponent('MMenuItem'), { key: label }, () => [h(resolveComponent('MIcon'), { name: icon, class: 'mr-2' }), label]),
          ),
        ),
      ),
      h(MLayoutContent, { style: 'flex:1;padding:8px;font-size:12px;color:var(--neutral-regular)' }, () => 'Content'),
    ]),
  ])
ShellSample.props = ['sider']
const siderItems = (prop, values, def) =>
  itemsFor('MLayoutSider', prop, values, { default: def, propsFor: (v) => ({ sider: { [prop]: v === 'true' ? true : v === 'false' ? false : v } }) })

/** Every sider option and layout part, with how often the product uses each one (usage.json). */
export const AllVariants = allVariants({
  component: ShellSample,
  name: 'MLayout',
  intro:
    'Only the app shell uses these (views/layouts). Grey chip = uses in the product code. Red = offered but never used.',
  sections: [
    { title: 'MLayoutSider theme', items: siderItems('theme', ['dark', 'light'], 'dark') },
    { title: 'MLayoutSider collapsible', hint: 'shows the collapse trigger', items: siderItems('collapsible', [false, true], 'false') },
    {
      title: 'MLayoutSider collapsed',
      items: [
        { label: 'expanded', props: { sider: { theme: 'light' } }, count: null },
        { label: 'collapsed', props: { sider: { theme: 'light', collapsed: true } }, count: null },
      ],
    },
    { title: 'MLayoutSider reverseArrow', items: siderItems('reverseArrow', [false, true], 'false').map((i) => ({ ...i, props: { sider: { ...i.props.sider, collapsible: true } } })) },
    {
      title: 'Layout parts',
      hint: 'uses of each part in the product',
      items: ['MLayout', 'MLayoutHeader', 'MLayoutSider', 'MLayoutContent', 'MLayoutFooter'].map((n) => ({
        label: n,
        props: { sider: { theme: 'light' } },
        count: usageOf(n).uses,
      })),
    },
  ],
})
