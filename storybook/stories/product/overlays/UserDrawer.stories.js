import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoUserDrawer from '@components/user-drawer/_base-user-drawer.vue'
import { SERVER_USER, SERVER_REQUESTER, userDrawerRoutes } from '@sb/fixtures/overlays.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoUserDrawer` renders a user's name (optionally with avatar) as a link
 * that opens a 50% drawer with the full profile, recent requests, assets and
 * CIs. It fetches the user via `GET user/<id>` (cached). Use it wherever a
 * person is shown in a list or detail header; pass `disabled` for plain text.
 * System / guest / anonymised users never open.
 */
const meta = {
  title: 'App Components/Overlays/User Drawer',
  component: FlotoUserDrawer,
  parameters: { mockApi: userDrawerRoutes() },
  argTypes: {
    userId: { control: 'number', description: 'User to resolve (store first, then API).' },
    user: { control: 'object', description: 'Pre-known user data shown on the trigger before the fetch.' },
    showAvatar: { control: 'boolean' },
    size: { control: 'select', options: ['small', 'medium', 'large', 24, 40] },
    disabled: { control: 'boolean', description: 'Render as text; never opens.' },
    immediateApiCall: { control: 'boolean', description: 'Resolve `userId` on setup.' },
    syncDataWithTrigger: { control: 'boolean' },
    defaultText: { control: 'text', description: 'Shown when the user has no name/email.' },
    triggerClass: { control: 'object' },
    default: { control: false, table: { category: 'Slots' }, description: 'Custom trigger `{ open, close, mainUser }`.' },
  },
  args: { userId: SERVER_USER.id, showAvatar: true, size: 'medium', disabled: false },
}
export default meta

const openDrawer = async (canvasElement, name = SERVER_USER.name, email = SERVER_USER.email) => {
  await waitFor(() => expect(within(canvasElement).getByText(name)).toBeVisible())
  await userEvent.click(within(canvasElement).getByText(name))
  return waitFor(() => {
    const el = document.querySelector('.ant-drawer-open .ant-drawer-content')
    expect(el).toBeTruthy()
    expect(within(el).getAllByText(email)[0]).toBeVisible()
    return el
  })
}

export const Playground = {}

export const NameOnly = { args: { showAvatar: false } }
export const LargeAvatar = { args: { size: 'large' } }
export const Disabled = { args: { disabled: true } }
export const SystemUser = { args: { userId: -93102 } }

/** Trigger from known data (no lookup on setup) — fetch happens on open. */
export const FromUserObject = {
  args: { userId: undefined, immediateApiCall: true, user: { id: SERVER_USER.id, name: SERVER_USER.name } },
}

/** Click the name → drawer opens with the profile (VIP technician). */
export const OpenProfile = {
  play: async ({ canvasElement }) => {
    const drawer = await openDrawer(canvasElement)
    const d = within(drawer)
    await expect(d.getAllByText(/Daniel Brooks/).length).toBeGreaterThan(0)
    await waitFor(() => expect(d.getByText('+44 20 7946 0958')).toBeVisible())
    await expect(window.__sbRequestLog.some((r) => /(^|\/)user\//.test(r.url))).toBe(true)
  },
}

export const RequesterProfile = {
  args: { userId: SERVER_REQUESTER.id },
  parameters: { mockApi: userDrawerRoutes(SERVER_REQUESTER) },
  play: async ({ canvasElement }) => {
    const drawer = await openDrawer(canvasElement, SERVER_REQUESTER.name, SERVER_REQUESTER.email)
    await waitFor(() => expect(within(drawer).getAllByText(/Requester/)[0]).toBeVisible())
  },
}

/** Custom trigger via the default slot. */
export const CustomTrigger = {
  render: (args) => ({
    setup: () => ({ args }),
    template: `<FlotoUserDrawer v-bind="args" v-slot="{ mainUser }">
      <MButton variant="neutral-lighter">View {{ mainUser.name || 'user' }}</MButton>
    </FlotoUserDrawer>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoUserDrawer')
