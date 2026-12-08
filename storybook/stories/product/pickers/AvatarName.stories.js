import { expect, within, waitFor } from 'storybook/test'
import FlotoAvatarName from '@components/data-picker/_base-avatar-name.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoAvatarName` is the option row the user pickers (technician, requester,
 * email) render: avatar, name (ellipsised) and an optional trailing slot for a
 * load indicator. It is display-only — use the Technician or Requester Picker to
 * choose a person.
 */
const meta = {
  title: 'App Components/Pickers/Avatar Name',
  component: FlotoAvatarName,
  argTypes: {
    name: { control: 'text' },
    avatar: { control: 'text', description: 'Image URL; falls back to initials/icon.' },
    size: { control: 'select', options: ['small', 'default', 'large', 24, 32] },
    useIcon: { control: 'boolean', description: 'Ignore `avatar` and show the generic icon.' },
    showTooltip: {
      control: 'boolean',
      description: 'Tooltip with the full name (for long names).',
    },
    default: {
      control: false,
      table: { category: 'Slots' },
      description: 'Trailing content, e.g. load indicator.',
    },
    'availability-status': { control: false, table: { category: 'Slots' } },
  },
  args: { name: 'Priya Nair', size: 'small', showTooltip: false, useIcon: false },
  render: (args) => ({
    components: { FlotoAvatarName },
    setup: () => ({ args }),
    template: '<div style="width:260px"><FlotoAvatarName v-bind="args" /></div>',
  }),
}
export default meta

export const Default = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText('Priya Nair')).toBeVisible())
  },
}
export const IconOnly = { args: { useIcon: true } }
export const LongNameWithTooltip = {
  args: {
    name: 'Fatima Al-Sayed (fatima.alsayed@example.com) — Network Operations',
    showTooltip: true,
  },
}
export const WithLoadIndicator = {
  render: (args) => ({
    components: { FlotoAvatarName },
    setup: () => ({ args }),
    template: `
      <div style="width:260px">
        <FlotoAvatarName v-bind="args">
          <MTag variant="warning" :closable="false">3 open</MTag>
        </FlotoAvatarName>
      </div>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoAvatarName')
