import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoBorderedActions from '@components/_base-bordered-actions.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Hover frame used by the form builder: on hover (or when `active`) the block
 * gets a dashed outline and an action tab (edit, duplicate, delete) appears
 * above its top-right corner. Leave room above the block for the tab.
 * `disabled` turns it into a plain wrapper (e.g. outside builder mode).
 */
const meta = {
  title: 'App Components/Layout/Bordered Actions',
  component: FlotoBorderedActions,
  argTypes: {
    active: { control: 'boolean', description: 'Force the outline + actions on' },
    disabled: { control: 'boolean', description: 'No outline, no actions' },
    size: { control: 'inline-radio', options: ['default', 'small'], description: '`small` = tighter action tab' },
    actions: { control: false, description: 'Buttons in the action tab', table: { category: 'Slots' } },
    default: { control: false, description: 'Framed content', table: { category: 'Slots' } },
  },
  args: { active: false, disabled: false, size: 'default', onEdit: fn(), onRemove: fn() },
  render: (args) => ({
    components: { FlotoBorderedActions },
    setup: () => ({ args }),
    template: `
      <div style="width:520px; padding-top:56px">
        <FlotoBorderedActions :active="args.active" :disabled="args.disabled" :size="args.size">
          <template #actions>
            <MButton variant="transparent" size="small" aria-label="Edit field" @click="args.onEdit"><MIcon name="pencil" /></MButton>
            <MButton variant="transparent" size="small" aria-label="Remove field" @click="args.onRemove"><MIcon name="trash-alt" /></MButton>
          </template>
          <div class="py-2">
            <div class="mb-1 font-medium">Asset Tag</div>
            <MInput placeholder="e.g. AST-00231" />
          </div>
        </FlotoBorderedActions>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Active = { args: { active: true } }

export const Small = { args: { active: true, size: 'small' } }

export const Disabled = { args: { active: true, disabled: true } }

/** Hover reveals the action tab; clicking an action fires it. */
export const HoverRevealsActions = {
  name: 'Hover reveals actions',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const frame = canvasElement.querySelector('.bordered-actions')
    await userEvent.hover(frame)
    await waitFor(() => expect(frame.classList.contains('active')).toBe(true))
    await userEvent.click(canvas.getByRole('button', { name: 'Edit field' }))
    await expect(args.onEdit).toHaveBeenCalled()
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoBorderedActions')
