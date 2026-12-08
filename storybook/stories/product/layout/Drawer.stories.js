import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoDrawer from '@components/_base-drawer.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Side panel for secondary detail or a short task without leaving the page
 * (version history, tool selection, user details). Content scrolls inside the
 * drawer; the `#actions` slot becomes a sticky footer. For a create/edit form
 * use `FlotoDrawerForm`, which adds submit/cancel handling.
 *
 * Extra attributes (`width`, `placement`, `wrap-style` …) pass through to `MDrawer`.
 */
const meta = {
  title: 'App Components/Layout/Drawer',
  component: FlotoDrawer,
  argTypes: {
    open: { control: 'boolean', description: 'Visibility (`v-model:open` or `:open` + `@hide`)' },
    scrolledContent: { control: 'boolean', description: 'Wrap the body in a scroll view' },
    padded: { control: 'boolean', description: 'Body padding; turn off for edge-to-edge content such as tabs' },
    width: { control: 'text', description: 'Forwarded to MDrawer' },
    title: { control: false, table: { category: 'Slots' } },
    subtitle: { control: false, table: { category: 'Slots' } },
    afterTitle: { control: false, description: 'Right side of the title bar', table: { category: 'Slots' } },
    trigger: { control: false, description: 'Receives `{ open }`', table: { category: 'Slots' } },
    actions: { control: false, description: 'Sticky footer; receives `{ hide }`', table: { category: 'Slots' } },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
  },
  args: { open: false, scrolledContent: true, padded: true, width: '480px', onShow: fn(), onHide: fn() },
  render: (args) => ({
    components: { FlotoDrawer },
    setup: () => ({
      args,
      history: [
        ['v5', 'Daniel Brooks', 'Added approval step for P1 changes', 'Today, 10:42'],
        ['v4', 'Priya Nair', 'Assign to Network Team when category is VPN', 'Yesterday, 16:05'],
        ['v3', 'Aarav Shah', 'Escalate after 2h without response', '28 Nov, 09:12'],
        ['v2', 'Aarav Shah', 'Notify requester on resolve', '20 Nov, 14:30'],
        ['v1', 'Admin User', 'Initial version', '12 Nov, 11:00'],
      ],
    }),
    template: `
      <FlotoDrawer v-bind="args">
        <template #trigger="{ open }">
          <MButton @click="open">Version history</MButton>
        </template>
        <template #title>Version History</template>
        <template #subtitle>Workflow · Auto-assign P1 incidents</template>
        <div v-for="[v, who, what, when] in history" :key="v" class="sb-frame mb-3">
          <div class="flex justify-between"><strong>{{ v }}</strong><span class="text-sm text-neutral-regular">{{ when }}</span></div>
          <div>{{ what }}</div>
          <div class="text-sm text-neutral-regular">by {{ who }}</div>
        </div>
        <template #actions="{ hide }">
          <div class="flex justify-end gap-2 w-full">
            <MButton variant="default" @click="hide">Close</MButton>
            <MButton @click="hide">Restore v4</MButton>
          </div>
        </template>
      </FlotoDrawer>`,
  }),
}
export default meta

export const Playground = {}

/** Open on load (controlled by `open`). */
export const Open = { args: { open: true } }

/** `#afterTitle` places controls at the right of the title bar. */
export const WithAfterTitle = {
  name: 'With afterTitle',
  render: () => ({
    components: { FlotoDrawer },
    setup: () => ({ open: ref(true) }),
    template: `
      <FlotoDrawer v-model:open="open" width="420px">
        <template #title>Aarav Shah</template>
        <template #subtitle>Technician · Service Desk</template>
        <template #afterTitle><MTag :closable="false">Available</MTag></template>
        <div class="sb-col">
          <div><div class="sb-label">Email</div>aarav.shah@example.com</div>
          <div><div class="sb-label">Location</div>Ahmedabad HQ</div>
          <div><div class="sb-label">Open tickets</div>14</div>
        </div>
      </FlotoDrawer>`,
  }),
}

/** Click the trigger → drawer shows with its content; Close hides it. */
export const OpenAndClose = {
  name: 'Open and close',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Version history' }))
    const body = within(document.body)
    await waitFor(() => expect(body.getByText('Initial version')).toBeVisible())
    await expect(args.onShow).toHaveBeenCalled()
    // Two buttons are named "Close" (header X and the footer button); the footer
    // one calls the slot's hide(), which emits `hide`.
    const close = body.getAllByRole('button', { name: 'Close' })
    await userEvent.click(close.find((b) => b.textContent.trim() === 'Close') || close[close.length - 1])
    await waitFor(() => expect(args.onHide).toHaveBeenCalled())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDrawer', {
  only: ['scrolledContent', 'padded', 'closable', 'maskClosable', 'mask', 'keyboard'],
  intro: 'Each sample shows the drawer trigger; open one to compare. Grey chip = uses in the product code, red = never used.',
})
