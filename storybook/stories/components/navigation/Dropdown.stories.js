import { PLAYGROUND_STAGE } from '../../_shared/variant-helpers'
import { rulesStory } from '../../_proposed/RulesView'
import { h, resolveComponent } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { itemsFor } from '../../_shared/variant-items'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import { waitForIcons } from '@sb/wait-for-icons'
import MDropdown from '@ui/components/Dropdown/Dropdown.vue'

/**
 * Dropdown opens a menu of actions from a trigger. Pass simple `options`
 * (`{ key, text }` or strings) for a quick list, or fill the `#menu` slot with
 * an `MMenu` for icons, groups and dividers (the product's "action menu").
 * The `#trigger` slot replaces the default button and receives
 * `{ show, hide, toggle }`. Popups render in `document.body` unless
 * `getPopupContainer` is given. To pick a *value* use `MSelect` or
 * `FlotoDropdownPicker` instead.
 */
const meta = {
  title: 'Components/Dropdown',
  component: MDropdown,
  loaders: [waitForIcons],
  argTypes: {
    variant: { control: 'select', options: ['primary', 'default', 'neutral-lightest', 'text'], description: 'Variant of the default trigger button' },
    triggerText: { control: 'text', description: 'Label of the default trigger button' },
    trigger: {
      control: 'inline-check',
      options: ['click', 'hover', 'contextmenu'],
      description: 'How the menu opens (array). The product almost always uses `click`.',
    },
    options: { control: 'object', description: 'Menu items: strings or `{ key, text }`' },
    placement: {
      control: 'select',
      options: ['bottomLeft', 'bottom', 'bottomRight', 'topLeft', 'top', 'topRight'],
    },
    disabled: { control: 'boolean', description: 'Ant attr: the menu will not open' },
    getPopupContainer: { control: false, description: '`() => HTMLElement` — where the popup mounts (default `document.body`)' },
    onChange: { action: 'change', description: 'Option picked from `options` (the menu then closes)', table: { category: 'Events' } },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    triggerSlot: { name: 'trigger', control: false, description: 'Custom trigger. Scope: `{ show, hide, toggle }`', table: { category: 'Slots' } },
    menuSlot: { name: 'menu', control: false, description: 'Whole overlay content, usually an `MMenu`', table: { category: 'Slots' } },
    menuItemSlot: { name: 'menu-item', control: false, description: 'Render one option. Scope: `{ item, selectItem, hide }`', table: { category: 'Slots' } },
    beforeSlot: { name: 'before-content / after-content', control: false, description: 'Non-selectable rows above/below the options', table: { category: 'Slots' } },
  },
  args: {
    variant: 'primary',
    triggerText: 'Actions',
    trigger: ['click'],
    placement: 'bottomLeft',
    disabled: false,
    options: [
      { key: 'assign', text: 'Assign to Me' },
      { key: 'merge', text: 'Merge Requests' },
      { key: 'convert', text: 'Convert to Problem' },
      { key: 'close', text: 'Close Request' },
    ],
    onChange: fn(),
  },
  render: (args) => ({
    components: { MDropdown },
    setup: () => ({ args, stage: PLAYGROUND_STAGE }),
    template: '<div :style="stage"><MDropdown :key="String(args.placement) + String(args.trigger)" v-bind="args" /></div>',
  }),
}
export default meta

export const Playground = {}

/** The product's action menu: custom trigger + `MMenu` in the `#menu` slot. */
export const ActionMenu = {
  render: (args) => ({
    components: { MDropdown },
    setup: () => ({ args }),
    template: `
      <div style="min-height:260px" class="sb-row" >
        <span>INC-1042 · VPN disconnects every 10 minutes</span>
        <MDropdown placement="bottomRight" :trigger="['click']">
          <template #trigger>
            <MButton variant="neutral-lightest" shape="circle" aria-label="More actions"><MIcon name="ellipsis-v" /></MButton>
          </template>
          <template #menu>
            <MMenu class="action-menu" :selectable="false" @click="args.onChange">
              <MMenuItem key="edit"><MIcon name="pencil" class="mr-2" />Edit</MMenuItem>
              <MMenuItem key="copy"><MIcon name="copy" class="mr-2" />Copy Request</MMenuItem>
              <MMenuItem key="history"><MIcon name="history" class="mr-2" />View History</MMenuItem>
              <MMenuDivider />
              <MMenuItem key="delete" danger><MIcon name="trash-alt" class="mr-2" />Delete</MMenuItem>
            </MMenu>
          </template>
        </MDropdown>
      </div>`,
  }),
}

export const Triggers = {
  render: (args) => ({
    components: { MDropdown },
    setup: () => ({ args }),
    template: `
      <div class="sb-row" style="min-height:220px;align-items:flex-start">
        <MDropdown :options="args.options" trigger-text="Click" :trigger="['click']" />
        <MDropdown :options="args.options" trigger-text="Hover" variant="default" :trigger="['hover']" />
        <MDropdown :options="args.options" :trigger="['contextmenu']">
          <template #trigger>
            <div class="sb-frame" style="width:220px;text-align:center;color:var(--neutral-regular)">Right-click this area</div>
          </template>
        </MDropdown>
      </div>`,
  }),
}

export const Placements = {
  render: (args) => ({
    components: { MDropdown },
    setup: () => ({ args, placements: ['bottomLeft', 'bottom', 'bottomRight', 'topLeft', 'top', 'topRight'] }),
    template: `
      <div class="sb-row" style="padding:160px 0">
        <MDropdown v-for="p in placements" :key="p" :placement="p" :trigger-text="p" variant="default" :options="args.options" />
      </div>`,
  }),
}

/** Opened on load (`defaultOpen` is not a prop here — the story clicks the trigger). */
export const Open = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /actions/i }))
    await waitFor(() => expect(within(document.body).getByText('Merge Requests')).toBeVisible())
  },
}

export const Disabled = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /actions/i }))
    await new Promise((r) => setTimeout(r, 300))
    await expect(within(document.body).queryByText('Merge Requests')).toBeNull()
  },
}

/** `before-content` / `after-content` add non-selectable rows; `menu-item` customises each option. */
export const CustomContent = {
  render: (args) => ({
    components: { MDropdown },
    setup: () => ({ args }),
    template: `
      <div style="min-height:280px">
        <MDropdown :options="args.options" trigger-text="Bulk Actions" @change="args.onChange">
          <template #before-content><small style="color:var(--neutral-regular)">3 requests selected</small></template>
          <template #menu-item="{ item, selectItem }">
            <a href="javascript:;" @click="selectItem(item)"><MIcon name="chevron-right" size="sm" class="mr-2" />{{ item.text }}</a>
          </template>
          <template #after-content><a href="javascript:;" style="color:var(--primary)">Manage bulk actions…</a></template>
        </MDropdown>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /bulk actions/i }))
    await waitFor(() => expect(within(document.body).getByText('3 requests selected')).toBeVisible())
  },
}

/** Interaction test: open the menu, pick an option → `change` fires with it and the menu closes. */
export const PickOption = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /actions/i }))
    const body = within(document.body)
    await waitFor(() => expect(body.getByText('Convert to Problem')).toBeVisible())
    await userEvent.click(body.getByText('Convert to Problem'))
    await expect(args.onChange).toHaveBeenCalledWith({ key: 'convert', text: 'Convert to Problem' })
    await waitFor(() => expect(body.getByText('Convert to Problem')).not.toBeVisible())
  },
}

// ---- All variants -----------------------------------------------------------
const OPTIONS = [{ key: 'assign', text: 'Assign to Me' }, { key: 'close', text: 'Close Request' }]

// CODE SUGGESTED rules (stories/_proposed/rules-code-d.js), before All variants.
export const Rules = rulesStory('Dropdown')

/** Every option, with how often the product uses each one (usage.json). Click a trigger to open it. */
export const AllVariants = allVariants({
  component: MDropdown,
  name: 'MDropdown',
  base: { triggerText: 'Actions', options: OPTIONS },
  intro:
    'Closed by default: click a trigger to see the menu. Grey chip = uses in the product code. Red = offered but never used. Amber = written in the product but not an MDropdown prop.',
  sections: [
    {
      title: 'variant (built-in trigger button)',
      hint: 'only applies when no #trigger slot is given',
      items: itemsFor('MDropdown', 'variant', ['primary', 'default', 'neutral-lighter', 'transparent', 'text'], { default: 'primary' }),
    },
    {
      title: 'trigger',
      items: itemsFor('MDropdown', 'trigger', ['click', 'hover', 'contextmenu'], { default: 'click', propsFor: (v) => ({ trigger: [v], triggerText: v }) }),
    },
    {
      title: 'placement',
      hint: 'where the menu opens',
      items: itemsFor('MDropdown', 'placement', ['bottomLeft', 'bottom', 'bottomRight', 'topLeft', 'top', 'topRight'], {
        default: 'bottomLeft',
        propsFor: (v) => ({ placement: v, triggerText: v }),
      }),
    },
    {
      title: 'States',
      items: [
        { label: 'disabled', props: { disabled: true }, count: usageOf('MDropdown').props.disabled?.['(dynamic)'] || 0 },
        { label: 'custom #trigger slot', props: {}, slot: null, count: null, component: CustomTriggerDropdown },
      ],
    },
    {
      title: 'isActionMenu',
      hint: 'not an MDropdown prop: falls through to Ant and does nothing',
      items: itemsFor('MDropdown', 'isActionMenu', []),
    },
  ],
})

/** Dropdown with the product's usual icon trigger (#trigger slot). */
function CustomTriggerDropdown() {
  return h(MDropdown, { options: OPTIONS }, {
    trigger: () => h(resolveComponent('MButton'), { variant: 'neutral-lighter', shape: 'circle' }, () => h(resolveComponent('MIcon'), { name: 'ellipsis-v' })),
  })
}
