import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import { MTag, MCheckableTag } from '@ui/components/Tags'
import { STATUS_TAG } from '@sb/fixtures/data-display.js'

/**
 * Tags label, categorise or mark status — ticket status, selected filter values,
 * keywords. **`closable` defaults to `true`**: pass `:closable="false"` for
 * read-only labels. Closing only emits `close`; the parent removes the tag
 * (or sets `:visible="false"`). `MCheckableTag` is a toggleable chip for
 * filters (`v-model:checked`). For counts on an icon use `MBadge`.
 */
const meta = {
  title: 'Components/Tag',
  component: MTag,
  subcomponents: { MCheckableTag },
  argTypes: {
    variant: {
      control: 'select',
      options: [undefined, 'primary', 'success', 'error', 'warning', 'orange', 'neutral-lighter', 'default', 'dropdown-trigger'],
      description: 'Named colour from the UI palette (ignored when `color` is set)',
    },
    color: { control: 'text', description: 'Any Ant preset (`blue`, `green`…) or hex colour' },
    closable: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    confirmable: { control: 'boolean', description: 'Ask for confirmation (MConfirmBtn) before emitting `close`' },
    okText: { control: 'text', table: { defaultValue: { summary: 'Yes' } } },
    cancelText: { control: 'text', table: { defaultValue: { summary: 'Cancel' } } },
    rounded: { control: 'boolean', description: 'Pill shape' },
    visible: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    onClose: { action: 'close', table: { category: 'Events' } },
    onClick: { action: 'click', table: { category: 'Events' } },
    default: { control: 'text', description: 'Label', table: { category: 'Slots' } },
    'confirm-title': { control: false, description: 'Confirmation question when `confirmable`', table: { category: 'Slots' } },
  },
  args: {
    default: 'Network',
    variant: 'primary',
    closable: true,
    confirmable: false,
    rounded: false,
    visible: true,
    onClose: fn(),
    onClick: fn(),
  },
  render: (args) => ({
    components: { MTag },
    setup: () => ({ args }),
    template: '<MTag v-bind="args">{{ args.default }}<template #confirm-title>Remove this tag?</template></MTag>',
  }),
}
export default meta

export const Playground = {}

export const Variants = {
  render: () => ({
    components: { MTag },
    setup: () => ({ variants: ['primary', 'success', 'error', 'warning', 'orange', 'neutral-lighter', 'default'] }),
    template: `
      <div class="sb-col">
        <div class="sb-label">variant</div>
        <div class="sb-row"><MTag v-for="v in variants" :key="v" :variant="v" :closable="false">{{ v }}</MTag></div>
        <div class="sb-label">rounded</div>
        <div class="sb-row"><MTag v-for="v in variants" :key="v" :variant="v" :closable="false" rounded>{{ v }}</MTag></div>
      </div>`,
  }),
}

export const PresetAndCustomColors = {
  render: () => ({
    components: { MTag },
    setup: () => ({ colors: ['blue', 'green', 'red', 'orange', 'gold', 'purple', 'cyan', 'magenta', '#2b7de9', '#8e5ad6'] }),
    template: `<div class="sb-row"><MTag v-for="c in colors" :key="c" :color="c" :closable="false">{{ c }}</MTag></div>`,
  }),
}

/** Ticket status chips as shown in request lists and details. */
export const StatusTags = {
  render: () => ({
    components: { MTag },
    setup: () => ({ STATUS_TAG }),
    template: `
      <div class="sb-row">
        <MTag v-for="(variant, status) in STATUS_TAG" :key="status" :variant="variant" :closable="false" rounded>{{ status }}</MTag>
      </div>`,
  }),
}

export const LongLabel = {
  render: () => ({
    components: { MTag },
    template: `
      <div style="width:260px" class="sb-row">
        <MTag variant="neutral-lighter" style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" :closable="false">Database Team — Tier 2 Escalations (EMEA)</MTag>
      </div>`,
  }),
}

/** Interaction: closing a tag emits `close`; the parent list removes it. */
export const ClosableBehaviour = {
  render: () => ({
    components: { MTag },
    setup() {
      const tags = ref(['VPN', 'Windows 11', 'Network', 'Remote Work'])
      const remove = (t) => (tags.value = tags.value.filter((x) => x !== t))
      return { tags, remove }
    },
    template: `
      <div class="sb-row">
        <MTag v-for="t in tags" :key="t" variant="neutral-lighter" :data-tag="t" @close="remove(t)">{{ t }}</MTag>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const tag = canvas.getByText('Network').closest('.ant-tag')
    await userEvent.click(tag.querySelector('a'))
    await waitFor(() => expect(canvas.queryByText('Network')).toBeNull())
    await expect(canvasElement.querySelectorAll('.ant-tag')).toHaveLength(3)
  },
}

/** Interaction: `confirmable` asks before emitting `close`. */
export const ConfirmBeforeClose = {
  args: { confirmable: true, default: 'Finance', variant: 'warning' },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(canvasElement.querySelector('#close-button'))
    const body = within(document.body)
    await waitFor(() => expect(body.getByText('Remove this tag?')).toBeVisible())
    await userEvent.click(body.getByRole('button', { name: /yes/i }))
    await waitFor(() => expect(args.onClose).toHaveBeenCalledTimes(1))
  },
}

export const CheckableTags = {
  render: () => ({
    components: { MCheckableTag },
    setup() {
      const filters = ref({ Open: true, 'In Progress': true, Pending: false, Resolved: false, Closed: false })
      return { filters }
    },
    template: `
      <div class="sb-row">
        <span class="text-neutral">Status:</span>
        <MCheckableTag v-for="(on, name) in filters" :key="name" v-model:checked="filters[name]">{{ name }}</MCheckableTag>
      </div>`,
  }),
}

/** Interaction: toggling filter chips updates the selection. */
export const CheckableFilterBehaviour = {
  render: () => ({
    components: { MCheckableTag },
    setup() {
      const priorities = ['Low', 'Medium', 'High', 'Urgent']
      const selected = ref(['High'])
      const toggle = (p, on) => (selected.value = on ? [...selected.value, p] : selected.value.filter((x) => x !== p))
      return { priorities, selected, toggle }
    },
    template: `
      <div class="sb-col">
        <div class="sb-row">
          <MCheckableTag v-for="p in priorities" :key="p" :checked="selected.includes(p)" @change="toggle(p, $event)">{{ p }}</MCheckableTag>
        </div>
        <div data-testid="selection">Showing: {{ selected.join(', ') || 'all priorities' }}</div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('High')).toHaveClass('ant-tag-checkable-checked')
    await userEvent.click(canvas.getByText('Urgent'))
    await expect(canvas.getByTestId('selection')).toHaveTextContent('Showing: High, Urgent')
    await expect(canvas.getByText('Urgent')).toHaveClass('ant-tag-checkable-checked')
    await userEvent.click(canvas.getByText('High'))
    await expect(canvas.getByTestId('selection')).toHaveTextContent('Showing: Urgent')
  },
}

/** Every variant, colour and option, with product usage. */
export const AllVariants = allVariants({
  component: MTag,
  name: 'MTag',
  slot: 'Tag',
  base: { closable: false },
  intro: 'Note: closable is ON by default, but 90 of 97 product tags switch it off.',
  sections: [
    { prop: 'variant', hint: 'mapped to colours in style/colorPalette.js', default: 'none', values: ['none', 'primary', 'success', 'error', 'warning', 'orange', 'neutral-lighter', 'default', 'dropdown-trigger'] },
    { prop: 'color', hint: 'overrides variant; any ant preset or colour', values: ['blue', 'green', 'red', 'orange', 'purple', 'cyan'] },
    { prop: 'closable', default: 'true', values: [true, false] },
    { prop: 'rounded', default: 'false', values: [false, true] },
    { prop: 'confirmable', hint: 'asks before closing', default: 'false', values: [false, true], props: { closable: true } },
    { prop: 'size', hint: 'MTag has no size prop', values: [] },
    {
      title: 'MCheckableTag',
      items: [
        { label: 'checked', component: MCheckableTag, props: { checked: true }, slot: 'Checked', count: vsUsage.components.MCheckableTag?.uses ?? 0 },
        { label: 'unchecked', component: MCheckableTag, props: { checked: false }, slot: 'Unchecked' },
      ],
    },
    { title: 'States', items: [{ label: 'disabled (not a prop)', props: { disabled: true }, count: vsUsage.components.MTag?.props.disabled?.true ?? 0, invalid: true }] },
  ],
})
