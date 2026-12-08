import { expect, userEvent, within, waitFor } from 'storybook/test'
import { useRouter } from 'vue-router'
import FlotoLink from '@components/_base-app-link.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * In-app navigation (`FlotoLink`, file `_base-app-link.vue`). Renders a
 * `RouterLink`, or an `MButton` that pushes the route when `asButton` is set
 * (e.g. "Add Access Scope" toolbar buttons). All attributes (`to`, `target`,
 * `variant` …) pass through. `disabled` blocks navigation and sets
 * `aria-disabled`; `target="_blank"` gets `rel="noopener noreferrer"`.
 * For an action that doesn't navigate use `FlotoAnchorLink`.
 */
const meta = {
  title: 'App Components/Navigation/App Link',
  component: FlotoLink,
  argTypes: {
    asButton: { control: 'boolean', description: 'Render as MButton and `router.push` on click' },
    to: { control: 'text', description: 'Route location (attribute)' },
    disabled: { control: 'boolean', description: 'Attribute; blocks navigation' },
    target: { control: 'inline-radio', options: [undefined, '_blank'], description: 'Attribute' },
    label: { control: 'text', description: 'Default slot' },
    icon: { control: false, description: 'Button icon (asButton only)', table: { category: 'Slots' } },
  },
  args: { asButton: false, to: '/request/1042', disabled: false, label: 'INC-1042 · VPN disconnects every 10 minutes' },
  render: (args) => ({
    components: { FlotoLink },
    setup() {
      const router = useRouter()
      return { args, route: router.currentRoute }
    },
    template: `
      <div class="sb-col">
        <div><FlotoLink v-bind="args">{{ args.label }}</FlotoLink></div>
        <div class="text-sm text-neutral-regular">Current route: <code data-testid="route">{{ route.fullPath }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const AsButton = { name: 'As button', args: { asButton: true, to: '/admin/access-scope/create', label: 'Add Access Scope' } }

export const AsButtonWithIcon = {
  name: 'As button with icon',
  render: () => ({
    components: { FlotoLink },
    template: `
      <FlotoLink as-button to="/request/create">
        <template #icon><MIcon name="plus" /></template>
        Create Request
      </FlotoLink>`,
  }),
}

export const Disabled = { args: { disabled: true } }

export const NewTab = { name: 'New tab', args: { target: '_blank', label: 'Open KB-311 in a new tab', to: '/knowledge/311' } }

/** Clicking the link navigates the (memory) router. */
export const Navigates = {
  args: { to: '/problem/77', label: 'PRB-77 · Recurring VPN drops' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('link', { name: /PRB-77/ }))
    await waitFor(() => expect(canvas.getByTestId('route')).toHaveTextContent('/problem/77'))
  },
}

/** As a button, a click pushes the route. */
export const ButtonNavigates = {
  name: 'Button navigates',
  args: { asButton: true, to: '/change/create', label: 'Create Change' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /Create Change/ }))
    await waitFor(() => expect(canvas.getByTestId('route')).toHaveTextContent('/change/create'))
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoLink')
