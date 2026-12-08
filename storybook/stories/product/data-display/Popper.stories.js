import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MPopper from '@components/_base-popper.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Thin wrapper over Ant's `Popover` (registered globally as **`MPopper`** — it
 * overrides the library component of that name). Uncontrolled by default
 * (opens on `trigger`); with `controlled` the `open` prop alone decides
 * visibility. Emits `show` / `hide`. Renders into `document.body` unless
 * `getPopupContainer` says otherwise.
 *
 * Prefer `MPopover` from the library for new code; `MPopper` remains for the
 * product call sites built on it.
 */
const meta = {
  title: 'App Components/Display/Popper',
  component: MPopper,
  argTypes: {
    trigger: { control: 'inline-radio', options: ['click', 'hover', 'focus'] },
    placement: { control: 'select', options: ['auto', 'top', 'bottom', 'left', 'right', 'bottomLeft', 'bottomRight', 'topLeft', 'topRight'] },
    open: { control: 'boolean', description: 'Visibility when `controlled`.' },
    controlled: { control: 'boolean', description: 'Ignore trigger interactions; `open` decides.' },
    disabled: { control: 'boolean' },
    overlayClassName: { control: 'text' },
    overlayStyle: { control: 'object', description: 'Style of the inner content box.' },
    autoAdjustOverflow: { control: 'boolean' },
    getPopupContainer: { control: false },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    'trigger-slot': { name: 'trigger (slot)', control: false, table: { category: 'Slots' } },
    default: { control: false, description: 'Popover content.', table: { category: 'Slots' } },
  },
  args: {
    trigger: 'click',
    placement: 'bottomLeft',
    open: false,
    controlled: false,
    disabled: false,
    overlayStyle: { width: '280px' },
    autoAdjustOverflow: true,
    onShow: fn(),
    onHide: fn(),
  },
  render: (args) => ({
    components: { MPopper },
    setup: () => ({ args }),
    template: `
      <div style="min-height:260px">
        <MPopper v-bind="args">
          <template #trigger>
            <MButton variant="neutral-lightest" :shadow="false" data-testid="trigger"><MIcon name="info-circle" class="mr-1" /> SLA details</MButton>
          </template>
          <div class="text-sm">
            <div class="font-semibold mb-1">Resolution SLA — High priority</div>
            <div class="text-neutral-light">Due by Fri, Dec 04 2026 06:00 PM</div>
            <div class="text-neutral-light">Escalation level 1 → Service Desk Manager</div>
          </div>
        </MPopper>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Click the trigger: the popover opens and `show` fires. */
export const ClickToOpen = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(await within(canvasElement).findByTestId('trigger'))
    await waitFor(() => expect(within(document.body).getByText(/Resolution SLA/)).toBeVisible())
    await expect(args.onShow).toHaveBeenCalled()
  },
}

export const HoverTrigger = { args: { trigger: 'hover' } }

/** `controlled` + `open`: always open, trigger clicks do not toggle it. */
export const ControlledOpen = { args: { controlled: true, open: true } }

/** A host-driven toggle, the way call sites drive a controlled popper. */
export const ExternallyControlled = {
  render: (args) => ({
    components: { MPopper },
    setup() {
      const open = ref(false)
      return { args, open }
    },
    template: `
      <div style="min-height:260px" class="flex gap-3 items-start">
        <MSwitch v-model="open" data-testid="toggle" />
        <MPopper controlled :open="open" placement="bottomLeft" :overlay-style="{ width: '240px' }">
          <template #trigger><span class="text-neutral-light">Bulk update preview</span></template>
          <div class="text-sm">12 incidents will move to <b>Pending</b> and be assigned to <b>Network Team</b>.</div>
        </MPopper>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('switch'))
    await waitFor(() => expect(within(document.body).getByText(/12 incidents will move/)).toBeVisible())
  },
}

export const Disabled = { args: { disabled: true } }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'MPopper')
