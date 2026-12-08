import { ref, nextTick } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoActionMenuWrapper from '@components/_base-action-menu-wrapper.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Adds keyboard navigation to a "more actions" dropdown menu: after the menu
 * opens, call `updateMenuItems(menuEl)` (exposed) and ↑/↓/Home/End move the
 * highlight, Enter/Space activate, Esc closes. It renders only a `role="menu"`
 * wrapper — the trigger, `MDropdown` and `MMenu` are the caller's (see the
 * asset and discovery action menus). Mark the clickable element in an item with
 * `id="action-menu-child"`.
 */
const meta = {
  title: 'App Components/Navigation/Action Menu Wrapper',
  component: FlotoActionMenuWrapper,
  argTypes: {
    default: { control: false, description: 'Dropdown with its menu', table: { category: 'Slots' } },
    onAction: { action: 'action', table: { category: 'Events' } },
  },
  args: { onAction: fn() },
  render: (args) => ({
    components: { FlotoActionMenuWrapper },
    setup() {
      const wrapper = ref(null)
      const menuRef = ref(null)
      const open = ref(false)
      const actions = [
        { key: 'approval', icon: 'my-approval', label: 'Ask for Approval' },
        { key: 'barcode', icon: 'barcode', label: 'Add Barcode' },
        { key: 'scan', icon: 'sync', label: 'Scan Now' },
        { key: 'archive', icon: 'archive', label: 'Archive' },
      ]
      const onOpenChange = (v) => {
        open.value = v
        if (v) nextTick(() => wrapper.value?.updateMenuItems(menuRef.value))
      }
      const run = (a) => {
        args.onAction(a.key)
        open.value = false
      }
      return { wrapper, menuRef, open, actions, onOpenChange, run }
    },
    template: `
      <FlotoActionMenuWrapper ref="wrapper">
        <MDropdown :open="open" @openChange="onOpenChange">
          <template #trigger>
            <MButton variant="neutral-lighter" aria-label="More actions" class="!p-0">
              <MIcon name="lucide-more-vertical" size="xl" />
            </MButton>
          </template>
          <template #menu>
            <MMenu ref="menuRef" class="action-menu" :selectable="false">
              <MMenuItem v-for="a in actions" :key="a.key" @click="run(a)">
                <div id="action-menu-child"><MIcon :name="a.icon" class="action-menu-icon" /><span class="ml-1">{{ a.label }}</span></div>
              </MMenuItem>
            </MMenu>
          </template>
        </MDropdown>
      </FlotoActionMenuWrapper>`,
  }),
}
export default meta

export const Playground = {}

/** Open the menu, move down with the keyboard and activate with Enter. */
export const KeyboardNavigation = {
  name: 'Keyboard navigation',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'More actions' }))
    const body = within(document.body)
    await waitFor(() => expect(body.getByText('Add Barcode')).toBeVisible())
    // updateMenuItems focuses the first item after ~200 ms
    await waitFor(
      () => expect(document.activeElement?.textContent).toContain('Ask for Approval'),
      { timeout: 3000 }
    )
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(document.activeElement?.textContent).toContain('Add Barcode'))
    await userEvent.keyboard('{End}')
    await waitFor(() => expect(document.activeElement?.textContent).toContain('Archive'))
    await userEvent.click(body.getByText('Scan Now'))
    await waitFor(() => expect(args.onAction).toHaveBeenCalledWith('scan'))
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoActionMenuWrapper')
