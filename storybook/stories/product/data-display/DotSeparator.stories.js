import FlotoDotSeparator from '@components/_base-dot-separator.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * A 4px dot that separates inline meta items (requester · department · time).
 * Purely decorative; use `MDivider type="vertical"` when a full rule is wanted,
 * and `FlotoDot` for a coloured status swatch.
 */
const meta = {
  title: 'App Components/Display/Dot Separator',
  component: FlotoDotSeparator,
  argTypes: {
    color: { control: 'color', description: 'Fill colour; defaults to `var(--neutral-light)`' },
  },
  args: { color: 'var(--neutral-light)' },
  render: (args) => ({
    components: { FlotoDotSeparator },
    setup: () => ({ args }),
    template: '<FlotoDotSeparator v-bind="args" />',
  }),
}
export default meta

export const Playground = {}

/** Meta line under a ticket subject. */
export const InMetaLine = {
  name: 'In a meta line',
  render: () => ({
    components: { FlotoDotSeparator },
    template: `
      <div>
        <div class="font-medium mb-1">INC-1042 · VPN disconnects every 10 minutes</div>
        <div class="flex items-center gap-2 text-neutral-regular text-sm">
          <span>Priya Nair</span><FlotoDotSeparator /><span>Finance</span><FlotoDotSeparator /><span>Updated 12 min ago</span>
        </div>
      </div>`,
  }),
}

export const Colors = {
  render: () => ({
    components: { FlotoDotSeparator },
    template: `
      <div class="sb-row">
        <FlotoDotSeparator /> <FlotoDotSeparator color="var(--primary)" />
        <FlotoDotSeparator color="var(--secondary-red)" /> <FlotoDotSeparator color="var(--secondary-green)" />
      </div>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDotSeparator')
