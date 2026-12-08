import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoUserAvatar from '@components/_base-user-avatar.vue'
import { avatarSvg } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

const AARAV = avatarSvg('AS', '#3279be')
const PRIYA = avatarSvg('PN', '#f58518')

/**
 * Square user avatar used in ticket lists, conversations, assignee pickers and
 * chat. Pass `avatar` (image URL) directly, or `userId` to resolve the user from
 * the technician store or `GET /user/{id}` (cached). Falls back to a user icon.
 * Optional online-status dot, call pulse and name tooltip.
 *
 * For a generic (non-user) avatar use `MAvatar`.
 */
const meta = {
  title: 'App Components/Display/User Avatar',
  component: FlotoUserAvatar,
  argTypes: {
    userId: { control: 'number', description: 'Resolve the user (avatar + tooltip name) by id.' },
    avatar: { control: 'text', description: 'Image URL; wins over the resolved user avatar.' },
    size: { control: 'select', options: [undefined, 'small', 'default', 'large', 24, 32, 40, 64], description: 'Passed to `MAvatar` (px or ant size).' },
    icon: { control: 'text', description: 'Fallback icon (any non-empty value shows the user glyph; empty omits it).' },
    showOnlineStatus: { control: 'boolean' },
    isOnline: { control: 'boolean' },
    isCalling: { control: 'boolean', description: 'Pulse animation (incoming call).' },
    onCall: { control: 'boolean' },
    showTooltip: { control: 'boolean', description: 'Tooltip with the user name (or `defaultText`).' },
    defaultText: { control: 'text', description: 'Tooltip text when the user is unknown.' },
    default: { control: false, description: 'Avatar content (e.g. initials) when no image.', table: { category: 'Slots' } },
    'after-avatar': { control: false, description: '`{ user }` — content after the avatar.', table: { category: 'Slots' } },
  },
  args: {
    userId: undefined,
    avatar: AARAV,
    size: 40,
    icon: 'user',
    showOnlineStatus: false,
    isOnline: false,
    isCalling: false,
    onCall: false,
    showTooltip: false,
    defaultText: 'system',
  },
  render: (args) => ({
    components: { FlotoUserAvatar },
    setup: () => ({ args }),
    template: '<FlotoUserAvatar v-bind="args" />',
  }),
}
export default meta

export const Playground = {}

export const Sizes = {
  render: () => ({
    setup: () => ({ src: AARAV }),
    template: `
      <div class="sb-row items-end">
        <div class="sb-col"><FlotoUserAvatar :avatar="src" :size="24" /><span class="sb-label">24</span></div>
        <div class="sb-col"><FlotoUserAvatar :avatar="src" :size="32" /><span class="sb-label">32</span></div>
        <div class="sb-col"><FlotoUserAvatar :avatar="src" :size="40" /><span class="sb-label">40</span></div>
        <div class="sb-col"><FlotoUserAvatar :avatar="src" :size="64" /><span class="sb-label">64</span></div>
      </div>`,
  }),
}

/** No image: the user icon fallback (system / unknown users). */
export const IconFallback = { args: { avatar: undefined } }

export const OnlineStatus = {
  render: () => ({
    setup: () => ({ a: AARAV, p: PRIYA }),
    template: `
      <div class="sb-row">
        <div class="sb-col"><FlotoUserAvatar :avatar="a" :size="40" show-online-status is-online /><span class="sb-label">Online</span></div>
        <div class="sb-col"><FlotoUserAvatar :avatar="p" :size="40" show-online-status /><span class="sb-label">Offline</span></div>
      </div>`,
  }),
}

/** Hover shows the user name; unknown users show `defaultText` ("System"). */
export const WithTooltip = {
  args: { userId: 101, avatar: PRIYA, showTooltip: true },
  parameters: {
    mockApi: [
      // The product requests `user/<encoded id>` (no leading slash).
      { method: 'get', url: /(^|\/)user\/[^/]+$/, response: { id: 101, name: 'Priya Nair', email: 'priya.nair@example.com', userType: 'technician' } },
    ],
  },
  play: async ({ canvasElement }) => {
    const img = await within(canvasElement).findByRole('img')
    await userEvent.hover(img)
    await waitFor(() => expect(within(document.body).getByText('Priya Nair')).toBeInTheDocument())
  },
}

/** `userId` only: resolved via `GET /user/{id}` (mocked). */
export const ResolvedByUserId = {
  args: { userId: 104, avatar: undefined, showTooltip: true },
  parameters: {
    mockApi: [
      { method: 'get', url: /\/user\/[^/]+$/, response: { id: 104, name: 'Kenji Tanaka', email: 'kenji.tanaka@example.com', userType: 'technician' } },
    ],
  },
}

/** In context: assignee cell of a ticket row. */
export const InTicketRow = {
  render: () => ({
    setup: () => ({ a: AARAV }),
    template: `
      <div class="flex items-center gap-2">
        <FlotoUserAvatar :avatar="a" :size="24" />
        <span>Aarav Shah</span>
        <small class="text-neutral-light">· Service Desk</small>
      </div>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoUserAvatar', {
  skip: ['size'],
  sections: [
    {
      prop: 'size',
      hint: 'named sizes and 7 different pixel sizes are used',
      values: ['small', 'medium', 'large', 20, 24, 25, 30, 32, 35, 70],
    },
  ],
})
