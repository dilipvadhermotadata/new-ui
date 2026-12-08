import { expect, userEvent, within, waitFor } from 'storybook/test'
import { useRouter } from 'vue-router'
import FlotoBackButton from '@components/_base-back-button.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Small square chevron that returns to the parent page (detail → list, form →
 * detail). It is a `FlotoLink`, so pass `to`. The chevron flips for RTL users.
 * Sits before a page title.
 */
const meta = {
  title: 'App Components/Navigation/Back Button',
  component: FlotoBackButton,
  argTypes: {
    to: { control: 'text', description: 'Route to go back to (forwarded to FlotoLink)' },
  },
  args: { to: '/request' },
  render: (args) => ({
    components: { FlotoBackButton },
    setup() {
      const router = useRouter()
      router.replace('/request/1042')
      return { args, route: router.currentRoute }
    },
    template: `
      <div class="sb-col">
        <div class="flex items-center gap-2">
          <FlotoBackButton v-bind="args" />
          <h5 class="mb-0">INC-1042 · VPN disconnects every 10 minutes</h5>
        </div>
        <div class="text-sm text-neutral-regular">Current route: <code data-testid="route">{{ route.fullPath }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Click returns to the list route. */
export const GoesBack = {
  name: 'Goes back',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByTestId('route')).toHaveTextContent('/request/1042'))
    await userEvent.click(canvas.getByRole('link', { name: /back/i }))
    await waitFor(() => expect(canvas.getByTestId('route')).toHaveTextContent(/^\/request$/))
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoBackButton')
