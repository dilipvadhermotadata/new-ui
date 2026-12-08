import { ref, h, resolveComponent } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { itemsFor } from '../../_shared/variant-items'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import { waitForIcons } from '@sb/wait-for-icons'
import { MMenu, MMenuItem, MSubMenu, MMenuItemGroup, MMenuDivider } from '@ui/components/Menu'

/**
 * Menu lists navigation destinations or actions. In the product it is mostly
 * the body of an `MDropdown` action menu (`class="action-menu"`,
 * `:selectable="false"`) and the inline left navigation. All five parts
 * (`MMenu`, `MMenuItem`, `MSubMenu`, `MMenuItemGroup`, `MMenuDivider`) are thin
 * wrappers that pass every attribute to Ant Design Vue's Menu, so Ant's props
 * apply: `mode`, `theme`, `v-model:selectedKeys`, `v-model:openKeys`,
 * `inlineCollapsed`, `selectable`… Give every item a `key`.
 * `MSubMenu` also accepts `menuKey` for a key that must survive re-renders.
 */
const meta = {
  title: 'Components/Menu',
  component: MMenu,
  subcomponents: { MMenuItem, MSubMenu, MMenuItemGroup, MMenuDivider },
  loaders: [waitForIcons],
  argTypes: {
    mode: { control: 'inline-radio', options: ['vertical', 'horizontal', 'inline'], description: 'Ant attr (default `vertical`)' },
    theme: { control: 'inline-radio', options: ['light', 'dark'], description: 'Ant attr' },
    selectable: { control: 'boolean', description: 'Ant attr: highlight the clicked item. Action menus use `false`.' },
    multiple: { control: 'boolean', description: 'Ant attr: allow several selected items' },
    inlineCollapsed: { control: 'boolean', description: 'Ant attr: icon-only rail (inline mode)' },
    selectedKeys: { control: 'object', description: 'Ant attr, use `v-model:selectedKeys`' },
    openKeys: { control: 'object', description: 'Ant attr, use `v-model:openKeys`' },
    onClick: { action: 'click', description: '`({ key, keyPath, item, domEvent })`', table: { category: 'Events' } },
    onSelect: { action: 'select', table: { category: 'Events' } },
    onOpenChange: { action: 'openChange', table: { category: 'Events' } },
  },
  args: { mode: 'inline', theme: 'light', selectable: true, multiple: false, inlineCollapsed: false, onClick: fn() },
  render: (args) => ({
    components: { MMenu, MMenuItem, MSubMenu, MMenuItemGroup, MMenuDivider },
    setup() {
      const selectedKeys = ref(['open'])
      const openKeys = ref(['requests'])
      return { args, selectedKeys, openKeys }
    },
    template: `
      <div :style="{ width: args.mode === 'horizontal' ? '100%' : (args.inlineCollapsed ? '64px' : '240px') }">
        <MMenu v-bind="args" v-model:selectedKeys="selectedKeys" v-model:openKeys="openKeys">
          <MMenuItem key="dashboard"><template #icon><MIcon name="lucide-blocks" /></template>Dashboard</MMenuItem>
          <MSubMenu key="requests">
            <template #icon><MIcon name="lucide-ticket" /></template>
            <template #title>Requests</template>
            <MMenuItem key="open">Open Requests</MMenuItem>
            <MMenuItem key="mine">Assigned to Me</MMenuItem>
            <MMenuItem key="overdue">Overdue</MMenuItem>
          </MSubMenu>
          <MSubMenu key="problems">
            <template #icon><MIcon name="exclamation-triangle" /></template>
            <template #title>Problems</template>
            <MMenuItem key="known-errors">Known Errors</MMenuItem>
          </MSubMenu>
          <MMenuItem key="assets"><template #icon><MIcon name="archive" /></template>Assets</MMenuItem>
          <MMenuItem key="reports" disabled><template #icon><MIcon name="file-export" /></template>Reports</MMenuItem>
        </MMenu>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Vertical = {
  args: { mode: 'vertical' },
}

export const Horizontal = {
  render: () => ({
    components: { MMenu, MMenuItem, MSubMenu },
    setup: () => ({ selected: ref(['requests']) }),
    template: `
      <MMenu v-model:selectedKeys="selected" mode="horizontal">
        <MMenuItem key="dashboard">Dashboard</MMenuItem>
        <MMenuItem key="requests">Requests</MMenuItem>
        <MMenuItem key="problems">Problems</MMenuItem>
        <MMenuItem key="changes">Changes</MMenuItem>
        <MSubMenu key="more">
          <template #title>More <MIcon name="chevron-down" size="sm" /></template>
          <MMenuItem key="releases">Releases</MMenuItem>
          <MMenuItem key="projects">Projects</MMenuItem>
        </MSubMenu>
        <MMenuItem key="admin" disabled>Admin</MMenuItem>
      </MMenu>`,
  }),
}

export const InlineCollapsed = { args: { inlineCollapsed: true } }

export const DarkTheme = { args: { theme: 'dark' } }

/** Item groups and dividers, as in a "More actions" menu. */
export const GroupsAndDividers = {
  render: () => ({
    components: { MMenu, MMenuItem, MMenuItemGroup, MMenuDivider },
    template: `
      <div style="width:240px" class="sb-frame">
        <MMenu class="action-menu" :selectable="false">
          <MMenuItemGroup title="Request">
            <MMenuItem key="edit"><MIcon name="pencil" class="mr-2" />Edit</MMenuItem>
            <MMenuItem key="copy"><MIcon name="copy" class="mr-2" />Copy Request</MMenuItem>
            <MMenuItem key="merge"><MIcon name="merge" class="mr-2" />Merge</MMenuItem>
          </MMenuItemGroup>
          <MMenuDivider />
          <MMenuItemGroup title="Export">
            <MMenuItem key="pdf"><MIcon name="download" class="mr-2" />Download PDF</MMenuItem>
            <MMenuItem key="print"><MIcon name="print" class="mr-2" />Print</MMenuItem>
          </MMenuItemGroup>
          <MMenuDivider />
          <MMenuItem key="delete" danger><MIcon name="trash-alt" class="mr-2" />Delete</MMenuItem>
        </MMenu>
      </div>`,
  }),
}

/** Selected, disabled and danger items side by side. */
export const ItemStates = {
  render: () => ({
    components: { MMenu, MMenuItem },
    setup: () => ({ selected: ref(['selected']) }),
    template: `
      <div style="width:240px" class="sb-frame">
        <MMenu v-model:selectedKeys="selected">
          <MMenuItem key="default">Default item</MMenuItem>
          <MMenuItem key="selected">Selected item</MMenuItem>
          <MMenuItem key="disabled" disabled>Disabled item</MMenuItem>
          <MMenuItem key="danger" danger>Danger item</MMenuItem>
        </MMenu>
      </div>`,
  }),
}

/** Interaction test: opening a sub-menu and selecting an item emits `click` with its key. */
export const SelectItem = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByText('Problems'))
    await waitFor(() => expect(canvas.getByText('Known Errors')).toBeVisible())
    await userEvent.click(canvas.getByText('Known Errors'))
    await expect(args.onClick).toHaveBeenCalledWith(expect.objectContaining({ key: 'known-errors' }))
    await waitFor(() => expect(canvas.getByText('Known Errors').closest('li')).toHaveClass('ant-menu-item-selected'))
    // Disabled items do not fire click
    args.onClick.mockClear()
    await userEvent.click(canvas.getByText('Reports'), { pointerEventsCheck: 0 })
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

// ---- All variants -----------------------------------------------------------
const icon = (name) => () => h(resolveComponent('MIcon'), { name })
/** A small menu: two items, a sub menu, a group and a divider. */
const MenuSample = (props, { attrs }) =>
  h('div', { style: `width:${attrs.mode === 'horizontal' ? 360 : attrs.inlineCollapsed ? 64 : 200}px;border:1px dashed var(--border-color)` }, [
    h(MMenu, { selectedKeys: ['open'], openKeys: ['requests'], ...attrs }, () => [
      // MMenuItem has no #icon slot (it only forwards the default slot), so the icon goes inline.
      h(MMenuItem, { key: 'dashboard' }, () => [icon('lucide-blocks')(), ' Dashboard']),
      // MSubMenu takes its key as menuKey and has no #icon slot either.
      h(MSubMenu, { menuKey: 'requests' }, { title: () => [icon('lucide-ticket')(), ' Requests'], default: () => [h(MMenuItem, { key: 'open' }, () => 'Open'), h(MMenuItem, { key: 'mine' }, () => 'Mine')] }),
      h(MMenuItem, { key: 'assets' }, () => [icon('archive')(), ' Assets']),
    ]),
  ])
const menuItems = (prop, values, def) =>
  itemsFor('MMenu', prop, values, { default: def, propsFor: (v) => ({ [prop]: v === 'true' ? true : v === 'false' ? false : v }) })

/** Every option, with how often the product uses each one (usage.json). */
export const AllVariants = allVariants({
  component: MenuSample,
  name: 'MMenu',
  intro:
    'MMenu is mostly the overlay inside MDropdown action menus (selectable=false). Grey chip = uses in the product code. Red = offered but never used.',
  sections: [
    { title: 'mode', items: menuItems('mode', ['vertical', 'horizontal', 'inline'], 'vertical') },
    { title: 'theme', items: menuItems('theme', ['light', 'dark'], 'light').map((i) => ({ ...i, props: { ...i.props, mode: 'inline' } })) },
    { title: 'selectable', hint: 'action menus switch it off', items: menuItems('selectable', [true, false], 'true') },
    { title: 'inlineCollapsed', hint: 'icon-only rail', items: menuItems('inlineCollapsed', [false, true], 'false').map((i) => ({ ...i, props: { ...i.props, mode: 'inline' } })) },
    { title: 'inlineIndent (px)', items: menuItems('inlineIndent', [0, 24], '24').map((i) => ({ ...i, props: { inlineIndent: Number(i.label), mode: 'inline' } })) },
    {
      title: 'Menu parts',
      hint: 'uses of each part in the product',
      items: ['MMenu', 'MMenuItem', 'MSubMenu', 'MMenuItemGroup', 'MMenuDivider'].map((n) => ({ label: n, props: { mode: 'inline' }, count: usageOf(n).uses })),
    },
  ],
})
