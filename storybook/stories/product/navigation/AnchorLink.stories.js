import { fn, expect, userEvent, within } from 'storybook/test'
import FlotoAnchorLink from '@components/_base-anchor-link.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * A link-styled clickable that is not a navigation: it renders
 * `<a role="button" tabindex="0">` and fires `click` on mouse, Enter and Space.
 * Use it for inline actions in text ("Show more", "Clear all"). For navigation
 * use `FlotoLink`; for a real button use `MButton`.
 */
const meta = {
  title: 'App Components/Navigation/Anchor Link',
  component: FlotoAnchorLink,
  argTypes: {
    label: { control: 'text', description: 'Default slot content' },
    onClick: { action: 'click', description: 'Mouse click, Enter or Space', table: { category: 'Events' } },
    default: { control: false, table: { category: 'Slots' } },
  },
  args: { label: 'Mark all notifications as read', onClick: fn() },
  render: (args) => ({
    components: { FlotoAnchorLink },
    setup: () => ({ args }),
    template: '<FlotoAnchorLink @click="args.onClick">{{ args.label }}</FlotoAnchorLink>',
  }),
}
export default meta

export const Playground = {}

export const WithIcon = {
  name: 'With icon',
  render: () => ({
    components: { FlotoAnchorLink },
    template: `
      <FlotoAnchorLink class="inline-flex items-center gap-1"><MIcon name="plus-circle" /> Add another approver</FlotoAnchorLink>`,
  }),
}

/** Inline in body text. */
export const InText = {
  name: 'In text',
  render: () => ({
    components: { FlotoAnchorLink },
    template: `<p style="max-width:420px">3 filters applied to Open Incidents. <FlotoAnchorLink>Clear all</FlotoAnchorLink></p>`,
  }),
}

/** Click, Enter and Space all fire `click`. */
export const KeyboardAndClick = {
  name: 'Keyboard and click',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const link = canvas.getByRole('button', { name: /Mark all notifications/ })
    await userEvent.click(link)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
    link.focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    await expect(args.onClick).toHaveBeenCalledTimes(3)
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoAnchorLink')
